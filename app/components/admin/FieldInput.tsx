"use client";
import type { FieldType } from "@/lib/siteConfig";

type Props = {
  id: string;
  type?: FieldType;
  value: unknown;
  onChange: (v: unknown) => void;
  options?: string[];
  placeholder?: string;
  required?: boolean;
  label?: string;
};

/** One input renderer shared by every admin form (lists + site settings). */
export default function FieldInput({ id, type = "text", value, onChange, options, placeholder, required, label }: Props) {
  if (type === "toggle")
    return (
      <label className="toggle">
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        <span>{value ? "On" : "Off"}</span>
      </label>
    );
  if (type === "list")
    return <textarea id={id} rows={Math.min(8, Math.max(3, (value as string[] | undefined)?.length ?? 3))} value={((value as string[]) ?? []).join("\n")} onChange={(e) => onChange(e.target.value.split("\n"))} />;
  if (type === "textarea") return <textarea id={id} value={String(value ?? "")} placeholder={placeholder} required={required} onChange={(e) => onChange(e.target.value)} />;
  if (type === "select")
    return (
      <select id={id} value={String(value ?? "")} required={required} onChange={(e) => onChange(e.target.value)}>
        <option value="">— select —</option>
        {(options ?? []).map((o) => <option key={o}>{o}</option>)}
      </select>
    );
  if (type === "color")
    return (
      <div className="color-row">
        <input id={id} type="color" value={String(value || "#000000")} onChange={(e) => onChange(e.target.value)} aria-label={label} />
        <input type="text" value={String(value ?? "")} maxLength={7} onChange={(e) => onChange(e.target.value)} aria-label={`${label} hex`} />
      </div>
    );
  const htmlType = type === "date" || type === "number" || type === "tel" || type === "url" ? type : "text";
  return <input id={id} type={htmlType} value={String(value ?? "")} placeholder={placeholder} required={required} onChange={(e) => onChange(e.target.value)} />;
}
