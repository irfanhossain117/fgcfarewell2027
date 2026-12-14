"use client";
import type { FieldType } from "@/lib/siteConfig";
import { embedUrl, kindOf, posterOf } from "@/lib/media";
import MediaUpload from "./MediaUpload";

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

/** Small preview under an upload field so the admin can see what is currently set. */
export function Preview({ url }: { url: string }) {
  if (!url) return null;
  const kind = kindOf(url);
  const poster = posterOf(url);
  return (
    <div className="media-preview">
      {kind === "image" || poster ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={poster ?? url} alt="Current file" />
      ) : embedUrl(url) ? (
        <span>Video link</span>
      ) : (
        <video src={url} muted playsInline preload="metadata" />
      )}
    </div>
  );
}

/** One input renderer shared by every admin form (lists + site settings). */
export default function FieldInput({ id, type = "text", value, onChange, options, placeholder, required, label }: Props) {
  if (type === "toggle")
    return (
      <label className="toggle">
        <input type="checkbox" checked={!!value} onChange={(e) => onChange(e.target.checked)} />
        <span>{value ? "On" : "Off"}</span>
      </label>
    );
  if (type === "media" || type === "image")
    return (
      <div className="media-field">
        <input id={id} type="text" value={String(value ?? "")} placeholder={type === "image" ? "https://… or /photo.jpg" : "https://… (photo, video file or YouTube link)"} onChange={(e) => onChange(e.target.value)} />
        <Preview url={String(value ?? "")} />
        <MediaUpload compact accept={type === "image" ? "image" : "media"} keepPng={type === "image"} onUploaded={(items) => items[0] && onChange(items[0].url)} />
      </div>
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
  return (
    <input
      id={id}
      type={htmlType}
      inputMode={type === "tel" ? "tel" : undefined}
      autoComplete={type === "tel" ? "tel" : undefined}
      maxLength={type === "tel" ? 18 : undefined}
      value={String(value ?? "")}
      placeholder={placeholder ?? (type === "tel" ? "01XXXXXXXXX or +8801XXXXXXXXX" : undefined)}
      required={required}
      onChange={(e) => onChange(e.target.value)}
    />
  );
}
