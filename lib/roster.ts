import { createHash } from "node:crypto";
import { db, now } from "@/lib/firebase";

/**
 * Official college roster ("verified list").
 * The committee imports the college's own list of students (roll, name, department).
 * Once the list has at least one student, only rolls on the list can register, and the
 * entered name is compared with the official name so the committee sees a mismatch.
 * With an empty list the site works exactly as before.
 */
export const ROSTER_COLLECTION = "roster";

export const normalizeRoll = (roll: string) => roll.trim().replace(/\s+/g, "").toUpperCase();
export const ROLL_PATTERN = /^[A-Z0-9/-]{1,24}$/;

const rosterRef = (roll: string, dept: string) =>
  db().collection(ROSTER_COLLECTION).doc(createHash("sha256").update(`${roll}\n${dept.toLowerCase()}`).digest("hex").slice(0, 40));

let activeCache: { value: boolean; at: number } | null = null;
export const resetRosterCache = () => { activeCache = null; };

export async function rosterActive(): Promise<boolean> {
  if (activeCache && Date.now() - activeCache.at < 30_000) return activeCache.value;
  const snap = await db().collection(ROSTER_COLLECTION).limit(1).get();
  activeCache = { value: !snap.empty, at: Date.now() };
  return activeCache.value;
}

const HONORIFICS = new Set(["md", "mst", "mt", "mohd", "mr", "mrs", "ms"]);
const nameTokens = (value: string) =>
  value.normalize("NFKC").toLowerCase().replace(/[^\p{L}\p{N}\s]/gu, " ").split(/\s+/).filter((t) => t && !HONORIFICS.has(t));

/** Forgiving name comparison: spelling order and honorifics don't matter, but most of the name must agree. */
export function namesMatch(official: string, entered: string): boolean {
  const a = nameTokens(official);
  const b = nameTokens(entered);
  if (!a.length || !b.length) return false;
  const bSet = new Set(b);
  const common = new Set(a.filter((t) => bSet.has(t))).size;
  return common / Math.max(new Set(a).size, bSet.size) >= 0.6;
}

export type RosterMatch = "verified" | "name-mismatch" | "not-listed" | "not-checked";
export type RosterResult = { match: RosterMatch; officialName?: string };

export async function checkRoster(roll: string, dept: string, name: string): Promise<RosterResult> {
  if (!(await rosterActive())) return { match: "not-checked" };
  const snap = await rosterRef(roll, dept).get();
  if (!snap.exists) return { match: "not-listed" };
  const official = String(snap.data()?.name ?? "");
  return { match: namesMatch(official, name) ? "verified" : "name-mismatch", officialName: official };
}

export type RosterEntry = { roll: string; name: string; dept: string; section: string };

function matchDept(raw: string, departments: string[]): string | null {
  const v = raw.trim().toLowerCase();
  const exact = departments.find((d) => d.toLowerCase() === v);
  if (exact) return exact;
  const alias: Record<string, string> = {
    sci: "science", science: "science",
    arts: "arts", humanities: "arts", "arts / humanities": "arts",
    commerce: "commerce", business: "commerce", "business studies": "commerce", "commerce / business studies": "commerce",
  };
  const target = alias[v];
  return target ? departments.find((d) => d.toLowerCase() === target) ?? null : null;
}

/** Parse pasted rows: roll, name, department[, section] separated by commas or tabs (straight from Excel). */
export function parseRosterText(text: string, departments: string[]): { entries: RosterEntry[]; errors: string[] } {
  const entries = new Map<string, RosterEntry>();
  const errors: string[] = [];
  const lines = text.split(/\r?\n/);
  lines.forEach((line, index) => {
    if (!line.trim()) return;
    const cells = (line.includes("\t") ? line.split("\t") : line.split(",")).map((c) => c.trim().replace(/^"|"$/g, "").trim());
    if (index === 0 && /^roll/i.test(cells[0] ?? "")) return; // header row
    const [rollRaw = "", nameRaw = "", deptRaw = "", sectionRaw = ""] = cells;
    const roll = normalizeRoll(rollRaw);
    const dept = matchDept(deptRaw, departments);
    if (!ROLL_PATTERN.test(roll)) return void errors.push(`Line ${index + 1}: roll "${rollRaw}" is not valid.`);
    if (!nameRaw) return void errors.push(`Line ${index + 1}: name is missing.`);
    if (!dept) return void errors.push(`Line ${index + 1}: department "${deptRaw}" must be one of ${departments.join(", ")}.`);
    entries.set(`${roll}|${dept}`, { roll, name: nameRaw.slice(0, 120), dept, section: sectionRaw.slice(0, 20) });
  });
  return { entries: [...entries.values()], errors };
}

export async function importRoster(entries: RosterEntry[]): Promise<number> {
  const stamp = now();
  for (let i = 0; i < entries.length; i += 400) {
    const batch = db().batch();
    for (const e of entries.slice(i, i + 400)) batch.set(rosterRef(e.roll, e.dept), { ...e, updatedAt: stamp });
    await batch.commit();
  }
  resetRosterCache();
  return entries.length;
}

export async function clearRoster(): Promise<number> {
  let removed = 0;
  for (let round = 0; round < 50; round += 1) {
    const snap = await db().collection(ROSTER_COLLECTION).limit(400).get();
    if (snap.empty) break;
    const batch = db().batch();
    snap.docs.forEach((d) => batch.delete(d.ref));
    await batch.commit();
    removed += snap.size;
  }
  resetRosterCache();
  return removed;
}

export async function rosterStats(): Promise<{ total: number; byDept: Record<string, number> }> {
  const snap = await db().collection(ROSTER_COLLECTION).select("dept").get();
  const byDept: Record<string, number> = {};
  snap.docs.forEach((d) => { const k = String(d.data().dept ?? "?"); byDept[k] = (byDept[k] ?? 0) + 1; });
  return { total: snap.size, byDept };
}
