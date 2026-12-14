import { db, now, validId } from "@/lib/firebase";

/**
 * College ID card photos submitted at registration. They are kept in Firestore (free, no Storage plan needed),
 * are never served publicly, and can only be opened by a logged-in admin through /api/admin/id-card/[id].
 */
export const ID_CARD_COLLECTION = "id_cards";
const MAX_BYTES = 760_000;

/** Accepts the JPEG data URL the browser produces after compressing the photo. Returns the bytes, or null. */
export function parseIdPhoto(value: unknown): Buffer | null {
  if (typeof value !== "string" || !value.startsWith("data:image/jpeg;base64,") || value.length > 1_100_000) return null;
  const buf = Buffer.from(value.slice("data:image/jpeg;base64,".length), "base64");
  if (buf.length < 2_000 || buf.length > MAX_BYTES) return null;
  if (buf.subarray(0, 3).toString("hex") !== "ffd8ff") return null; // real JPEG signature
  return buf;
}

export async function saveIdCard(buf: Buffer): Promise<string> {
  const ref = await db().collection(ID_CARD_COLLECTION).add({ data: buf, type: "image/jpeg", size: buf.length, createdAt: now() });
  return ref.id;
}

export async function readIdCard(id: string): Promise<Buffer | null> {
  if (!validId(id)) return null;
  const snap = await db().collection(ID_CARD_COLLECTION).doc(id).get();
  const data = snap.data()?.data as Buffer | Uint8Array | undefined;
  return data ? Buffer.from(data) : null;
}

export async function deleteIdCard(id: string | undefined): Promise<void> {
  if (!id || !validId(id)) return;
  try { await db().collection(ID_CARD_COLLECTION).doc(id).delete(); } catch { /* best effort */ }
}
