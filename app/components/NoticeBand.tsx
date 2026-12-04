import type { NoticeItem } from "@/lib/data";

export default function NoticeBand({ items }: { items: NoticeItem[] }) {
  if (!items.length) return null;
  return (
    <div className="notice-band">
      <div className="wrap">
        <span className="tag">NOTICE</span>
        <ul className="notice-list">
          {items.map((n) => (
            <li key={n.id}>{n.text}{n.date && <small> · {n.date}</small>}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
