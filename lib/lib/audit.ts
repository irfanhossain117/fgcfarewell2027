import { createHash } from "node:crypto";
import type { Transaction } from "firebase-admin/firestore";
import { db, now } from "@/lib/firebase";

export type AuditActor = "admin" | "registrant" | "public";

/** Add an audit event inside the same Firestore transaction as the protected change. */
export function addAuditEvent(
  tx: Transaction,
  event: { actor: AuditActor; action: string; entity: string; recordId?: string; summary?: string; details?: Record<string, string | number | boolean | null> },
) {
  const ref = db().collection("audit_logs").doc();
  tx.create(ref, {
    ...event,
    createdAt: now(),
  });
}

/** Audit non-transactional admin operations such as content edits and settings changes. */
export async function logAdminAction(
  req: Request,
  event: { action: string; entity: string; recordId?: string; summary?: string },
) {
  const ip = req.headers.get("x-real-ip")?.trim()
    || req.headers.get("x-forwarded-for")?.split(",")[0].trim()
    || "unknown";
  const salt = process.env.AUTH_SECRET || "fgc-audit-fingerprint";
  const ipFingerprint = createHash("sha256").update(`${salt}:${ip}`).digest("hex").slice(0, 20);
  await db().collection("audit_logs").add({ actor: "admin", ...event, ipFingerprint, createdAt: now() });
}
