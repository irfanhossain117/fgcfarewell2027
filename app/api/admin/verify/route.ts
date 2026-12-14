import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { findByTicket } from "@/lib/registration";
import { normalizeTicketCode } from "@/lib/ticketCode";

export const runtime = "nodejs";

/** Door check: look up a ticket by its code. Admin only. */
export async function GET(req: Request) {
  if (!(await isAdmin())) return NextResponse.json({ ok: false, message: "Unauthorized" }, { status: 401 });
  const code = normalizeTicketCode(new URL(req.url).searchParams.get("code"));
  if (!code) return NextResponse.json({ ok: false, message: "That is not a valid ticket code." }, { status: 400 });
  try {
    const item = await findByTicket(code);
    if (!item) return NextResponse.json({ ok: false, message: "No registration has this ticket. Do not admit without checking the student's college ID." }, { status: 404 });
    return NextResponse.json({ ok: true, item }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ ok: false, message: "Could not look up the ticket. Check the connection." }, { status: 500 });
  }
}
