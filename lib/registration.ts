import { createHash } from "node:crypto";
import { newTicketCode } from "@/lib/ticketCodeServer";
import { col, db, now } from "@/lib/firebase";
import { normalizePhone } from "@/lib/validate";
import { addAuditEvent, type AuditActor } from "@/lib/audit";
import { checkRoster } from "@/lib/roster";
import { deleteIdCard } from "@/lib/idCard";

type RegistrationData = {
  name: string;
  roll: string;
  phone: string;
  dept: string;
  payMethod: string;
  trx?: string;
  shirt?: string;
  food?: string;
  section?: string;
  gender?: string;
  sender?: string;
  note?: string;
  status?: string;
};

type RegistrationDoc = RegistrationData & {
  ticketCode?: string;
  checkedInAt?: string;
  rosterMatch?: string;
  rosterName?: string;
  idCardId?: string;
};

export class RegistrationError extends Error {
  constructor(message: string, readonly status = 400, readonly code = "INVALID") {
    super(message);
    this.name = "RegistrationError";
  }
}

const digest = (value: string) => createHash("sha256").update(value).digest("hex");
const ticketCode = () => newTicketCode();
const lockCollection = () => db().collection("registration_keys");
const ticketCollection = () => db().collection("registration_tickets");
const rollLockId = (roll: string, dept: string) => `roll_${digest(`${roll}\n${dept.toLowerCase()}`)}`;
const trxLockId = (trx: string) => `trx_${digest(trx.toUpperCase())}`;

/** `strict` is used for new public registrations only; edits to older records keep the lighter rules. */
function normalizeData(input: RegistrationData, strict = false): RegistrationData {
  const roll = input.roll.trim().replace(/\s+/g, "").toUpperCase();
  const phone = normalizePhone(input.phone);
  const senderRaw = (input.sender ?? "").trim();
  const sender = senderRaw ? normalizePhone(senderRaw) : "";
  const trx = (input.trx ?? "").trim().replace(/\s+/g, "").toUpperCase();

  if (!input.name.trim() || !roll || !input.dept.trim() || !input.payMethod.trim()) {
    throw new RegistrationError("Please fill in all required fields.");
  }
  if (!/^[A-Z0-9/-]{1,24}$/.test(roll)) {
    throw new RegistrationError("Enter a valid college roll number using letters, numbers, / or - only.");
  }
  if (!phone) throw new RegistrationError("Please enter a valid 11-digit Bangladesh mobile number.");
  if (senderRaw && !sender) throw new RegistrationError("Please enter a valid sender mobile number.");
  if (trx && !/^[A-Z0-9_-]{4,40}$/.test(trx)) {
    throw new RegistrationError("Please check the Transaction ID. Use letters and numbers only.");
  }
  if (input.payMethod.toLowerCase() !== "cash" && !trx) {
    throw new RegistrationError("Please enter your Transaction ID, or choose Cash as the payment method.");
  }
  if (strict && input.payMethod.toLowerCase() !== "cash") {
    if (!sender) throw new RegistrationError("Please enter the mobile number you paid from, so the committee can match it with your payment.");
    if (!/^[A-Z0-9]{8,16}$/.test(trx)) {
      throw new RegistrationError("A bKash or Nagad Transaction ID has 8 to 16 letters and numbers, with no spaces or symbols. Please check it and try again.");
    }
  }
  return {
    ...input,
    name: input.name.trim().slice(0, 120),
    roll,
    phone,
    dept: input.dept.trim().slice(0, 60),
    payMethod: input.payMethod.trim().slice(0, 40),
    trx,
    shirt: (input.shirt ?? "").trim().slice(0, 20),
    food: (input.food ?? "").trim().slice(0, 40),
    section: (input.section ?? "").trim().slice(0, 20),
    gender: (input.gender ?? "").trim().slice(0, 20),
    sender: sender || "",
    note: (input.note ?? "").trim().slice(0, 1000),
    status: input.status && ["Pending", "Confirmed", "Rejected"].includes(input.status) ? input.status : "Pending",
  };
}

/**
 * Create a registration, its private admission ticket and uniqueness locks atomically.
 * This also covers the admin's manual registration path, so it cannot bypass the public checks.
 */
export async function createRegistration(
  input: RegistrationData,
  actor: AuditActor = "public",
  extra: { idCardId?: string } = {},
): Promise<{ id: string; ticketCode: string }> {
  const data = normalizeData(input, actor === "public");
  // Check the official college list before touching the database. Admins may still add
  // someone who is not on the list; the record is flagged so it is visible later.
  const roster = await checkRoster(data.roll, data.dept, data.name);
  if (actor === "public" && roster.match === "not-listed") {
    throw new RegistrationError(
      "This roll number was not found in the college list for the department you selected. Check your roll and department, or contact the organising committee.",
      403,
      "NOT_IN_ROSTER",
    );
  }
  const registrations = col("registrations");
  const recordRef = registrations.doc();
  const rollRef = lockCollection().doc(rollLockId(data.roll, data.dept));
  const trxRef = data.trx ? lockCollection().doc(trxLockId(data.trx)) : null;

  for (let attempt = 0; attempt < 4; attempt += 1) {
    const code = ticketCode();
    const ticketRef = ticketCollection().doc(code);
    try {
      await db().runTransaction(async (tx) => {
        // All reads happen before any writes, as required by Firestore transactions.
        const rollLock = await tx.get(rollRef);
        const trxLock = trxRef ? await tx.get(trxRef) : null;
        const ticketSnap = await tx.get(ticketRef);
        const rollMatches = await tx.get(registrations.where("roll", "==", data.roll));
        const trxMatches = data.trx ? await tx.get(registrations.where("trx", "==", data.trx)) : null;

        if (ticketSnap.exists) throw new RegistrationError("Could not issue a ticket. Please submit again.", 503, "TICKET_COLLISION");
        if (trxLock?.exists) {
          throw new RegistrationError("This Transaction ID has already been used. A rejected registration must be corrected by the committee, not re-submitted with the same payment reference.", 409, "DUPLICATE_TRX");
        }

        const linkedIds = [
          rollLock.data()?.registrationId,
          trxLock?.data()?.registrationId,
          ...rollMatches.docs.map((d) => d.id),
          ...(trxMatches?.docs.map((d) => d.id) ?? []),
        ].filter((id): id is string => typeof id === "string" && id.length > 0);
        const uniqueIds = [...new Set(linkedIds)];
        const linkedSnapshots = await Promise.all(uniqueIds.map((id) => tx.get(registrations.doc(id))));
        const existing = linkedSnapshots
          .filter((snap) => snap.exists)
          .map((snap) => ({ id: snap.id, ...(snap.data() as RegistrationDoc) }));

        const sameStudent = existing.some((r) =>
          r.status !== "Rejected" && r.roll === data.roll && r.dept === data.dept,
        );
        if (sameStudent) {
          throw new RegistrationError(
            `This roll number is already registered in ${data.dept}. Use Check Status instead.`,
            409,
            "DUPLICATE_ROLL",
          );
        }
        if (data.trx && existing.some((r) => r.trx === data.trx)) {
          throw new RegistrationError("This Transaction ID has already been used.", 409, "DUPLICATE_TRX");
        }

        const createdAt = now();
        tx.create(recordRef, { ...data, ticketCode: code, rosterMatch: roster.match, rosterName: roster.officialName ?? "", ...(extra.idCardId ? { idCardId: extra.idCardId } : {}), createdAt, updatedAt: createdAt });
        tx.set(rollRef, { registrationId: recordRef.id, updatedAt: createdAt });
        if (trxRef) tx.set(trxRef, { registrationId: recordRef.id, updatedAt: createdAt });
        tx.create(ticketRef, { registrationId: recordRef.id, createdAt });
        addAuditEvent(tx, {
          actor,
          action: "registration.created",
          entity: "registration",
          recordId: recordRef.id,
          summary: "New registration and private ticket issued",
          details: { roll: data.roll, department: data.dept, ticketCode: code, status: data.status ?? "Pending", collegeList: roster.match },
        });
      });
      return { id: recordRef.id, ticketCode: code };
    } catch (error) {
      if (error instanceof RegistrationError && error.code === "TICKET_COLLISION") continue;
      throw error;
    }
  }
  throw new RegistrationError("Could not issue a unique ticket right now. Please try again.", 503, "TICKET_UNAVAILABLE");
}

/** Keep the unique roll / transaction locks correct when an admin edits a registration. */
export async function updateRegistration(id: string, patch: Record<string, string>): Promise<void> {
  const registrations = col("registrations");
  const recordRef = registrations.doc(id);
  await db().runTransaction(async (tx) => {
    const recordSnap = await tx.get(recordRef);
    if (!recordSnap.exists) throw new RegistrationError("Registration not found.", 404, "NOT_FOUND");
    const old = recordSnap.data() as RegistrationDoc;
    const merged = normalizeData({
      name: patch.name ?? old.name,
      roll: patch.roll ?? old.roll,
      phone: patch.phone ?? old.phone,
      dept: patch.dept ?? old.dept,
      payMethod: patch.payMethod ?? old.payMethod,
      trx: patch.trx ?? old.trx ?? "",
      shirt: patch.shirt ?? old.shirt ?? "",
      food: patch.food ?? old.food ?? "",
      section: patch.section ?? old.section ?? "",
      gender: patch.gender ?? old.gender ?? "",
      sender: patch.sender ?? old.sender ?? "",
      note: patch.note ?? old.note ?? "",
      status: patch.status ?? old.status ?? "Pending",
    });

    const oldRollRef = lockCollection().doc(rollLockId(old.roll, old.dept));
    const newRollRef = lockCollection().doc(rollLockId(merged.roll, merged.dept));
    const oldTrxRef = old.trx ? lockCollection().doc(trxLockId(old.trx)) : null;
    const newTrxRef = merged.trx ? lockCollection().doc(trxLockId(merged.trx)) : null;

    const refs = [oldRollRef, newRollRef, ...(oldTrxRef ? [oldTrxRef] : []), ...(newTrxRef ? [newTrxRef] : [])];
    const lockSnaps = await Promise.all(refs.map((ref) => tx.get(ref)));
    const rollMatches = await tx.get(registrations.where("roll", "==", merged.roll));
    const trxMatches = merged.trx ? await tx.get(registrations.where("trx", "==", merged.trx)) : null;
    const ids = [
      ...lockSnaps.map((snap) => snap.data()?.registrationId),
      ...rollMatches.docs.map((d) => d.id),
      ...(trxMatches?.docs.map((d) => d.id) ?? []),
    ].filter((value): value is string => typeof value === "string" && value !== id);
    const related = [...new Set(ids)];
    const linked = await Promise.all(related.map((otherId) => tx.get(registrations.doc(otherId))));
    const otherRegistrations = linked.filter((snap) => snap.exists).map((snap) => snap.data() as RegistrationDoc);
    const active = otherRegistrations.filter((r) => r.status !== "Rejected");
    const newTrxIndex = newTrxRef ? refs.findIndex((r) => r.path === newTrxRef.path) : -1;
    const newTrxLock = newTrxIndex >= 0 ? lockSnaps[newTrxIndex] : null;

    if (active.some((r) => r.roll === merged.roll && r.dept === merged.dept)) {
      throw new RegistrationError("Another active registration already uses this roll number in that department.", 409, "DUPLICATE_ROLL");
    }
    if (merged.trx && ((newTrxLock?.exists && newTrxLock.data()?.registrationId !== id)
      || otherRegistrations.some((r) => r.trx === merged.trx))) {
      throw new RegistrationError("This Transaction ID has already been used.", 409, "DUPLICATE_TRX");
    }

    const sameRollKey = old.roll === merged.roll && old.dept === merged.dept;
    const sameTrxKey = (old.trx ?? "") === (merged.trx ?? "");
    const timestamp = now();
    if (!sameRollKey) {
      const oldLock = lockSnaps[0];
      if (oldLock.data()?.registrationId === id) tx.delete(oldRollRef);
      tx.set(newRollRef, { registrationId: id, updatedAt: timestamp });
    } else if (!lockSnaps[1].exists) {
      tx.set(newRollRef, { registrationId: id, updatedAt: timestamp });
    }
    if (!sameTrxKey) {
      if (oldTrxRef) {
        const oldTrxSnap = lockSnaps[2];
        if (oldTrxSnap?.data()?.registrationId === id) tx.delete(oldTrxRef);
      }
      if (newTrxRef) tx.set(newTrxRef, { registrationId: id, updatedAt: timestamp });
    } else if (newTrxRef) {
      if (!newTrxLock?.exists) tx.set(newTrxRef, { registrationId: id, updatedAt: timestamp });
    }

    const { status, ...fields } = merged;
    void status;
    const identityChanged = old.roll !== merged.roll || old.dept !== merged.dept || old.name !== merged.name;
    const rosterFields = identityChanged
      ? await checkRoster(merged.roll, merged.dept, merged.name).then((r) => ({ rosterMatch: r.match, rosterName: r.officialName ?? "" }))
      : {};
    tx.update(recordRef, { ...fields, ...rosterFields, status: merged.status, updatedAt: timestamp });
    addAuditEvent(tx, {
      actor: "admin",
      action: "registration.updated",
      entity: "registration",
      recordId: id,
      summary: "Registration details or status updated",
      details: {
        changedFields: Object.keys(patch).join(", "),
        previousStatus: old.status ?? "Pending",
        newStatus: merged.status ?? "Pending",
      },
    });
  });
}

/** Issue a ticket to an older registration created before ticket numbers were introduced. */
export async function ensureTicketCode(id: string, actor: AuditActor = "registrant"): Promise<string> {
  const recordRef = col("registrations").doc(id);
  for (let attempt = 0; attempt < 4; attempt += 1) {
    const code = ticketCode();
    const ticketRef = ticketCollection().doc(code);
    let result = "";
    try {
      await db().runTransaction(async (tx) => {
        const recordSnap = await tx.get(recordRef);
        if (!recordSnap.exists) throw new RegistrationError("Registration not found.", 404, "NOT_FOUND");
        const current = recordSnap.data() as RegistrationDoc;
        if (current.ticketCode) {
          result = current.ticketCode;
          const existingTicket = ticketCollection().doc(current.ticketCode);
          const existingTicketSnap = await tx.get(existingTicket);
          if (existingTicketSnap.exists && existingTicketSnap.data()?.registrationId !== id) {
            throw new RegistrationError("This ticket is linked to another registration. Contact the administrator.", 409, "INVALID_TICKET");
          }
          if (!existingTicketSnap.exists) tx.create(existingTicket, { registrationId: id, createdAt: now() });
          return;
        }
        const ticketSnap = await tx.get(ticketRef);
        if (ticketSnap.exists) throw new RegistrationError("Ticket collision.", 503, "TICKET_COLLISION");
        const timestamp = now();
        tx.update(recordRef, { ticketCode: code, updatedAt: timestamp });
        tx.create(ticketRef, { registrationId: id, createdAt: timestamp });
        addAuditEvent(tx, {
          actor,
          action: "ticket.issued",
          entity: "registration",
          recordId: id,
          summary: "Unique ticket issued to a legacy registration",
          details: { ticketCode: code },
        });
        result = code;
      });
      return result;
    } catch (error) {
      if (error instanceof RegistrationError && error.code === "TICKET_COLLISION") continue;
      throw error;
    }
  }
  throw new RegistrationError("Could not issue a unique ticket. Please try again.", 503, "TICKET_UNAVAILABLE");
}

/** Mark a confirmed ticket as used exactly once. The organiser must compare the student's college ID. */
export async function checkInRegistration(id: string): Promise<void> {
  const recordRef = col("registrations").doc(id);
  await db().runTransaction(async (tx) => {
    const recordSnap = await tx.get(recordRef);
    if (!recordSnap.exists) throw new RegistrationError("Registration not found.", 404, "NOT_FOUND");
    const record = recordSnap.data() as RegistrationDoc;
    if (record.status !== "Confirmed") throw new RegistrationError("Only confirmed registrations can be checked in.", 409, "NOT_CONFIRMED");
    if (!record.ticketCode) throw new RegistrationError("Issue a ticket before check-in.", 409, "NO_TICKET");
    if (record.checkedInAt) throw new RegistrationError("This ticket has already been used for check-in.", 409, "ALREADY_CHECKED_IN");
    const ticketRef = ticketCollection().doc(record.ticketCode);
    const ticketSnap = await tx.get(ticketRef);
    if (!ticketSnap.exists || ticketSnap.data()?.registrationId !== id) {
      throw new RegistrationError("Ticket verification failed. Contact the administrator.", 409, "INVALID_TICKET");
    }
    const timestamp = now();
    tx.update(recordRef, { checkedInAt: timestamp, checkedInBy: "admin", updatedAt: timestamp });
    addAuditEvent(tx, {
      actor: "admin",
      action: "ticket.checked-in",
      entity: "registration",
      recordId: id,
      summary: "Confirmed ticket checked in once",
      details: { ticketCode: record.ticketCode },
    });
  });
}

/** Remove a registration and release its unique keys and ticket. */
export async function deleteRegistration(id: string): Promise<void> {
  const recordRef = col("registrations").doc(id);
  let idCardId: string | undefined;
  await db().runTransaction(async (tx) => {
    const recordSnap = await tx.get(recordRef);
    if (!recordSnap.exists) return;
    const record = recordSnap.data() as RegistrationDoc;
    idCardId = record.idCardId;
    const rollRef = lockCollection().doc(rollLockId(record.roll, record.dept));
    const trxRef = record.trx ? lockCollection().doc(trxLockId(record.trx)) : null;
    const ticketRef = record.ticketCode ? ticketCollection().doc(record.ticketCode) : null;
    const rollSnap = await tx.get(rollRef);
    const trxSnap = trxRef ? await tx.get(trxRef) : null;
    const ticketSnap = ticketRef ? await tx.get(ticketRef) : null;
    if (rollSnap.data()?.registrationId === id) tx.delete(rollRef);
    if (trxRef && trxSnap?.data()?.registrationId === id) tx.delete(trxRef);
    if (ticketRef && ticketSnap?.data()?.registrationId === id) tx.delete(ticketRef);
    tx.delete(recordRef);
    addAuditEvent(tx, {
      actor: "admin",
      action: "registration.deleted",
      entity: "registration",
      recordId: id,
      summary: "Registration, ticket and uniqueness keys deleted",
      details: { roll: record.roll, department: record.dept, ticketCode: record.ticketCode ?? null },
    });
  });
  await deleteIdCard(idCardId); // the ID photo goes with the registration
}

/** Door check: find a registration from the code printed (and QR-encoded) on its ticket. */
export async function findByTicket(code: string) {
  const ticket = await ticketCollection().doc(code).get();
  const id = ticket.data()?.registrationId;
  if (!ticket.exists || typeof id !== "string") return null;
  const reg = await col("registrations").doc(id).get();
  if (!reg.exists) return null;
  const d = reg.data() as RegistrationDoc;
  return {
    id: reg.id,
    name: d.name,
    roll: d.roll,
    dept: d.dept,
    section: d.section ?? "",
    gender: d.gender ?? "",
    shirt: d.shirt ?? "",
    food: d.food ?? "",
    payMethod: d.payMethod,
    status: d.status ?? "Pending",
    ticketCode: d.ticketCode ?? code,
    checkedInAt: d.checkedInAt ?? "",
    rosterMatch: d.rosterMatch ?? "not-checked",
    rosterName: d.rosterName ?? "",
    hasIdCard: Boolean(d.idCardId),
  };
}
