"use client";
import { useCallback, useEffect, useState } from "react";

type Stats = { total: number; byDept: Record<string, number> };

export default function RosterManager() {
  const [stats, setStats] = useState<Stats | null>(null);
  const [text, setText] = useState("");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<{ ok: boolean; text: string; errors?: string[] } | null>(null);

  const load = useCallback(async () => {
    const res = await fetch("/api/admin/roster", { cache: "no-store" });
    if (res.status === 401) { window.location.href = "/admin/login"; return; }
    const json = await res.json().catch(() => ({}));
    if (json.ok) setStats({ total: json.total, byDept: json.byDept });
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function run(method: "POST" | "DELETE") {
    setBusy(true);
    setMsg(null);
    try {
      const res = await fetch("/api/admin/roster", { method, headers: { "Content-Type": "application/json" }, body: method === "POST" ? JSON.stringify({ text }) : undefined });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.ok) { setMsg({ ok: false, text: json.message ?? "Something went wrong.", errors: json.errors }); return; }
      if (method === "POST") {
        setText("");
        setMsg({ ok: true, text: `${json.imported} students saved${json.skipped ? `, ${json.skipped} rows skipped` : ""}.`, errors: json.errors });
      } else setMsg({ ok: true, text: `Removed ${json.removed} students. Anyone can register again.` });
      await load();
    } catch {
      setMsg({ ok: false, text: "Network error. Try again." });
    } finally {
      setBusy(false);
    }
  }

  const active = (stats?.total ?? 0) > 0;
  return (
    <div className="roster-box">
      <div className={"admin-security-note"}>
        <b>{active ? `List is active: ${stats?.total} students.` : "No list yet: anyone with a roll number can register."}</b>{" "}
        When a list is saved, only rolls on it can register. The name typed by the student is compared with the official name, and the committee sees a warning if it does not match.
        {active && stats && <> {Object.entries(stats.byDept).map(([d, n]) => `${d}: ${n}`).join(" · ")}</>}
      </div>
      <div className="card">
        <h3>Add students</h3>
        <p style={{ marginBottom: 12 }}>One student per line: <b>roll, full name, department, section (optional)</b>. You can paste straight from Excel. Department must be one of Science, Arts or Commerce. Importing again updates existing rolls.</p>
        <textarea value={text} onChange={(e) => setText(e.target.value)} placeholder={"120231, Md. Rahim Uddin, Science, A\n120232, Nusrat Jahan, Arts, B"} aria-label="Student list" />
        <div style={{ display: "flex", gap: 10, marginTop: 14, flexWrap: "wrap" }}>
          <button className="btn btn-primary btn-sm" disabled={busy || !text.trim()} onClick={() => run("POST")}>{busy ? "Saving…" : "Save list"}</button>
          {active && <button className="btn btn-ghost btn-sm" disabled={busy} onClick={() => window.confirm("Remove the whole college list? Registration will be open to any roll number again.") && run("DELETE")}>Remove whole list</button>}
        </div>
        {msg && (
          <div className={"form-msg " + (msg.ok ? "ok" : "err")} style={{ marginTop: 14 }} role="status">
            {msg.text}
            {msg.errors && msg.errors.length > 0 && <ul style={{ margin: "8px 0 0", paddingLeft: 18, fontWeight: 500 }}>{msg.errors.map((e) => <li key={e}>{e}</li>)}</ul>}
          </div>
        )}
      </div>
    </div>
  );
}
