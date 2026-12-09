/** Normalise a Bangladeshi mobile number to 01XXXXXXXXX. Returns null if invalid. */
export function normalizePhone(input: string): string | null {
  const raw = String(input || "").trim();
  // Permit common phone formatting, but do not silently accept arbitrary text around digits.
  if (!raw || !/^[+\d\s().-]+$/.test(raw)) return null;
  let digits = raw.replace(/\D/g, "");
  if (digits.startsWith("880")) digits = digits.slice(2);
  if (digits.length === 10 && digits.startsWith("1")) digits = "0" + digits;
  return /^01[3-9]\d{8}$/.test(digits) ? digits : null;
}

export function cleanString(v: unknown, max = 200): string {
  return typeof v === "string" ? v.trim().slice(0, max) : "";
}
