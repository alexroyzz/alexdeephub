import mongoose from "mongoose";
import { connectDb } from "@/db";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDb();
    if (mongoose.connection.readyState !== 1) throw new Error("MongoDB unavailable");
    return Response.json({ ok: true });
  } catch {
    return Response.json({ ok: false }, { status: 500 });
  }
}
