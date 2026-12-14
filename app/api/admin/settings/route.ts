import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { isAdmin } from "@/lib/auth";
import { getSettings, saveSettings } from "@/lib/settings";
import { normalizeBangladeshPaymentNumber } from "@/lib/siteConfig";
import { isSameOriginRequest, originDenied } from "@/lib/security";
import { logAdminAction } from "@/lib/audit";

export async function GET() {
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 401 });
  return NextResponse.json({ ok: true, settings: await getSettings() });
}

export async function PUT(req: Request) {
  if (!isSameOriginRequest(req)) return originDenied();
  if (!(await isAdmin())) return NextResponse.json({ ok: false }, { status: 401 });
  const body = await req.json().catch(() => null);
  if (!body || typeof body !== "object") return NextResponse.json({ ok: false, message: "Invalid data." }, { status: 400 });
  const payload = body as { event?: Record<string, unknown> };
  if (payload.event && typeof payload.event === "object") {
    for (const [key, label] of [["bkash", "bKash"], ["nagad", "Nagad"]] as const) {
      const raw = payload.event[key];
      if (raw !== undefined) {
        const normalized = normalizeBangladeshPaymentNumber(raw);
        if (normalized === null) {
          return NextResponse.json(
            { ok: false, message: `${label} number must be a valid Bangladesh mobile number (01XXXXXXXXX or +8801XXXXXXXXX).` },
            { status: 400 },
          );
        }
        payload.event[key] = normalized;
      }
    }
  }
  try {
    const settings = await saveSettings(body);
    await logAdminAction(req, { action: "settings.updated", entity: "settings", summary: "Essential event settings changed" }).catch(() => {});
    revalidatePath("/", "layout");
    return NextResponse.json({ ok: true, settings });
  } catch {
    return NextResponse.json({ ok: false, message: "Could not save. Check the database connection." }, { status: 500 });
  }
}
