"use client";
import { useMemo, useState } from "react";
import StatusPill from "./StatusPill";
import Empty from "./Empty";
import type { Attendee } from "@/lib/data";

export default function AttendeeTable({ rows, departments, emptyText }: { rows: Attendee[]; departments: string[]; emptyText: string }) {
  const [q, setQ] = useState("");
  const [dept, setDept] = useState("");
  const [status, setStatus] = useState("");

  const filtered = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return rows.filter((r) => (!dept || r.dept === dept) && (!status || r.status === status) && (!needle || `${r.name} ${r.roll}`.toLowerCase().includes(needle)));
  }, [rows, q, dept, status]);

  return (
    <>
      <div className="toolbar">
        <input type="search" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search by name or roll…" aria-label="Search attendees" />
        <select value={dept} onChange={(e) => setDept(e.target.value)} aria-label="Filter by department">
          <option value="">All Departments</option>
          {departments.map((d) => <option key={d}>{d}</option>)}
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All Status</option><option>Confirmed</option><option>Pending</option>
        </select>
      </div>
      <div className="table-wrap">
        {filtered.length === 0 ? (
          <Empty card={false} title="No registrations found" text={rows.length ? "Try a different search or filter." : emptyText} />
        ) : (
          <table>
            <thead><tr><th>Name</th><th>Roll</th><th>Department</th><th>Section</th><th>Status</th></tr></thead>
            <tbody>
              {filtered.map((r) => (
                <tr key={r.id}>
                  <td data-l="Name"><b>{r.name}</b></td>
                  <td data-l="Roll">{r.roll}</td>
                  <td data-l="Department">{r.dept}</td>
                  <td data-l="Section">{r.section || "—"}</td>
                  <td data-l="Status"><StatusPill status={r.status} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </>
  );
}
