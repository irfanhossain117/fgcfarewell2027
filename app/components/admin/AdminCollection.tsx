"use client";
import { useCallback, useEffect, useMemo, useState } from "react";
import { ArrowDown, ArrowUp, Download, Pencil, Plus, Trash2 } from "lucide-react";
import FieldInput, { Preview } from "./FieldInput";
import MediaUpload, { type UploadedItem } from "./MediaUpload";
import StatusPill from "../StatusPill";
import type { FieldDef } from "@/lib/collections";

type Item = Record<string, string> & { id: string };
type Props = {
  collection: string;
  title: string;
  singular: string;
  fields: FieldDef[];
  primary: string;
  secondary: string[];
  statuses?: string[];
  orderable?: boolean;
  exportable?: boolean;
  /** Show a drag-and-drop uploader that creates one item per uploaded photo / video (gallery). */
  bulkMedia?: boolean;
};

export default function AdminCollection({ collection, title, singular, fields, primary, secondary, statuses, orderable, exportable, bulkMedia }: Props) {
  const [items, setItems] = useState<Item[]>([]);
  const [loading, setLoading] = useState(true);
  const [q, setQ] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [editing, setEditing] = useState<string | null>(null); // item id or "new"
  const [draft, setDraft] = useState<Record<string, string>>({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    try {
      const res = await fetch(`/api/admin/${collection}`, { cache: "no-store" });
      if (res.status === 401) {
        window.location.href = "/admin/login";
        return;
      }
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) throw new Error(json.message ?? "Could not load this section.");
      setItems(Array.isArray(json.items) ? json.items : []);
    } catch {
      setError("Couldn't load the latest records. Check your connection and try again.");
    } finally {
      setLoading(false);
    }
  }, [collection]);

  useEffect(() => { load(); }, [load]);

  async function call(url: string, method: string, body?: unknown) {
    setBusy(true);
    setError("");
    try {
      const res = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: body ? JSON.stringify(body) : undefined });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || json.ok === false) { setError(json.message ?? "Something went wrong."); return false; }
      await load();
      return true;
    } catch {
      setError("Network error. Your changes may not have been saved; refresh the list before trying again.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  function startEdit(it: Item | null) {
    setError("");
    setEditing(it ? it.id : "new");
    setDraft(it ? Object.fromEntries(fields.map((f) => [f.key, it[f.key] ?? ""])) : Object.fromEntries(fields.map((f) => [f.key, f.key === "status" ? "Pending" : ""])));
  }

  async function save() {
    const ok = editing === "new" ? await call(`/api/admin/${collection}`, "POST", draft) : await call(`/api/admin/${collection}/${editing}`, "PATCH", draft);
    if (ok) setEditing(null);
  }

  // Every uploaded file becomes its own gallery item (caption can be added afterwards with Edit).
  async function addUploaded(files: UploadedItem[]) {
    setError("");
    for (const f of files) {
      const ok = await call(`/api/admin/${collection}`, "POST", { url: f.url, caption: "" });
      if (!ok) break;
    }
  }

  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return items.filter((it) => (!statusFilter || it.status === statusFilter) && (!needle || Object.values(it).join(" ").toLowerCase().includes(needle)));
  }, [items, q, statusFilter]);

  const editor = (
    <div className="edit-panel">
      <h3 style={{ margin: "0 0 14px", fontSize: 17 }}>{editing === "new" ? `Add ${singular}` : `Edit ${singular}`}</h3>
      <div className="fgrid">
        {fields.map((f) => (
          <div key={f.key} className={"field" + (f.full ? " full" : "")}>
            <label htmlFor={`f-${f.key}`}>{f.label}{f.required && <span className="req"> *</span>}</label>
            <FieldInput id={`f-${f.key}`} type={f.type} options={f.options} required={f.required} value={draft[f.key]} onChange={(v) => setDraft((d) => ({ ...d, [f.key]: String(v) }))} />
          </div>
        ))}
      </div>
      {error && <div className="form-msg err" style={{ marginTop: 14 }}>{error}</div>}
      <div style={{ display: "flex", gap: 10, marginTop: 16 }}>
        <button className="btn btn-primary btn-sm" disabled={busy} onClick={save}>{busy ? "Saving…" : "Save"}</button>
        <button className="btn btn-ghost btn-sm" onClick={() => setEditing(null)}>Cancel</button>
      </div>
    </div>
  );

  return (
    <>
      <div className="admin-head">
        <div><h1>{title}</h1><span className="count">{items.length} total</span></div>
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          {exportable && <a className="btn btn-ghost btn-sm" href="/api/admin/export"><Download size={15} /> CSV</a>}
          <button className="btn btn-primary btn-sm" onClick={() => startEdit(null)}><Plus size={15} /> Add {singular}</button>
        </div>
      </div>

      {bulkMedia && <MediaUpload multiple accept="media" onUploaded={addUploaded} />}
      {collection === "registrations" && <div className="admin-security-note"><b>Farewell day check-in:</b> search by ticket number, then compare the student's name and roll with their original college ID before checking them in. Each confirmed ticket can be used once.</div>}

      <div className="toolbar">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…" aria-label="Search" />
        {statuses && (
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} aria-label="Filter status">
            <option value="">All status</option>
            {statuses.map((s) => <option key={s}>{s}</option>)}
          </select>
        )}
      </div>

      {editing === "new" && editor}
      {error && editing === null && <div className="form-msg err" style={{ marginBottom: 12 }}>{error}</div>}

      <div className="list-editor">
        {loading && <div className="card empty">Loading…</div>}
        {!loading && shown.length === 0 && <div className="card empty"><b>Nothing here yet</b>Use “Add {singular}” to create the first one.</div>}
        {shown.map((it, idx) =>
          editing === it.id ? (
            <div key={it.id}>{editor}</div>
          ) : (
            <div className="list-item" key={it.id}>
              {bulkMedia && it.url && <Preview url={it.url} />}
              <div className="main">
                <b>{it[primary] || "(untitled)"}</b>
                <span className="sub">{secondary.map((k) => it[k]).filter(Boolean).join(" · ")}</span>
                {collection === "registrations" && it.rosterName && it.rosterMatch === "name-mismatch" && <span className="sub">College list name: {it.rosterName}</span>}
                <div style={{ marginTop: 6, display: "flex", gap: 6, flexWrap: "wrap" }}>
                  {it.status && <StatusPill status={it.status} />}
                  {collection === "registrations" && it.rosterMatch === "verified" && <span className="pill verified">On college list</span>}
                  {collection === "registrations" && it.rosterMatch === "name-mismatch" && <span className="pill mismatch">Name differs from list</span>}
                  {collection === "registrations" && it.rosterMatch === "not-listed" && <span className="pill mismatch">Not on college list</span>}
                </div>
              </div>
              <span className="row-actions">
                {collection === "registrations" && it.idCardId && <a className="mini-btn" href={`/api/admin/id-card/${it.id}`} target="_blank" rel="noopener">View ID card</a>}
                {statuses?.filter((s) => s !== it.status).map((s) => (
                  <button key={s} className={"mini-btn " + (s === "Confirmed" || s === "Approved" ? "ok" : s === "Rejected" ? "bad" : "")} disabled={busy} title={collection === "registrations" && s === "Confirmed" ? "Verify payment and student identity before confirming" : undefined} onClick={() => {
                    const warn = it.rosterMatch === "name-mismatch" || it.rosterMatch === "not-listed" ? " WARNING: this registration does not match the college list." : "";
                    const verified = collection !== "registrations" || s !== "Confirmed"
                      || window.confirm(`Before confirming ${it[primary]}, check the payment (sender ${it.sender || "—"}, ID ${it.trx || "—"}) in the bKash / Nagad statement.${warn} Continue?`);
                    if (verified) void call(`/api/admin/${collection}/${it.id}`, "PATCH", { status: s });
                  }}>{s}</button>
                ))}
                {collection === "registrations" && !it.ticketCode && it.status !== "Rejected" && (
                  <button className="mini-btn" disabled={busy} onClick={() => call(`/api/admin/${collection}/${it.id}`, "PATCH", { action: "issue-ticket" })}>Issue ticket</button>
                )}
                {collection === "registrations" && it.ticketCode && it.checkedInAt && <span className="mini-btn ok" aria-label="Ticket already checked in">Checked in</span>}
                {collection === "registrations" && it.ticketCode && !it.checkedInAt && (
                  <button className="mini-btn ok" disabled={busy || it.status !== "Confirmed"} title={it.status !== "Confirmed" ? "Confirm payment before check-in" : "Mark this ticket as used"} onClick={() => window.confirm(`Verify the student's original college ID for ${it[primary]} (roll ${it.roll}) before check-in? This ticket can only be used once.`) && call(`/api/admin/${collection}/${it.id}`, "PATCH", { action: "check-in" })}>Check in</button>
                )}
                {orderable && !q && (
                  <>
                    <button className="mini-btn" aria-label="Move up" disabled={busy || idx === 0} onClick={() => call(`/api/admin/${collection}/${it.id}`, "PATCH", { move: "up" })}><ArrowUp size={14} /></button>
                    <button className="mini-btn" aria-label="Move down" disabled={busy || idx === shown.length - 1} onClick={() => call(`/api/admin/${collection}/${it.id}`, "PATCH", { move: "down" })}><ArrowDown size={14} /></button>
                  </>
                )}
                <button className="mini-btn" onClick={() => startEdit(it)}><Pencil size={14} /> Edit</button>
                <button className="mini-btn bad" disabled={busy} onClick={() => confirm(`Delete this ${singular}? This cannot be undone.`) && call(`/api/admin/${collection}/${it.id}`, "DELETE")}><Trash2 size={14} /></button>
              </span>
            </div>
          ),
        )}
      </div>
    </>
  );
}
