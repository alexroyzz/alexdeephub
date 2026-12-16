"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { authenticateAdmin } from "@/lib/auth";
import {
  checkRateLimit,
  clientIp,
  formatRetryTime,
  recordRateLimitFailure,
  resetRateLimit,
} from "@/lib/rate-limit";
import { loginSchema } from "@/lib/validation";
import type { ActionState } from "@/lib/action-state";
import { connectDb } from "@/db";
import { LoginAttempt } from "@/models";
import { safeInternalHref } from "@/lib/url";

export async function signIn(
  _prevState: ActionState,
  formData: FormData,
): Promise<ActionState> {
  const headerList = await headers();
  const origin = headerList.get("origin");
  const host = headerList.get("host");
  if (origin && host) {
    try {
      const originUrl = new URL(origin);
      if (originUrl.host !== host) {
        return { status: "error", message: "Invalid request origin.", errors: {} };
      }
    } catch {
      return { status: "error", message: "Invalid request origin.", errors: {} };
    }
  }
  const ip = clientIp(headerList);
  const userAgent = headerList.get("user-agent") ?? undefined;

  const parsed = loginSchema.safeParse({
    email: formData.get("email"),
    password: formData.get("password"),
    next: formData.get("next") ?? undefined,
  });

  if (!parsed.success) {
    return {
      status: "error",
      message: "Enter a valid email address and password.",
      errors: {},
    };
  }

  const normalizedEmail = parsed.data.email.toLowerCase().trim();
  const ipKey = `login-ip:${ip}`;
  const emailKey = `login-email:${normalizedEmail}`;

  const ipLimit = await checkRateLimit(ipKey, {
    limit: 10,
    windowMs: 15 * 60 * 1000,
  });
  if (!ipLimit.ok) {
    return {
      status: "error",
      message: `Too many sign-in attempts. Try again in ${formatRetryTime(ipLimit.retryAfterSeconds)}.`,
      errors: {},
    };
  }

  const emailLimit = await checkRateLimit(emailKey, {
    limit: 5,
    windowMs: 15 * 60 * 1000,
  });
  if (!emailLimit.ok) {
    return {
      status: "error",
      message: "Too many attempts for this account. Please wait a few minutes.",
      errors: {},
    };
  }

  const user = await authenticateAdmin(
    normalizedEmail,
    parsed.data.password,
    String(formData.get("totp") ?? ""),
    String(formData.get("recovery") ?? ""),
  );
  try {
    await connectDb();
    await LoginAttempt.create({
      scope: "admin-login",
      ip,
      email: parsed.data.email,
      succeeded: Boolean(user),
    });
  } catch (error) {
    console.warn("[login] could not record attempt", error);
  }
  if (!user) {
    await recordRateLimitFailure(ipKey, {
      limit: 10,
      windowMs: 15 * 60 * 1000,
    });
    await recordRateLimitFailure(emailKey, {
      limit: 5,
      windowMs: 15 * 60 * 1000,
    });
    return {
      status: "error",
      message: "Those details do not match an authorised account.",
      errors: {},
    };
  }

  await resetRateLimit(ipKey);
  await resetRateLimit(emailKey);

  const requested = safeInternalHref(
    parsed.data.next,
    "/studio-x7k9/dashboard",
  );
  const safeNext =
    requested === "/" || requested.startsWith("/studio-x7k9/") || requested === "/studio-x7k9"
      ? requested
      : "/studio-x7k9/dashboard";

  redirect(safeNext);
}
