import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { col, db, now } from "@/lib/firebase";
import { getSettings } from "@/lib/settings";
import { clientIp, rateLimit } from "@/lib/rateLimit";
import { cleanString, submittedTooFast } from "@/lib/validate";
import { normalizeTicketCode } from "@/lib/ticketCode";
import { RegistrationError } from "@/lib/registration";
import { addAuditEvent } from "@/lib/audit";

const fail = (message: string, status = 400) => NextResponse.json({ ok: false, message }, { status });
const canonicalName = (value: string) => value.normalize("NFKC").trim().replace(/\s+/g, " ").toLocaleLowerCase();

export async function POST(req: Request) {
  if (!(await rateLimit("perf:" + clientIp(req), 8, 10 * 60_000))) return fail("Too many attempts. Please wait a few minutes.", 429);
  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return fail("Invalid request.");
  }
  if (body.website) return NextResponse.json({ ok: true });

  if (submittedTooFast(body)) return fail("Please take a moment to check your details, then submit again.");

  const settings = await getSettings();
  const name = cleanString(body.name, 120);
  const roll = cleanString(body.roll, 30).replace(/\s+/g, "").toUpperCase();
  const dept = cleanString(body.dept, 60);
  const type = cleanString(body.type, 60);
  const title = cleanString(body.title, 200);
  const members = cleanString(body.members, 1000);
  const ticketCode = normalizeTicketCode(cleanString(body.ticketCode, 60));
  if (!name || !roll || !dept || !type || !title || !ticketCode) return fail("Please complete every required field, including your ticket number (like FGC-7K4Q-9M2X).");
  if (!/^[A-Z0-9/-]{1,24}$/.test(roll)) return fail("Enter a valid college roll number.");
  if (!settings.form.departments.includes(dept) || !settings.form.performanceTypes.includes(type)) return fail("Invalid department or performance type.");

  try {
    const ticketRef = db().collection("registration_tickets").doc(ticketCode);
    const performanceRef = col("performances").doc();
    await db().runTransaction(async (tx) => {
      const ticketSnap = await tx.get(ticketRef);
      if (!ticketSnap.exists) throw new RegistrationError("Ticket not found. Check your ticket number or registration status.", 404, "TICKET_NOT_FOUND");
      const registrationId = ticketSnap.data()?.registrationId;
      if (typeof registrationId !== "string") throw new RegistrationError("This ticket could not be verified. Contact the organising committee.", 403, "TICKET_INVALID");
      const registrationRef = col("registrations").doc(registrationId);
      const registrationSnap = await tx.get(registrationRef);
      if (!registrationSnap.exists) throw new RegistrationError("This ticket is no longer linked to an active registration.", 403, "TICKET_INVALID");
      const registration = registrationSnap.data() as { name: string; roll: string; dept: string; status: string };
      const previousPerformanceId = ticketSnap.data()?.performanceId;
      const previousPerformanceRef = typeof previousPerformanceId === "string" ? col("performances").doc(previousPerformanceId) : null;
      const previousPerformanceSnap = previousPerformanceRef ? await tx.get(previousPerformanceRef) : null;

      if (registration.status !== "Confirmed") throw new RegistrationError("Your registration must be Confirmed before you can submit a performance entry.", 403, "REGISTRATION_NOT_CONFIRMED");
      if (canonicalName(registration.name) !== canonicalName(name) || registration.roll !== roll || registration.dept !== dept) {
        throw new RegistrationError("The name, roll and department must match the registration linked to this ticket.", 403, "IDENTITY_MISMATCH");
      }
      if (previousPerformanceSnap?.exists && previousPerformanceSnap.data()?.status !== "Rejected") {
        throw new RegistrationError("A performance entry has already been submitted with this ticket. Contact the cultural team to make changes.", 409, "PERFORMANCE_EXISTS");
      }

      const timestamp = now();
      tx.create(performanceRef, {
        name: registration.name,
        roll: registration.roll,
        dept: registration.dept,
        type,
        title,
        members,
        ticketCode,
        registrationId,
        status: "Pending",
        createdAt: timestamp,
        updatedAt: timestamp,
      });
      tx.update(ticketRef, { performanceId: performanceRef.id, updatedAt: timestamp });
      addAuditEvent(tx, {
        actor: "registrant",
        action: "performance.submitted",
        entity: "performance",
        recordId: performanceRef.id,
        summary: "Confirmed registrant submitted a performance proposal",
        details: { roll, department: dept, ticketCode, type },
      });
    });
    revalidatePath("/performance");
    return NextResponse.json({ ok: true });
  } catch (error) {
    if (error instanceof RegistrationError) return fail(error.message, error.status);
    return fail("Server error. Please try again in a moment.", 500);
  }
}
