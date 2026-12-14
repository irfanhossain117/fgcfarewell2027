import { NextResponse } from "next/server";
import { isAdmin } from "@/lib/auth";
import { isSameOriginRequest, originDenied } from "@/lib/security";
import { getSettings } from "@/lib/settings";
import { clearRoster, importRoster, parseRosterText, rosterStats } from "@/lib/roster";
import { logAdminAction } from "@/lib/audit";

export const runtime = "nodejs";
const bad = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });

export async function GET() {
  if (!(await isAdmin())) return bad("Unauthorized", 401);
  try {
    return NextResponse.json({ ok: true, ...(await rosterStats()) }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return bad("Could not read the college list. Check the Firebase connection.", 500);
  }
}

export async function POST(req: Request) {
  if (!isSameOriginRequest(req)) return originDenied();
  if (!(await isAdmin())) return bad("Unauthorized", 401);
  const body = (await req.json().catch(() => null)) as { text?: unknown } | null;
  if (typeof body?.text !== "string" || !body.text.trim()) return bad("Paste the student list first.");
  if (body.text.length > 600_000) return bad("That list is too large. Import it in two parts.");
  const settings = await getSettings();
  const { entries, errors } = parseRosterText(body.text, settings.form.departments);
  if (!entries.length) return NextResponse.json({ ok: false, message: "No valid rows found.", errors: errors.slice(0, 20) }, { status: 400 });
  try {
    const imported = await importRoster(entries);
    await logAdminAction(req, { action: "roster.imported", entity: "roster", summary: `Imported ${imported} students into the college list` }).catch(() => {});
    return NextResponse.json({ ok: true, imported, skipped: errors.length, errors: errors.slice(0, 20), ...(await rosterStats()) });
  } catch {
    return bad("Could not save the list. Check the Firebase connection.", 500);
  }
}

export async function DELETE(req: Request) {
  if (!isSameOriginRequest(req)) return originDenied();
  if (!(await isAdmin())) return bad("Unauthorized", 401);
  try {
    const removed = await clearRoster();
    await logAdminAction(req, { action: "roster.cleared", entity: "roster", summary: `Cleared the college list (${removed} students)` }).catch(() => {});
    return NextResponse.json({ ok: true, removed });
  } catch {
    return bad("Could not clear the list.", 500);
  }
}
