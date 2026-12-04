import { cache } from "react";
import { db, SETTINGS_DOC } from "@/lib/firebase";
import { DEFAULT_SETTINGS, sanitizeSettings, type Settings } from "@/lib/siteConfig";

/** Server-side: read site settings (falls back to defaults if Firebase is unreachable). */
export const getSettings = cache(async (): Promise<Settings> => {
  try {
    const snap = await db().doc(SETTINGS_DOC).get();
    return sanitizeSettings(snap.data());
  } catch {
    return DEFAULT_SETTINGS;
  }
});

export async function saveSettings(input: unknown): Promise<Settings> {
  const clean = sanitizeSettings(input);
  await db().doc(SETTINGS_DOC).set(clean);
  return clean;
}
