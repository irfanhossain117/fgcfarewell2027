"use client";
import { useState } from "react";
import FieldInput from "./FieldInput";
import { SETTING_FIELDS, getPath, setPath, type Settings } from "@/lib/siteConfig";

export default function SettingsEditor({ initial }: { initial: Settings }) {
  const [data, setData] = useState<Settings>(initial);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  const groups = Array.from(new Set(SETTING_FIELDS.map((f) => f.group)));

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/settings", { method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
      const json = await res.json().catch(() => ({}));
      if (res.ok && json.ok) {
        setData(json.settings);
        setMsg({ ok: true, text: "Saved. The public site updates within a moment." });
      } else setMsg({ ok: false, text: json.message ?? "Could not save." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save}>
      {groups.map((g) => (
        <details key={g} className="form-card set-group" open={!g.startsWith("Page:")}>
          <summary style={{ cursor: "pointer", fontWeight: 800, fontSize: 17 }}>{g}</summary>
          {g === "Payment numbers" && (
            <p className="settings-group-note">
              These numbers appear on the public registration page. Update them here whenever the committee changes its bKash or Nagad account.
            </p>
          )}
          <div className="fgrid" style={{ marginTop: 14 }}>
            {SETTING_FIELDS.filter((f) => f.group === g).map((f) => (
              <div key={f.path} className={"field" + (f.full || f.type === "textarea" || f.type === "list" ? " full" : "")}>
                <label htmlFor={f.path}>{f.label}</label>
                <FieldInput id={f.path} type={f.type} label={f.label} options={f.options} placeholder={f.placeholder} value={getPath(data, f.path)} onChange={(v) => setData((d) => setPath(d, f.path, v))} />
                {f.hint && <span className="hint">{f.hint}</span>}
              </div>
            ))}
          </div>
        </details>
      ))}
      <div className="save-bar">
        <button className="btn btn-primary" disabled={busy} type="submit">{busy ? "Saving…" : "Save event settings"}</button>
        {msg && <span role="status" aria-live="polite" className={"form-msg " + (msg.ok ? "ok" : "err")} style={{ padding: "8px 14px" }}>{msg.text}</span>}
      </div>
    </form>
  );
}
