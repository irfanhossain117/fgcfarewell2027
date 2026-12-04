import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getFirestore, type QuerySnapshot } from "firebase-admin/firestore";
import type { CollectionKey } from "@/lib/collections";

/** Firestore collection names (same names the old Firebase version used). */
export const COLLECTION_NAMES: Record<CollectionKey, string> = {
  registrations: "registrations",
  performances: "performances",
  schedule: "schedule_items",
  guests: "guests",
  notices: "notices",
  photos: "photos",
};
export const SETTINGS_DOC = "settings/site";

/** Server-only Firestore handle (Admin SDK → bypasses client rules, never exposed to the browser). */
export function db() {
  if (!getApps().length) {
    const projectId = process.env.FIREBASE_PROJECT_ID;
    const clientEmail = process.env.FIREBASE_CLIENT_EMAIL;
    const privateKey = process.env.FIREBASE_PRIVATE_KEY?.replace(/\\n/g, "\n");
    if (!projectId || !clientEmail || !privateKey) {
      throw new Error("Firebase env vars missing: FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, FIREBASE_PRIVATE_KEY (see .env.example).");
    }
    initializeApp({ credential: cert({ projectId, clientEmail, privateKey }) });
  }
  return getFirestore();
}

export const col = (key: CollectionKey) => db().collection(COLLECTION_NAMES[key]);

/** Firestore snapshot → plain objects with a string `id`. */
export function rows<T = Record<string, unknown>>(snap: QuerySnapshot): T[] {
  return snap.docs.map((d) => ({ id: d.id, ...d.data() }) as T);
}

export const byNewest = (a: { createdAt?: string }, b: { createdAt?: string }) => String(b.createdAt ?? "").localeCompare(String(a.createdAt ?? ""));
export const byOrder = (a: { order?: number; createdAt?: string }, b: { order?: number; createdAt?: string }) =>
  (a.order ?? 0) - (b.order ?? 0) || String(a.createdAt ?? "").localeCompare(String(b.createdAt ?? ""));

export const now = () => new Date().toISOString();
export const validId = (id: string) => /^[A-Za-z0-9_-]{1,40}$/.test(id);
