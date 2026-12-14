"use client";
import { useRef, type ReactNode } from "react";

export type Msg = { ok: boolean; text: ReactNode } | null;

export function FormMsg({ msg }: { msg: Msg }) {
  if (!msg) return null;
  return <div className={"form-msg " + (msg.ok ? "ok" : "err")} role="status" style={{ marginTop: 16 }}>{msg.text}</div>;
}

export function Field({ id, label, required, hint, full, children }: { id: string; label: string; required?: boolean; hint?: string; full?: boolean; children: ReactNode }) {
  return (
    <div className={"field" + (full ? " full" : "")}>
      <label htmlFor={id}>{label}{required && <span className="req"> *</span>}</label>
      {children}
      {hint && <span className="hint">{hint}</span>}
    </div>
  );
}

export function Select({ id, name, options, placeholder, required, onChange }: { id: string; name: string; options: string[]; placeholder: string; required?: boolean; onChange?: (value: string) => void }) {
  return (
    <select id={id} name={name} required={required} defaultValue="" onChange={onChange ? (e) => onChange(e.target.value) : undefined}>
      <option value="">{placeholder}</option>
      {options.map((o) => <option key={o}>{o}</option>)}
    </select>
  );
}

/** Hidden anti-bot field: humans never fill it. */
export function Honeypot() {
  return <input className="hp" type="text" name="website" tabIndex={-1} autoComplete="off" aria-hidden="true" />;
}

export async function postJson(url: string, data: Record<string, FormDataEntryValue>) {
  try {
    const res = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    const json = await res.json().catch(() => ({}));
    return { status: res.status, json } as { status: number; json: { ok?: boolean; message?: string; id?: string; ticketCode?: string; item?: Record<string, string> } };
  } catch {
    return { status: 0, json: { ok: false, message: "Network error. Check your connection and try again." } };
  }
}

/** Milliseconds since the form appeared; sent as `_t` so the server can reject instant bot posts. */
export function useFormTimer() {
  const start = useRef(Date.now());
  return () => String(Date.now() - start.current);
}
