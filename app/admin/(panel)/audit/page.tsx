import { db } from "@/lib/firebase";

export const dynamic = "force-dynamic";

type AuditRecord = {
  actor?: string;
  action?: string;
  entity?: string;
  recordId?: string;
  summary?: string;
  createdAt?: string;
  ipFingerprint?: string;
  details?: Record<string, string | number | boolean | null>;
};

function formatDate(value?: string) {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString("en-GB", { timeZone: "Asia/Dhaka", dateStyle: "medium", timeStyle: "short" });
}

export default async function AuditPage() {
  let items: AuditRecord[] = [];
  let error = false;
  try {
    const snapshot = await db().collection("audit_logs").orderBy("createdAt", "desc").limit(100).get();
    items = snapshot.docs.map((doc) => doc.data() as AuditRecord);
  } catch {
    error = true;
  }

  return (
    <>
      <div className="admin-head"><div><h1>Activity & audit log</h1><span className="count">Latest 100 recorded actions</span></div></div>
      <div className="admin-security-note"><b>Why this matters:</b> registration changes, ticket issuance, performance submissions and check-ins are recorded with timestamps. IP addresses are stored only as one-way fingerprints. This log is not editable from the admin panel.</div>
      {error && <div className="form-msg err" style={{ display: "block" }}>The audit log could not be loaded. Check the Firebase connection.</div>}
      {!error && items.length === 0 && <div className="card empty"><b>No activity recorded yet</b>New admin and registration actions will appear here.</div>}
      <div className="list-editor">
        {items.map((item, index) => (
          <article className="list-item audit-item" key={`${item.createdAt ?? "event"}-${item.recordId ?? index}-${index}`}>
            <div className="main">
              <div className="audit-title"><b>{(item.action ?? "activity").replace(/[._-]+/g, " ")}</b><span className="audit-actor">{item.actor ?? "system"}</span></div>
              <span className="sub">{item.summary ?? item.entity ?? "System activity"}{item.recordId ? ` · Record ${item.recordId}` : ""}</span>
              {item.details && <span className="sub">{Object.entries(item.details).map(([key, value]) => `${key}: ${String(value)}`).join(" · ")}</span>}
              <span className="audit-time">{formatDate(item.createdAt)}{item.ipFingerprint ? ` · IP fingerprint ${item.ipFingerprint}` : ""}</span>
            </div>
          </article>
        ))}
      </div>
    </>
  );
}
