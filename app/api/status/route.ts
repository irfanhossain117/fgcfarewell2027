import { NextResponse } from "next/server";
import { byNewest, col, rows } from "@/lib/firebase";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { cleanString, normalizePhone } from "@/lib/validate";

export async function POST(req: Request) {
  if (!rateLimit("st:" + clientIp(req), 15, 10 * 60_000)) return NextResponse.json({ ok: false, message: "Too many attempts. Please wait a few minutes." }, { status: 429 });
  let b: Record<string, unknown>;
  try {
    b = await req.json();
  } catch {
    return NextResponse.json({ ok: false, message: "Invalid request." }, { status: 400 });
  }
  const roll = cleanString(b.roll, 30);
  const phone = normalizePhone(cleanString(b.phone, 20));
  if (!roll || !phone) return NextResponse.json({ ok: false, message: "Enter your roll number and a valid mobile number." }, { status: 400 });
  try {
    const found = rows<Record<string, string>>(await col("registrations").where("roll", "==", roll).where("phone", "==", phone).get()).sort(byNewest);
    const r = found[0];
    if (!r) return NextResponse.json({ ok: false, message: "not-found" }, { status: 404 });
    return NextResponse.json({ ok: true, item: { name: r.name, roll: r.roll, dept: r.dept, payMethod: r.payMethod, trx: r.trx, status: r.status } });
  } catch {
    return NextResponse.json({ ok: false, message: "Server error. Please try again." }, { status: 500 });
  }
}
