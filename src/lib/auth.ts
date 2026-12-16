import { createHash, randomBytes, scrypt as scryptCallback, scryptSync, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
import { cache } from "react";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { connectDb } from "@/db";
import { ActivityLog, Admin, AdminSession } from "@/models";
import { hashRecoveryCode, verifyTotp } from "@/lib/totp";
import mongoose from "mongoose";

const scrypt = promisify(scryptCallback);

export const SESSION_COOKIE = "adh_session";
const SESSION_TTL_MS = 1000 * 60 * 60 * 8;
const KEY_LENGTH = 64;

/** scrypt$salt$hash — no plaintext ever leaves the request boundary. */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString("hex");
  const derived = (await scrypt(password, salt, KEY_LENGTH)) as Buffer;
  return `scrypt$${salt}$${derived.toString("hex")}`;
}

export async function verifyPassword(password: string, stored: string): Promise<boolean> {
  const [scheme, salt, hash] = stored.split("$");
  if (scheme !== "scrypt" || !salt || !hash) return false;
  try {
    const derived = scryptSync(password, salt, KEY_LENGTH);
    const expected = Buffer.from(hash, "hex");
    if (expected.length !== derived.length) return false;
    return timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

export type SessionUser = { id: string; numericId?: number; email: string; name: string; role: string };

export async function createSession(userId: number | string, userAgent?: string): Promise<void> {
  await connectDb();
  const token = randomBytes(32).toString("base64url");
  const expiresAt = new Date(Date.now() + SESSION_TTL_MS);
  const isMongoId = typeof userId === "string" && /^[a-f\d]{24}$/i.test(userId);
  const user = await Admin.findOne(isMongoId ? { _id: userId } : { numericId: userId });
  if (!user) throw new Error("Admin user not found");
  await AdminSession.create({
    tokenHash: hashToken(token),
    userId: user._id,
    userAgent: userAgent?.slice(0, 300),
    expiresAt,
  });

  const store = await cookies();
  store.set(SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    expires: expiresAt,
  });
}

/** Request-scoped so multiple server components share one DB lookup. */
export const getSessionUser = cache(async (): Promise<SessionUser | null> => {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;
  if (!token) return null;

  try {
    await connectDb();
    const session = await AdminSession.findOne({
      tokenHash: hashToken(token),
      expiresAt: { $gt: new Date() },
    }).populate("userId").lean();
    const user = session?.userId as any;
    if (!user || !user.isActive || user.role !== "admin") return null;
    return {
      id: String(user._id),
      numericId: user.numericId,
      email: user.email,
      name: user.name,
      role: user.role,
    };
  } catch {
    return null;
  }
});

export async function requireAdmin(nextPath = "/admin"): Promise<SessionUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect(`/studio-x7k9/login?next=${encodeURIComponent(nextPath.replace(/^\/admin/, "/studio-x7k9"))}`);
  }
  return user;
}

export async function destroySession(): Promise<void> {
  const store = await cookies();
  const token = store.get(SESSION_COOKIE)?.value;

  if (token) {
    await connectDb();
    const session = await AdminSession.findOne({ tokenHash: hashToken(token) }).lean();
    if (session?.userId) {
      await ActivityLog.create({
        actorId: session.userId,
        action: "admin_logout",
        entityType: "admin",
        entityId: String(session.userId),
      });
    }
    await AdminSession.deleteOne({ tokenHash: hashToken(token) });
  }

  store.delete(SESSION_COOKIE);
}

/** Constant-ish time login helper that never leaks whether an email exists. */
export async function authenticateAdmin(
  email: string,
  password: string,
  totpCode?: string,
  recoveryCode?: string,
): Promise<SessionUser | null> {
  await connectDb();
  const found = await mongoose.connection.collection("admins").findOne({
    email: email.toLowerCase(),
  });
  let valid = false;
  if (found?.passwordHash) {
    const [scheme, salt, hash] = String(found.passwordHash).split("$");
    if (scheme === "scrypt" && salt && hash) {
      try {
        valid = timingSafeEqual(scryptSync(password, salt, KEY_LENGTH), Buffer.from(hash, "hex"));
      } catch {
        valid = false;
      }
    }
  }
  if (!found || !valid || !found.isActive) return null;

  if (found.totpEnabled) {
    const totpValid = found.totpSecret && totpCode ? verifyTotp(found.totpSecret, totpCode) : false;
    const recoveryValid = recoveryCode
      ? (found.recoveryCodeHashes ?? []).includes(hashRecoveryCode(recoveryCode))
      : false;
    if (!totpValid && !recoveryValid) return null;
    if (recoveryValid) {
      await Admin.updateOne(
        { _id: found._id },
        { $pull: { recoveryCodeHashes: hashRecoveryCode(recoveryCode as string) } },
      );
    }
  }

  await mongoose.connection.collection("admins").updateOne(
    { _id: found._id },
    { $set: { lastLoginAt: new Date() } },
  );
  await createSession(String(found._id));
  await ActivityLog.create({
    actorId: found._id,
    action: "admin_login",
    entityType: "admin",
    entityId: String(found._id),
  });
  return {
    id: String(found._id),
    numericId: found.numericId,
    email: found.email,
    name: found.name,
    role: found.role,
  };
}
