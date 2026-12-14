"use client";
import Link from "next/link";
import { useEffect, useState } from "react";

type Left = { d: number; h: number; m: number; s: number } | null;
const calc = (target: number): Left => {
  const diff = target - Date.now();
  if (diff <= 0) return null;
  return { d: Math.floor(diff / 864e5), h: Math.floor(diff / 36e5) % 24, m: Math.floor(diff / 6e4) % 60, s: Math.floor(diff / 1e3) % 60 };
};
const two = (n: number) => String(n).padStart(2, "0");

/** Slim countdown strip at the very top of every page. Hidden when there is no date or the day has passed. */
export default function CountdownBar({ target, registerOpen }: { target: string | null; registerOpen: boolean }) {
  const t = target ? new Date(target).getTime() : NaN;
  const [left, setLeft] = useState<Left | undefined>(undefined);

  useEffect(() => {
    if (isNaN(t)) return;
    const tick = () => setLeft(calc(t));
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [t]);

  if (isNaN(t) || left === null) return null;
  const cells: [string, number | undefined][] = [["d", left?.d], ["h", left?.h], ["m", left?.m], ["s", left?.s]];
  return (
    <div className="cd-bar" role="timer" aria-label="Time left until Farewell Day">
      <div className="cd-bar-in">
        <span className="cd-bar-label">Farewell in</span>
        <span className="cd-bar-time">
          {cells.map(([u, n]) => (
            <span className="cd-bar-cell" key={u}><b>{n === undefined ? "--" : u === "d" ? n : two(n)}</b>{u}</span>
          ))}
        </span>
        {registerOpen && <Link href="/register" className="cd-bar-link">Register</Link>}
      </div>
    </div>
  );
}
