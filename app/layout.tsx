import type { Metadata } from "next";
import { Cormorant_Garamond, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/settings";

// Display serif copied from Fragré de Riva (Cormorant Garamond) — the
// premium look of the shop. Body stays Hind Siliguri (Bangla + Latin).
const head = Cormorant_Garamond({ subsets: ["latin"], weight: ["500", "600", "700"], display: "swap", variable: "--font-head" });
const body = Hind_Siliguri({ subsets: ["bengali", "latin"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-body" });

export async function generateMetadata(): Promise<Metadata> {
  const s = await getSettings();
  return {
    title: { default: `${s.brand.name} — ${s.hero.title}`, template: `%s | ${s.brand.name}` },
    description: s.hero.lead,
    icons: { icon: s.brand.logoUrl },
  };
}

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const { theme: t } = await getSettings();
  // Admin-chosen colours. Dark rule comes second so it wins in dark mode.
  const css = `html:root{--navy:${t.navy};--blue:${t.accent}}html[data-theme="dark"]{--blue:${t.accentDark}}`;
  // Runs before first paint → no white/dark flash.
  const init = `(function(){try{var m=localStorage.getItem('fgc-theme')||${JSON.stringify(t.defaultMode)};var d=m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.dataset.theme=d?'dark':'light'}catch(e){}})();`;
  return (
    <html lang="en" className={`${head.variable} ${body.variable}`} suppressHydrationWarning>
      <head>
        <style dangerouslySetInnerHTML={{ __html: css }} />
        <script dangerouslySetInnerHTML={{ __html: init }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
