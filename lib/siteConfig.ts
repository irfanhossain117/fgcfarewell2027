/**
 * SINGLE SOURCE OF TRUTH for every editable piece of text on the site.
 * - DEFAULT_SETTINGS  → what the site shows before the admin changes anything
 * - SETTING_FIELDS    → what appears in Admin → Site Settings (add a field here and it becomes editable)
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
    bgImage: "",
    bgOpacity: "38",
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
    shirtSizes: ["S", "M", "L", "XL", "XXL"],
    foods: ["Regular", "Vegetarian"],
    payMethods: ["bKash", "Nagad", "Cash"],
    performanceTypes: ["Song", "Recitation", "Dance", "Drama / Skit", "Comedy", "Instrumental", "Other"],
  },
  nav: {
    links: ["Program|/program", "Register|/register", "Check Status|/status", "Performance|/performance", "Attendees|/attendees", "Gallery|/gallery"],
  },
  pages: {
    event: page("Event Details", "Everything you need to know", "Date, venue and fee will be published here as soon as the organising committee confirms them.", ""),
    program: page("Program Details", "Program schedule", "The full running order of the farewell day — speeches, cultural performances, photo session and more.", "The program schedule will be published here once it is finalised."),
    guests: page("Honourable Guests", "Guests & teachers", "Chief guest, special guests and the teachers who will grace the ceremony.", "Guest names will be published here once confirmed."),
    register: page("Registration", "Register for the farewell", "Fill in the form carefully. Your registration is saved as Pending and becomes Confirmed after the committee verifies your payment.", ""),
    status: page("Payment Status", "Check your registration status", "Enter your college roll number and the mobile number you registered with.", "Your registration and payment status will appear here."),
    performance: page("Cultural Program", "Perform on farewell day", "Song, recitation, dance, drama, comedy — sign up here if you want to perform. The cultural team will review and approve entries.", "Approved performances will appear here."),
    attendees: page("Attendee List", "Who is coming", "All registered students of the HSC Batch 2027 farewell. Use search and filters to find a name.", "Registered students will appear here. Be the first to register!"),
    gallery: page("Memories", "Photo gallery", "Batch memories and farewell day photos will be published here.", "Photos will be added here by the organising committee."),
  },
  footer: {
    about: "HSC Batch 2027 — Farewell Ceremony",
    copyright: "© HSC Batch 2027, Feni Government College — Farewell Organising Committee.",
  },
  theme: {
    defaultMode: "light",
    showToggle: true,
    navy: "#0a2540",
    accent: "#0b7fb8",
    accentDark: "#3aa9dc",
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

export function sanitizeSettings(input: unknown): Settings {
  const s = merge(DEFAULT_SETTINGS, input);
  const hex = /^#[0-9a-f]{6}$/i;
  for (const k of ["navy", "accent", "accentDark"] as const) if (!hex.test(s.theme[k])) s.theme[k] = DEFAULT_SETTINGS.theme[k];
  if (!["system", "light", "dark"].includes(s.theme.defaultMode)) s.theme.defaultMode = "system";
  for (const k of ["departments", "payMethods", "performanceTypes"] as const) if (!s.form[k].length) s.form[k] = DEFAULT_SETTINGS.form[k];
  if (!s.nav.links.length) s.nav.links = DEFAULT_SETTINGS.nav.links;
  if (!s.brand.logoUrl) s.brand.logoUrl = DEFAULT_SETTINGS.brand.logoUrl;
  // Hero background: empty = no photo. Opacity is a number 0–100 kept as text.
  const op = s.hero.bgOpacity.trim() === "" ? NaN : Number(s.hero.bgOpacity);
  s.hero.bgOpacity = String(Number.isFinite(op) ? Math.min(100, Math.max(0, Math.round(op))) : DEFAULT_SETTINGS.hero.bgOpacity);
  return s;
}

/* ---------------- Admin → Site Settings form definition ---------------- */
export type FieldType = "text" | "textarea" | "date" | "number" | "list" | "color" | "select" | "toggle" | "tel" | "url" | "image" | "media";
export type SettingField = { group: string; path: string; label: string; type: FieldType; hint?: string; options?: string[]; full?: boolean };

const f = (group: string, path: string, label: string, type: FieldType = "text", extra: Partial<SettingField> = {}): SettingField => ({ group, path, label, type, ...extra });

export const SETTING_FIELDS: SettingField[] = [
  f("Brand", "brand.name", "College / site name"),
  f("Brand", "brand.subtitle", "Header subtitle"),
  f("Brand", "brand.estd", "Established line"),
  f("Brand", "brand.logoUrl", "Logo", "image", { hint: "Upload a new logo, or paste an https:// link. Default is /crest.png.", full: true }),
  f("Home hero", "hero.badge", "Badge text"),
  f("Home hero", "hero.kicker", "Small line above title"),
  f("Home hero", "hero.title", "Main title", "text", { full: true }),
  f("Home hero", "hero.bangla", "Bangla tagline", "text", { full: true }),
  f("Home hero", "hero.lead", "Intro paragraph", "textarea", { full: true }),
  f("Home hero", "hero.chips", "Department chips", "list", { hint: "One per line." }),
  f("Home hero", "hero.ctaPrimary", "Primary button label"),
  f("Home hero", "hero.ctaSecondary", "Secondary button label"),
  f("Home hero", "hero.countdownLabel", "Countdown title"),
  f("Home hero", "hero.bgImage", "Hero background photo", "image", { hint: "Upload a photo (the college building works best) or paste a link. Leave empty for the plain navy hero.", full: true }),
  f("Home hero", "hero.bgOpacity", "Background photo strength (0–100)", "number", { hint: "0 hides the photo, 100 shows it fully. 25–45 keeps the text easy to read." }),
  f("Event & payment", "event.date", "Event date", "date"),
  f("Event & payment", "event.time", "Event time (display)", "text", { hint: "e.g. 9:00 AM – 4:00 PM" }),
  f("Event & payment", "event.countdownTime", "Countdown start (24h, Bangladesh time)", "text", { hint: "e.g. 09:00" }),
  f("Event & payment", "event.venue", "Venue", "text", { full: true }),
  f("Event & payment", "event.fee", "Registration fee (৳)", "number"),
  f("Event & payment", "event.deadline", "Registration deadline", "date", { hint: "Registration closes automatically after this date." }),
  f("Event & payment", "event.bkash", "bKash number", "tel"),
  f("Event & payment", "event.nagad", "Nagad number", "tel"),
  f("Event & payment", "event.help", "Help / contact note", "textarea", { full: true }),
  f("Registration form", "form.registrationOpen", "Registration open", "toggle"),
  f("Registration form", "form.closedMessage", "Message when closed", "text", { full: true }),
  f("Registration form", "form.departments", "Departments", "list", { hint: "One per line. Used in forms, filters and stats." }),
  f("Registration form", "form.shirtSizes", "T-shirt sizes", "list"),
  f("Registration form", "form.foods", "Food preferences", "list"),
  f("Registration form", "form.payMethods", "Payment methods", "list", { hint: "'Cash' needs no Transaction ID; others do." }),
  f("Registration form", "form.performanceTypes", "Performance types", "list"),
  f("Navigation", "nav.links", "Menu links", "list", { hint: "One per line as  Label|/path  (e.g. Program|/program).", full: true }),
  ...Object.keys(DEFAULT_SETTINGS.pages).flatMap((k) => {
    const g = `Page: ${k}`;
    return [
      f(g, `pages.${k}.label`, "Small label"),
      f(g, `pages.${k}.title`, "Heading"),
      f(g, `pages.${k}.desc`, "Description", "textarea", { full: true }),
      ...(k === "event" || k === "register" ? [] : [f(g, `pages.${k}.empty`, "Empty-state message", "text", { full: true })]),
    ];
  }),
  f("Footer", "footer.about", "Footer line"),
  f("Footer", "footer.copyright", "Copyright line", "text", { full: true }),
  f("Theme & colours", "theme.defaultMode", "Default theme for new visitors", "select", { options: ["system", "light", "dark"] }),
  f("Theme & colours", "theme.showToggle", "Show light/dark switch", "toggle"),
  f("Theme & colours", "theme.navy", "Header / hero / footer colour", "color"),
  f("Theme & colours", "theme.accent", "Accent colour (light theme)", "color"),
  f("Theme & colours", "theme.accentDark", "Accent colour (dark theme)", "color"),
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
