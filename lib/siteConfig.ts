/**
 * Public site content is intentionally static. Only event operations and
 * registration availability are editable by the organising committee.
 * Safe to import from both server and client code.
 */

const page = (label: string, title: string, desc: string, empty: string) => ({ label, title, desc, empty });

export const DEFAULT_SETTINGS = {
  brand: {
    name: "Feni Government College",
    subtitle: "HSC Batch 2027 · Farewell",
    estd: "Established 1922 · Feni, Bangladesh",
    logoUrl: "/crest.png",
  },
  hero: {
    badge: "Farewell Ceremony · বিদায় অনুষ্ঠান",
    kicker: "Feni Government College",
    title: "HSC Batch 2027 Farewell",
    bangla: "একটি অধ্যায়ের শেষ, নতুন যাত্রার শুরু।",
    lead: "The official farewell website of the HSC Batch 2027 — register for the ceremony, complete your payment, join the cultural program and stay updated with every notice, all in one place.",
    chips: ["Science", "Arts / Humanities", "Commerce / Business Studies"],
    ctaPrimary: "Register Now",
    ctaSecondary: "View Program",
    countdownLabel: "Countdown to Farewell Day",
    bgImage: "/campus.jpg",
    bgOpacity: "55",
  },
  event: {
    date: "",
    time: "",
    countdownTime: "09:00",
    venue: "",
    fee: "",
    deadline: "",
    bkash: "",
    nagad: "",
    help: "Contact your class representative or the farewell organising committee at the college office.",
  },
  form: {
    registrationOpen: true,
    closedMessage: "Registration is currently closed. Please contact the organising committee.",
    departments: ["Science", "Arts", "Commerce"],
    sections: ["A", "B", "C", "D"],
    genders: ["Male", "Female"],
    showTicketQr: true,
    shirtSizes: ["S", "M", "L", "XL", "XXL"],
    foods: ["Regular", "Vegetarian"],
    payMethods: ["bKash", "Nagad", "Cash"],
    performanceTypes: ["Song", "Recitation", "Dance", "Drama / Skit", "Comedy", "Instrumental", "Other"],
  },
  nav: {
    links: ["Program|/program", "Register|/register", "Check Status|/status", "Performance|/performance", "Attendees|/attendees", "Gallery|/gallery", "Albums|/albums"],
  },
  pages: {
    event: page("Event Details", "Everything you need to know", "Date, venue and fee will be published here as soon as the organising committee confirms them.", ""),
    program: page("Program Details", "Program schedule", "The full running order of the farewell day — speeches, cultural performances, photo session and more.", "The program schedule will be published here once it is finalised."),
    guests: page("Honourable Guests", "Guests & teachers", "Chief guest, special guests and the teachers who will grace the ceremony.", "Guest names will be published here once confirmed."),
    register: page("Registration", "Register for the farewell", "Fill in the form carefully. Your registration is saved as Pending and becomes Confirmed after the committee verifies your payment.", ""),
    status: page("Payment Status", "Check your registration status", "Enter your college roll number and the mobile number you registered with.", "Your registration and payment status will appear here."),
    performance: page("Cultural Program", "Perform on farewell day", "Song, recitation, dance, drama, comedy — sign up here if you want to perform. The cultural team will review and approve entries.", "Approved performances will appear here."),
    attendees: page("Attendee List", "Who is coming", "All registered students of the HSC Batch 2027 farewell. Use search and filters to find a name.", "Registered students will appear here. Be the first to register!"),
    albums: page("Photo Albums", "Batch photo albums", "Farewell day and batch photos, kept on Google Drive. Open a photo to view it, or open the whole album in Google Drive to download.", "Photo albums will be added here by the organising committee."),
    gallery: page("Memories", "Photo gallery", "Batch memories and farewell day photos will be published here.", "Photos will be added here by the organising committee."),
  },
  footer: {
    about: "HSC Batch 2027 — Farewell Ceremony",
    copyright: "© HSC Batch 2027, Feni Government College — Farewell Organising Committee.",
  },
  theme: {
    // The public site always uses the fixed Lal Iṭ (brick + crest blue) palette from globals.css.
    defaultMode: "light",
    showToggle: false,
  },
};

export type Settings = typeof DEFAULT_SETTINGS;

/** Deep-merge arbitrary input onto defaults, keeping only known keys with the right type. */
function merge<T>(base: T, input: unknown): T {
  if (Array.isArray(base)) {
    if (!Array.isArray(input)) return base;
    return input
      .filter((x): x is string => typeof x === "string")
      .map((s) => s.trim().slice(0, 300))
      .filter(Boolean)
      .slice(0, 60) as unknown as T;
  }
  if (base && typeof base === "object") {
    const src = input && typeof input === "object" ? (input as Record<string, unknown>) : {};
    const out: Record<string, unknown> = {};
    for (const k of Object.keys(base)) out[k] = merge((base as Record<string, unknown>)[k], src[k]);
    return out as T;
  }
  if (typeof base === "string") return (typeof input === "string" ? input.trim().slice(0, 2000) : base) as T;
  if (typeof base === "boolean") return (typeof input === "boolean" ? input : base) as T;
  return base;
}

/** Normalize supported Bangladesh mobile formats used for bKash / Nagad. */
export function normalizeBangladeshPaymentNumber(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const compact = value.trim().replace(/[\s()-]/g, "");
  if (!compact) return "";
  const local = compact.startsWith("+880")
    ? `0${compact.slice(4)}`
    : compact.startsWith("880")
      ? `0${compact.slice(3)}`
      : compact;
  return /^01[3-9]\d{8}$/.test(local) ? local : null;
}

export function sanitizeSettings(input: unknown, base: Settings = DEFAULT_SETTINGS): Settings {
  // Merge against the current operational values, then restore every public
  // content/design field from defaults so it cannot be changed through the API.
  const merged = merge(base, input);
  const clean = JSON.parse(JSON.stringify(DEFAULT_SETTINGS)) as Settings;

  clean.event = { ...DEFAULT_SETTINGS.event, ...merged.event };
  clean.event.bkash = normalizeBangladeshPaymentNumber(merged.event.bkash) ?? "";
  clean.event.nagad = normalizeBangladeshPaymentNumber(merged.event.nagad) ?? "";
  // Lists the committee manages from the admin panel (one entry per line, no duplicates).
  const list = (items: string[]) => [...new Set(items.map((x) => x.slice(0, 40)))];
  const departments = list(merged.form.departments);
  clean.form.departments = departments.length ? departments : DEFAULT_SETTINGS.form.departments;
  clean.form.sections = list(merged.form.sections);
  clean.form.genders = list(merged.form.genders);
  clean.form.showTicketQr = merged.form.showTicketQr;
  clean.form.registrationOpen = merged.form.registrationOpen;
  clean.form.closedMessage = merged.form.closedMessage;
  return clean;
}

/* ---------------- Admin → Event Settings form definition ---------------- */
export type FieldType = "text" | "textarea" | "date" | "number" | "list" | "color" | "select" | "toggle" | "tel" | "url" | "image" | "media";
export type SettingField = { group: string; path: string; label: string; type: FieldType; hint?: string; placeholder?: string; options?: string[]; full?: boolean };

const f = (group: string, path: string, label: string, type: FieldType = "text", extra: Partial<SettingField> = {}): SettingField => ({ group, path, label, type, ...extra });

export const SETTING_FIELDS: SettingField[] = [
  f("Event details", "event.date", "Event date", "date"),
  f("Event details", "event.time", "Event time", "text", { hint: "e.g. 9:00 AM – 4:00 PM" }),
  f("Event details", "event.countdownTime", "Countdown start (Bangladesh time)", "text", { hint: "24-hour format, e.g. 09:00" }),
  f("Event details", "event.venue", "Venue", "text", { full: true }),
  f("Event details", "event.fee", "Registration fee (৳)", "number"),
  f("Event details", "event.deadline", "Registration deadline", "date", { hint: "Registration closes automatically after this date." }),
  f("Event details", "event.help", "Committee contact / help note", "textarea", { full: true }),
  f("Payment numbers", "event.bkash", "bKash Personal number", "tel", {
    hint: "Displayed on the public Register page. Enter 01XXXXXXXXX or +8801XXXXXXXXX.",
    placeholder: "01XXXXXXXXX or +8801XXXXXXXXX",
  }),
  f("Payment numbers", "event.nagad", "Nagad Personal number", "tel", {
    hint: "Displayed on the public Register page. Enter 01XXXXXXXXX or +8801XXXXXXXXX.",
    placeholder: "01XXXXXXXXX or +8801XXXXXXXXX",
  }),
  f("Registration form options", "form.departments", "Departments", "list", { hint: "One per line, e.g. Science / Arts / Commerce. Renaming one does not change students who already registered." }),
  f("Registration form options", "form.sections", "Sections", "list", { hint: "One per line, e.g. A, B, C. Leave empty to hide the Section box on the form." }),
  f("Registration form options", "form.genders", "Gender options", "list", { hint: "One per line, e.g. Male, Female. Leave empty to hide this box on the form." }),
  f("Ticket", "form.showTicketQr", "Show a QR code on tickets", "toggle", { hint: "Turn off if you only want students to show the short ticket number (FGC-XXXX-XXXX) at the gate." }),
  f("Registration control", "form.registrationOpen", "Accept new registrations", "toggle"),
  f("Registration control", "form.closedMessage", "Message shown when registration is closed", "textarea", { full: true }),
];

/* ---------------- helpers ---------------- */
export function getPath(obj: unknown, path: string): unknown {
  return path.split(".").reduce<unknown>((o, k) => (o && typeof o === "object" ? (o as Record<string, unknown>)[k] : undefined), obj);
}
export function setPath<T>(obj: T, path: string, value: unknown): T {
  const clone = JSON.parse(JSON.stringify(obj));
  const keys = path.split(".");
  let cur = clone;
  for (const k of keys.slice(0, -1)) cur = cur[k];
  cur[keys[keys.length - 1]] = value;
  return clone;
}
export function parseNav(lines: string[]): { label: string; href: string }[] {
  return lines
    .map((l) => l.split("|"))
    .filter((p) => p.length >= 2 && p[0].trim() && p[1].trim())
    .map((p) => ({ label: p[0].trim(), href: p[1].trim() }));
}
export function fmtDate(iso: string): string {
  if (!iso) return "";
  const d = new Date(iso + "T00:00:00Z");
  return isNaN(d.getTime()) ? iso : d.toLocaleDateString("en-GB", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
}
export function money(n: string | number): string {
  return "৳" + Number(n || 0).toLocaleString("en-IN");
}
export function isRegistrationOpen(s: Settings): boolean {
  if (!s.form.registrationOpen) return false;
  if (!s.event.deadline) return true;
  const today = new Date().toLocaleDateString("en-CA", { timeZone: "Asia/Dhaka" });
  return today <= s.event.deadline;
}

/** Farewell day as an ISO timestamp (Bangladesh time), or null when no date is set. */
export function eventTarget(e: { date: string; countdownTime: string }): string | null {
  return e.date ? `${e.date}T${/^\d{2}:\d{2}$/.test(e.countdownTime) ? e.countdownTime : "09:00"}:00+06:00` : null;
}
