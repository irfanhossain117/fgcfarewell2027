/**
 * Short, easy-to-read ticket numbers such as FGC-7K4Q-9M2X.
 * The alphabet leaves out 0/O, 1/I/L so a number can be read aloud or typed by hand without mistakes.
 * Tickets issued earlier (FGC27- followed by 32 hex characters) keep working.
 */
export const TICKET_ALPHABET = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";
export const TICKET_PATTERN = /^(?:FGC-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{4}-[ABCDEFGHJKMNPQRSTUVWXYZ2-9]{4}|FGC27-[A-F0-9]{32})$/;

/** Forgive typing without dashes, lower case or stray spaces. Returns "" when it cannot be a ticket number. */
export function normalizeTicketCode(value: unknown): string {
  const v = String(value ?? "").toUpperCase().replace(/[\s_]+/g, "");
  const short = v.match(/^FGC-?([A-Z0-9]{4})-?([A-Z0-9]{4})$/);
  const code = short ? `FGC-${short[1]}-${short[2]}` : v;
  return TICKET_PATTERN.test(code) ? code : "";
}

/** Find a ticket number inside pasted text or a scanned link. */
export function extractTicketCode(text: string): string {
  const m = text.toUpperCase().match(/FGC27-[A-F0-9]{32}|FGC-?[A-Z0-9]{4}-?[A-Z0-9]{4}/);
  return m ? normalizeTicketCode(m[0]) : "";
}
