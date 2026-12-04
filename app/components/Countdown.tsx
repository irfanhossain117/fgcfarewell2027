"use client";
import { useEffect, useState } from "react";

function calc(target: number) {
  const diff = target - Date.now();
  if (diff <= 0) return null;
  return { d: Math.floor(diff / 864e5), h: Math.floor(diff / 36e5) % 24, m: Math.floor(diff / 6e4) % 60, s: Math.floor(diff / 1e3) % 60 };
}

export default function Countdown({ target, label, note, doneNote }: { target: string | null; label: string; note: string; doneNote: string }) {
  const t = target ? new Date(target).getTime() : NaN;
  const [left, setLeft] = useState<ReturnType<typeof calc> | undefined>(undefined);

  useEffect(() => {
    if (isNaN(t)) return;
    const tick = () => setLeft(calc(t));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [t]);

  const v = isNaN(t) || left === undefined ? null : left ?? { d: 0, h: 0, m: 0, s: 0 };
  const cells: [string, number | undefined][] = [["Days", v?.d], ["Hours", v?.h], ["Minutes", v?.m], ["Seconds", v?.s]];
  return (
    <div className="countdown">
      <div className="cd-label">{label}</div>
      <div className="cd-grid">
        {cells.map(([name, n]) => (
          <div className="cd-cell" key={name}><b>{n ?? "--"}</b><span>{name}</span></div>
        ))}
      </div>
      <div className="cd-note">{!isNaN(t) && left === null ? doneNote : note}</div>
    </div>
  );
}
