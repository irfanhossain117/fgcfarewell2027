import { NextResponse } from "next/server";
import { checkPassword, createSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rateLimit";

export async function POST(req: Request) {
  if (!rateLimit("login:" + clientIp(req), 6, 15 * 60_000)) return NextResponse.json({ ok: false, message: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  const b = (await req.json().catch(() => ({}))) as { password?: unknown };
  if (typeof b.password !== "string" || !checkPassword(b.password)) return NextResponse.json({ ok: false, message: "Wrong password." }, { status: 401 });
  await createSession();
  return NextResponse.json({ ok: true });
}
