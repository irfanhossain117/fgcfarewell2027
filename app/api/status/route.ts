import { NextResponse } from "next/server";
import { byNewest, col, rows } from "@/lib/firebase";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { cleanString, normalizePhone } from "@/lib/validate";
import { ensureTicketCode, RegistrationError } from "@/lib/registration";

const json = (data: unknown, status = 200) => NextResponse.json(data, {
  status,
  headers: { "Cache-Control": "no-store, max-age=0", Pragma: "no-cache" },
});

export async function POST(req: Request) {
  if (!(await rateLimit("st:" + clientIp(req), 12, 10 * 60_000))) {
    return json({ ok: false, message: "Too many attempts. Please wait a few minutes." }, 429);
  }
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return json({ ok: false, message: "Invalid request." }, 400);
  }
  const roll = cleanString(body.roll, 30).replace(/\s+/g, "").toUpperCase();
  const phone = normalizePhone(cleanString(body.phone, 30));
  if (!roll || !phone) return json({ ok: false, message: "Enter your roll number and a valid mobile number." }, 400);
  if (!(await rateLimit("st-roll:" + roll, 5, 30 * 60_000))) {
    return json({ ok: false, message: "Too many checks for this roll number. Please try again later." }, 429);
  }

  try {
    const found = rows<Record<string, string>>(await col("registrations").where("roll", "==", roll).get())
      .filter((item) => normalizePhone(item.phone ?? "") === phone)
      .sort(byNewest);
    const registration = found[0];
    if (!registration) {
      return json({ ok: false, message: "No registration matches those details." }, 404);
    }
    const ticket = await ensureTicketCode(registration.id);
    return json({
      ok: true,
      item: {
        name: registration.name,
        roll: registration.roll,
        dept: registration.dept,
        payMethod: registration.payMethod,
        status: registration.status,
        ticketCode: ticket,
        checkedIn: registration.checkedInAt ? "true" : "false",
      },
    });
  } catch (error) {
    if (error instanceof RegistrationError) return json({ ok: false, message: error.message }, error.status);
    return json({ ok: false, message: "Could not check your status right now." }, 500);
  }
}
