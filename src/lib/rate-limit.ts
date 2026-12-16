import { createHash } from "node:crypto";
import { connectDb } from "@/db";
import { RateLimit } from "@/models";

export type RateLimitResult = {
  ok: boolean;
  remaining: number;
  retryAfterSeconds: number;
  unavailable?: boolean;
};

function keyHash(key: string): string {
  return createHash("sha256").update(key).digest("hex");
}

function normalizeIp(value: string | null): string | null {
  if (!value) return null;
  let normalized = value.trim().replace(/^"+|"+$/g, "").toLowerCase();
  const bracketMatch = normalized.match(/^\[([^\]]+)\](?::\d+)?$/);
  if (bracketMatch) normalized = bracketMatch[1];
  else if (/^.+:\d+$/.test(normalized) && normalized.includes(".")) {
    normalized = normalized.replace(/:\d+$/, "");
  }
  return normalized || null;
}

export function clientIp(headers: Headers): string {
  const candidates = [
    headers.get("cf-connecting-ip"),
    headers.get("true-client-ip"),
    headers.get("x-real-ip"),
  ];

  for (const candidate of candidates) {
    const ip = normalizeIp(candidate);
    if (ip) return ip;
  }

  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const ips = forwarded
      .split(",")
      .map((value) => normalizeIp(value))
      .filter((value): value is string => Boolean(value));
    if (ips.length > 0) return ips[0];
  }

  return "local";
}

export function formatRetryTime(retryAfterSeconds: number): string {
  const minutes = Math.max(1, Math.ceil(retryAfterSeconds / 60));
  return `${minutes} ${minutes === 1 ? "minute" : "minutes"}`;
}

/**
 * Shared MongoDB-backed sliding-window limiter.
 *
 * The counter update is a single atomic aggregation-pipeline update so concurrent
 * serverless instances cannot each grant the same request. Raw IPs and emails are
 * never stored: only a SHA-256 digest of the scoped key.
 */
export async function rateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
): Promise<RateLimitResult> {
  if (limit <= 0 || windowMs <= 0) {
    return { ok: false, remaining: 0, retryAfterSeconds: 60 };
  }

  try {
    await connectDb();
    const now = Date.now();
    const windowStart = now - windowMs;
    const hashed = keyHash(key);

    const pipeline = [
      {
        $set: {
          hits: {
            $filter: {
              input: { $ifNull: ["$hits", []] },
              as: "hit",
              cond: { $gt: ["$$hit", windowStart] },
            },
          },
          windowMs,
          expiresAt: new Date(now + windowMs + 60_000),
        },
      },
      {
        $set: {
          wasBlocked: { $gte: [{ $size: "$hits" }, limit] },
          oldestHit: { $ifNull: [{ $arrayElemAt: ["$hits", 0] }, now] },
        },
      },
      {
        $set: {
          allowed: { $eq: ["$wasBlocked", false] },
          retryAt: { $cond: ["$wasBlocked", { $add: ["$oldestHit", windowMs] }, 0] },
        },
      },
      {
        $set: {
          hits: {
            $cond: [
              "$wasBlocked",
              "$hits",
              { $concatArrays: ["$hits", [now]] },
            ],
          },
        },
      },
      { $unset: ["wasBlocked", "oldestHit"] },
    ];

    const record = (await RateLimit.findOneAndUpdate(
      { keyHash: hashed },
      pipeline as any,
      { new: true, upsert: true, setDefaultsOnInsert: true, updatePipeline: true },
    ).lean()) as any;

    const allowed = Boolean(record?.allowed);
    const hitCount = Array.isArray(record?.hits) ? record.hits.length : limit;
    const remaining = allowed ? Math.max(0, limit - hitCount) : 0;
    const retryAfterSeconds = allowed
      ? 0
      : Math.max(1, Math.ceil((Number(record?.retryAt ?? now + windowMs) - now) / 1000));

    return { ok: allowed, remaining, retryAfterSeconds };
  } catch (error) {
    console.error("[rate-limit] shared counter unavailable; failing closed", error);
    return { ok: false, remaining: 0, retryAfterSeconds: 60 };
  }
}

export async function resetRateLimit(key: string): Promise<void> {
  try {
    await connectDb();
    await RateLimit.deleteOne({ keyHash: keyHash(key) });
  } catch (error) {
    console.warn("[rate-limit] could not reset counter", error);
  }
}

/**
 * Check a failed-login counter without incrementing it.
 * Database outages are reported separately so login availability is not confused
 * with a rate-limit block.
 */
export async function checkRateLimit(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
): Promise<RateLimitResult> {
  if (limit <= 0 || windowMs <= 0) {
    return { ok: false, remaining: 0, retryAfterSeconds: 60 };
  }

  try {
    await connectDb();
    const now = Date.now();
    const windowStart = now - windowMs;
    const record = (await RateLimit.findOneAndUpdate(
      { keyHash: keyHash(key) },
      [
        {
          $set: {
            hits: {
              $filter: {
                input: { $ifNull: ["$hits", []] },
                as: "hit",
                cond: { $gt: ["$$hit", windowStart] },
              },
            },
            windowMs,
            expiresAt: new Date(now + windowMs + 60_000),
          },
        },
        {
          $set: {
            blocked: { $gte: [{ $size: "$hits" }, limit] },
            oldestHit: { $ifNull: [{ $arrayElemAt: ["$hits", 0] }, now] },
          },
        },
        {
          $set: {
            allowed: { $eq: ["$blocked", false] },
            retryAt: { $cond: ["$blocked", { $add: ["$oldestHit", windowMs] }, 0] },
          },
        },
        { $unset: ["blocked", "oldestHit"] },
      ] as any,
      { new: true, upsert: true, setDefaultsOnInsert: true, updatePipeline: true },
    ).lean()) as any;

    const allowed = Boolean(record?.allowed);
    const hitCount = Array.isArray(record?.hits) ? record.hits.length : 0;
    const retryAfterSeconds = allowed
      ? 0
      : Math.max(1, Math.ceil((Number(record?.retryAt ?? now + windowMs) - now) / 1000));

    return {
      ok: allowed,
      remaining: allowed ? Math.max(0, limit - hitCount) : 0,
      retryAfterSeconds,
    };
  } catch (error) {
    console.error("[rate-limit] could not check counter", error);
    return { ok: true, remaining: limit, retryAfterSeconds: 0, unavailable: true };
  }
}

/**
 * Atomically record one failed login. It increments only after authentication
 * has failed; successful or invalid-shape submissions do not consume the counter.
 */
export async function recordRateLimitFailure(
  key: string,
  { limit, windowMs }: { limit: number; windowMs: number },
): Promise<RateLimitResult> {
  if (limit <= 0 || windowMs <= 0) {
    return { ok: false, remaining: 0, retryAfterSeconds: 60 };
  }

  try {
    await connectDb();
    const now = Date.now();
    const windowStart = now - windowMs;
    const record = (await RateLimit.findOneAndUpdate(
      { keyHash: keyHash(key) },
      [
        {
          $set: {
            hits: {
              $filter: {
                input: { $ifNull: ["$hits", []] },
                as: "hit",
                cond: { $gt: ["$$hit", windowStart] },
              },
            },
            windowMs,
            expiresAt: new Date(now + windowMs + 60_000),
          },
        },
        {
          $set: {
            blocked: { $gte: [{ $size: "$hits" }, limit] },
            oldestHit: { $ifNull: [{ $arrayElemAt: ["$hits", 0] }, now] },
          },
        },
        {
          $set: {
            hits: {
              $cond: [
                "$blocked",
                "$hits",
                { $concatArrays: ["$hits", [now]] },
              ],
            },
          },
        },
        {
          $set: {
            blocked: { $gte: [{ $size: "$hits" }, limit] },
          },
        },
        {
          $set: {
            allowed: { $eq: ["$blocked", false] },
            retryAt: { $cond: ["$blocked", { $add: [{ $arrayElemAt: ["$hits", 0] }, windowMs] }, 0] },
          },
        },
        { $unset: ["blocked", "oldestHit"] },
      ] as any,
      { new: true, upsert: true, setDefaultsOnInsert: true, updatePipeline: true },
    ).lean()) as any;

    const allowed = Boolean(record?.allowed);
    const hitCount = Array.isArray(record?.hits) ? record.hits.length : 0;
    const retryAfterSeconds = allowed
      ? 0
      : Math.max(1, Math.ceil((Number(record?.retryAt ?? now + windowMs) - now) / 1000));

    return {
      ok: allowed,
      remaining: allowed ? Math.max(0, limit - hitCount) : 0,
      retryAfterSeconds,
    };
  } catch (error) {
    console.error("[rate-limit] could not record failed login", error);
    return { ok: true, remaining: limit, retryAfterSeconds: 0, unavailable: true };
  }
}

export function clientKey(request: Request, scope: string): string {
  return `${scope}:${clientIp(request.headers)}`;
}
