"use client";
import { useEffect, useState } from "react";
import { Monitor, Moon, Sun } from "lucide-react";

type Mode = "light" | "dark" | "system";
const KEY = "fgc-theme";

function apply(m: Mode) {
  const dark = m === "dark" || (m === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.dataset.theme = dark ? "dark" : "light";
}

export default function ThemeToggle({ defaultMode = "system" }: { defaultMode?: Mode }) {
  const [mode, setMode] = useState<Mode | null>(null);

  useEffect(() => {
    let saved: string | null = null;
    try { saved = localStorage.getItem(KEY); } catch {}
    setMode(saved === "light" || saved === "dark" || saved === "system" ? saved : defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    if (mode !== "system") return;
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const h = () => apply("system");
    mq.addEventListener("change", h);
    return () => mq.removeEventListener("change", h);
  }, [mode]);

  function pick(m: Mode) {
    setMode(m);
    try { localStorage.setItem(KEY, m); } catch {}
    apply(m);
  }

  const items: { m: Mode; label: string; Icon: typeof Sun }[] = [
    { m: "light", label: "White theme", Icon: Sun },
    { m: "dark", label: "Dark theme", Icon: Moon },
    { m: "system", label: "Match device", Icon: Monitor },
  ];
  return (
    <div className="theme-switch" role="group" aria-label="Theme">
      {items.map(({ m, label, Icon }) => (
        <button key={m} type="button" title={label} aria-label={label} aria-pressed={mode === m} onClick={() => pick(m)}>
          <Icon size={17} />
        </button>
      ))}
    </div>
  );
}
