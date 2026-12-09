import { NextResponse } from "next/server";
import { authConfigured, checkPassword, createSession } from "@/lib/auth";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { isSameOriginRequest, originDenied } from "@/lib/security";
import { logAdminAction } from "@/lib/audit";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originDenied();
  if (!(await rateLimit("login:" + clientIp(req), 6, 15 * 60_000))) {
    return NextResponse.json({ ok: false, message: "Too many attempts. Try again in 15 minutes." }, { status: 429 });
  }
  if (!authConfigured()) {
    return NextResponse.json({ ok: false, message: "Admin security is not configured. Set a 14+ character ADMIN_PASSWORD and a 32+ character AUTH_SECRET." }, { status: 503 });
  }
  const body = (await req.json().catch(() => ({}))) as { password?: unknown };
  if (typeof body.password !== "string" || !checkPassword(body.password)) {
    return NextResponse.json({ ok: false, message: "Wrong password." }, { status: 401 });
  }
  await createSession();
  await logAdminAction(req, { action: "admin.login", entity: "admin", summary: "Admin signed in successfully" }).catch(() => {});
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
