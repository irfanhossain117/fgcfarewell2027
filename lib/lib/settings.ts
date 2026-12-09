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
  const ref = db().doc(SETTINGS_DOC);
  const snap = await ref.get();
  const current = sanitizeSettings(snap.data());
  // Only the allowlisted operational fields survive sanitization. Existing
  // content, branding, colours, navigation and form choices remain static.
  const clean = sanitizeSettings(input, current);
  await ref.set(clean);
  return clean;
}
