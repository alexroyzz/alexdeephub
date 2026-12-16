"use server";

import { headers } from "next/headers";
import { connectDb } from "@/db";
import { ContactInquiry, Newsletter } from "@/models";
import { rateLimit } from "@/lib/rate-limit";
import { contactSchema } from "@/lib/validation";
import { getSiteSetting } from "@/lib/site-content";
import { siteConfig } from "@/lib/config";

export type ContactState = {
  status: "idle" | "success" | "error";
  message: string;
  errors: Record<string, string>;
};

export const initialContactState: ContactState = { status: "idle", message: "", errors: {} };

function clientIp(headerList: Headers): string {
  return (
    headerList.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    headerList.get("x-real-ip") ||
    "unknown"
  );
}

export async function submitContact(
  _prevState: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const headerList = await headers();
  const ip = clientIp(headerList);

  const limit = await rateLimit(`contact:${ip}`, { limit: 5, windowMs: 10 * 60 * 1000 });
  if (!limit.ok) {
    return {
      status: "error",
      message: `Too many messages from this network. Please try again in ${Math.ceil(limit.retryAfterSeconds / 60)} minutes.`,
      errors: {},
    };
  }

  const parsed = contactSchema.safeParse({
    name: formData.get("name"),
    email: formData.get("email"),
    subject: formData.get("subject"),
    message: formData.get("message"),
    company: formData.get("company") ?? "",
  });

  if (!parsed.success) {
    const errors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = String(issue.path[0] ?? "form");
      if (!errors[key]) errors[key] = issue.message;
    }
    return { status: "error", message: "Please check the highlighted fields.", errors };
  }

  try {
    await connectDb();
    const duplicate = await ContactInquiry.findOne({
      email: parsed.data.email,
      subject: parsed.data.subject,
      message: parsed.data.message,
      createdAt: { $gt: new Date(Date.now() - 5 * 60 * 1000) },
    }).select("_id").lean();

    if (!duplicate) {
      await ContactInquiry.create({
        name: parsed.data.name,
        email: parsed.data.email,
        subject: parsed.data.subject,
        message: parsed.data.message,
      });
    }

    return {
      status: "success",
      message: "Thank you — your message is with our team.",
      errors: {},
    };
  } catch (error) {
    console.error("[contact] could not save inquiry", error);
    const email = (await getSiteSetting("contact_email")) || siteConfig.email;
    return {
      status: "error",
      message: `We could not save your message right now. Please email ${email}.`,
      errors: {},
    };
  }
}

export type NewsletterState = {
  status: "idle" | "success" | "error";
  message: string;
};

export const initialNewsletterState: NewsletterState = { status: "idle", message: "" };

export async function subscribeNewsletter(
  _prevState: NewsletterState,
  formData: FormData,
): Promise<NewsletterState> {
  const email = String(formData.get("email") ?? "").trim().toLowerCase();
  const honeypot = String(formData.get("company") ?? "");
  if (honeypot) return { status: "success", message: "Thanks for your interest." };

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 200) {
    return { status: "error", message: "Enter a valid email address." };
  }

  const headerList = await headers();
  const limit = await rateLimit(`newsletter:${clientIp(headerList)}`, {
    limit: 5,
    windowMs: 60 * 60 * 1000,
  });
  if (!limit.ok) {
    return { status: "error", message: "Too many sign-up attempts. Please try again later." };
  }

  try {
    await connectDb();
    // Never resurrect an address that previously unsubscribed.
    await Newsletter.updateOne(
      { email, status: { $ne: "unsubscribed" } },
      {
        $set: { source: "storefront" },
        $setOnInsert: { email, status: "subscribed" },
      },
      { upsert: true, runValidators: true },
    );
    return { status: "success", message: "You're on the list." };
  } catch (error) {
    console.error("[newsletter] could not save subscription", error);
    return { status: "error", message: "We could not subscribe you right now. Please try again." };
  }
}
