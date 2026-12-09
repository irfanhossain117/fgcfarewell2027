import { NextResponse } from "next/server";
import { destroySession } from "@/lib/auth";
import { isSameOriginRequest, originDenied } from "@/lib/security";
import { logAdminAction } from "@/lib/audit";

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originDenied();
  await logAdminAction(req, { action: "admin.logout", entity: "admin", summary: "Admin signed out" }).catch(() => {});
  await destroySession();
  return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
}
