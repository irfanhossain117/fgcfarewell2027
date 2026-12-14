import { isSafeUrl } from "@/lib/media";
import { driveFolderId, driveFolderUrl } from "@/lib/drive";

/** Describes every admin-editable list (registrations, schedule, guests…). Client + server safe. */
export type FieldDef = {
  key: string;
  label: string;
  type?: "text" | "textarea" | "select" | "tel" | "url" | "media";
  required?: boolean;
  full?: boolean;
  options?: string[];
  /** settings path that supplies <select> options, e.g. "form.departments" */
  optionsFrom?: string;
};
export type CollectionConfig = {
  label: string;
  singular: string;
  fields: FieldDef[];
  primary: string;
  secondary: string[];
  statuses?: string[];
  orderable?: boolean;
  allowAdd: boolean;
};

export const COLLECTIONS = {
  registrations: {
    label: "Registrations", singular: "registration", primary: "name", allowAdd: true,
    secondary: ["roll", "dept", "gender", "section", "ticketCode", "phone", "payMethod", "trx"],
    statuses: ["Confirmed", "Pending", "Rejected"],
    fields: [
      { key: "name", label: "Full name", required: true, full: true },
      { key: "roll", label: "Roll", required: true },
      { key: "phone", label: "Mobile", type: "tel", required: true },
      { key: "dept", label: "Department", type: "select", optionsFrom: "form.departments", required: true },
      { key: "gender", label: "Gender", type: "select", optionsFrom: "form.genders" },
      { key: "section", label: "Section" },
      { key: "shirt", label: "T-shirt", type: "select", optionsFrom: "form.shirtSizes" },
      { key: "food", label: "Food", type: "select", optionsFrom: "form.foods" },
      { key: "payMethod", label: "Payment method", type: "select", optionsFrom: "form.payMethods", required: true },
      { key: "sender", label: "Sender number", type: "tel" },
      { key: "trx", label: "Transaction ID" },
      { key: "status", label: "Status", type: "select", options: ["Pending", "Confirmed", "Rejected"] },
      { key: "note", label: "Admin note", type: "textarea", full: true },
    ],
  },
  performances: {
    label: "Performances", singular: "performance", primary: "title", allowAdd: true,
    secondary: ["type", "name", "roll", "dept", "ticketCode", "members"],
    statuses: ["Approved", "Pending", "Rejected"],
    fields: [
      { key: "title", label: "Title / description", required: true, full: true },
      { key: "name", label: "Performer", required: true },
      { key: "roll", label: "Roll", required: true },
      { key: "dept", label: "Department", type: "select", optionsFrom: "form.departments", required: true },
      { key: "type", label: "Type", type: "select", optionsFrom: "form.performanceTypes", required: true },
      { key: "members", label: "Group members", type: "textarea", full: true },
      { key: "status", label: "Status", type: "select", options: ["Pending", "Approved", "Rejected"] },
    ],
  },
  schedule: {
    label: "Program schedule", singular: "schedule item", primary: "title", allowAdd: true, orderable: true,
    secondary: ["time", "desc"],
    fields: [
      { key: "time", label: "Time", required: true },
      { key: "title", label: "Program title", required: true },
      { key: "desc", label: "Description", type: "textarea", full: true },
    ],
  },
  guests: {
    label: "Guests & teachers", singular: "guest", primary: "name", allowAdd: true, orderable: true,
    secondary: ["role", "note"],
    fields: [
      { key: "name", label: "Name", required: true },
      { key: "role", label: "Role", required: true },
      { key: "note", label: "Note", full: true },
    ],
  },
  notices: {
    label: "Notice board", singular: "notice", primary: "text", allowAdd: true,
    secondary: ["date"],
    fields: [
      { key: "text", label: "Notice text", type: "textarea", required: true, full: true },
      { key: "date", label: "Date label (optional)" },
    ],
  },
  albums: {
    label: "Photo albums (Google Drive)", singular: "album", primary: "title", allowAdd: true, orderable: true,
    secondary: ["folder"],
    fields: [
      { key: "title", label: "Album title", required: true, full: true },
      { key: "folder", label: "Google Drive folder link (share it as \"Anyone with the link can view\")", type: "url", required: true, full: true },
      { key: "desc", label: "Short description (optional)", full: true },
    ],
  },
  photos: {
    label: "Gallery photos & videos", singular: "gallery item", primary: "caption", allowAdd: true, orderable: true,
    secondary: ["url"],
    fields: [
      { key: "url", label: "Photo or video (upload, or paste a link / YouTube link)", type: "media", required: true, full: true },
      { key: "caption", label: "Caption", full: true },
    ],
  },
} satisfies Record<string, CollectionConfig>;

export type CollectionKey = keyof typeof COLLECTIONS;
export const isCollectionKey = (k: string): k is CollectionKey => k in COLLECTIONS;

/** Keep only known string fields from untrusted input. */
export function cleanInput(key: CollectionKey, body: unknown, requireAll: boolean): { data?: Record<string, string>; error?: string } {
  const cfg: CollectionConfig = COLLECTIONS[key];
  const src = (body && typeof body === "object" ? body : {}) as Record<string, unknown>;
  const data: Record<string, string> = {};
  for (const fd of cfg.fields) {
    const v = src[fd.key];
    if (typeof v !== "string") continue;
    const val = v.trim().slice(0, fd.type === "textarea" ? 2000 : fd.type === "media" ? 600 : 300);
    if (fd.key === "status" && cfg.statuses && val && !cfg.statuses.includes(val)) return { error: "Invalid status." };
    if (fd.type === "media" && val && !isSafeUrl(val)) return { error: "Enter a link that starts with https:// or upload a file." };
    if (key === "albums" && fd.key === "folder" && val) {
      const id = driveFolderId(val);
      if (!id) return { error: "Paste a Google Drive folder link (it looks like https://drive.google.com/drive/folders/…)." };
      data[fd.key] = driveFolderUrl(id); // store the clean link only
      continue;
    }
    data[fd.key] = val;
  }
  for (const fd of cfg.fields) {
    if (fd.required && (requireAll ? !data[fd.key] : data[fd.key] === "")) return { error: `${fd.label} is required.` };
  }
  return { data };
}
