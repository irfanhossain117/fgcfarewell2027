import { createHash } from "node:crypto";
import { db } from "@/lib/firebase";

const hits = new Map<string, { n: number; t: number }>();

function localRateLimit(key: string, max: number, windowMs: number): boolean {
  const current = Date.now();
  if (hits.size > 5000) {
    for (const [k, v] of hits) if (current - v.t > windowMs) hits.delete(k);
  }
  const hit = hits.get(key);
  if (!hit || current - hit.t > windowMs) {
    hits.set(key, { n: 1, t: current });
    return true;
  }
  hit.n += 1;
  return hit.n <= max;
}

/**
 * Shared Firestore-backed rate limit across serverless instances, with a local fallback
 * for development / temporary Firestore outages. The stored key is a hash, not the raw IP.
 */
export async function rateLimit(key: string, max: number, windowMs: number): Promise<boolean> {
  const localAllowed = localRateLimit(key, max, windowMs);
  if (!localAllowed) return false;

  try {
    const secret = process.env.AUTH_SECRET || "fgc-farewell-rate-limit";
    const id = createHash("sha256").update(`${secret}:${key}`).digest("hex");
    const ref = db().collection("_security_rate_limits").doc(id);
    return await db().runTransaction(async (tx) => {
      const snap = await tx.get(ref);
      const current = Date.now();
      const data = snap.data() as { count?: number; windowStartedAt?: number } | undefined;
      const start = Number(data?.windowStartedAt ?? 0);
      const count = Number(data?.count ?? 0);

      if (!snap.exists || !start || current - start >= windowMs) {
        tx.set(ref, {
          count: 1,
          windowStartedAt: current,
          expiresAt: new Date(current + windowMs * 3),
        });
        return true;
      }
      if (count >= max) return false;
      tx.update(ref, { count: count + 1, expiresAt: new Date(current + windowMs * 3) });
      return true;
    });
  } catch {
    // Registration / status endpoints still depend on Firestore and will fail closed there.
    // Admin login remains usable during a temporary database outage, but only with this instance's limit.
    return localAllowed;
  }
}

export function clientIp(req: Request): string {
  return req.headers.get("x-real-ip")?.trim()
    || req.headers.get("x-forwarded-for")?.split(",")[0].trim()
    || "unknown";
}
