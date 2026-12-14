import type { Metadata, Viewport } from "next";
import { Figtree, Fraunces, Hind_Siliguri } from "next/font/google";
import "./globals.css";
import { getSettings } from "@/lib/settings";

// Fraunces: a soft, slightly old-fashioned serif that suits a 1922 college.
// Figtree: clear body text. Hind Siliguri supplies the Bengali glyphs.
const head = Fraunces({ subsets: ["latin"], display: "swap", variable: "--font-head" });
const body = Figtree({ subsets: ["latin"], display: "swap", variable: "--font-body" });
const bangla = Hind_Siliguri({ subsets: ["bengali"], weight: ["400", "500", "600", "700"], display: "swap", variable: "--font-bangla" });

export const viewport: Viewport = { themeColor: "#0A2E45", width: "device-width", initialScale: 1 };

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
  // Runs before first paint → no flash. Public pages are always light; only /admin honours dark mode.
  const init = `(function(){try{var isAdmin=window.location.pathname.startsWith('/admin');var m=isAdmin?(localStorage.getItem('fgc-theme')||${JSON.stringify(t.defaultMode)}):'light';var d=isAdmin&&(m==='dark'||(m==='system'&&window.matchMedia('(prefers-color-scheme: dark)').matches));document.documentElement.dataset.theme=d?'dark':'light'}catch(e){document.documentElement.dataset.theme='light'}})();`;
  return (
    <html lang="en" className={`${head.variable} ${body.variable} ${bangla.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: init }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
