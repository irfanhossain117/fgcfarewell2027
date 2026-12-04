"use client";
import { useCallback, useEffect, useState } from "react";
import { ChevronLeft, ChevronRight, Play, X } from "lucide-react";
import { embedUrl, kindOf, posterOf } from "@/lib/media";

type Item = { id: string; url: string; caption?: string };

/** Photo + video grid with a full-screen viewer (click a tile, ← → to browse, Esc to close). */
export default function GalleryGrid({ items }: { items: Item[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const close = useCallback(() => setOpen(null), []);
  const step = useCallback((d: number) => setOpen((i) => (i === null ? i : (i + d + items.length) % items.length)), [items.length]);

  useEffect(() => {
    if (open === null) return;
    const key = (e: KeyboardEvent) => {
      if (e.key === "Escape") close();
      else if (e.key === "ArrowRight") step(1);
      else if (e.key === "ArrowLeft") step(-1);
    };
    document.addEventListener("keydown", key);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", key);
      document.body.style.overflow = "";
    };
  }, [open, close, step]);

  const cur = open === null ? null : items[open];
  const curKind = cur ? kindOf(cur.url) : null;
  const curEmbed = cur ? embedUrl(cur.url) : null;

  return (
    <>
      <div className="gal">
        {items.map((p, i) => {
          const kind = kindOf(p.url);
          const poster = posterOf(p.url);
          return (
            <figure key={p.id}>
              <button type="button" className="gal-tile" onClick={() => setOpen(i)} aria-label={`Open ${kind === "video" ? "video" : "photo"}${p.caption ? ": " + p.caption : ""}`}>
                {kind === "image" || poster ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img src={poster ?? p.url} alt={p.caption || "Farewell gallery photo"} loading="lazy" />
                ) : embedUrl(p.url) ? (
                  <span className="gal-novid" />
                ) : (
                  <video src={p.url + "#t=0.1"} muted playsInline preload="metadata" />
                )}
                {kind === "video" && <span className="gal-play" aria-hidden="true"><Play size={22} fill="currentColor" /></span>}
              </button>
              {p.caption && <figcaption>{p.caption}</figcaption>}
            </figure>
          );
        })}
      </div>

      {cur && (
        <div className="lightbox" role="dialog" aria-modal="true" aria-label="Gallery viewer" onClick={close}>
          <button type="button" className="lb-btn lb-close" onClick={close} aria-label="Close"><X size={22} /></button>
          {items.length > 1 && <button type="button" className="lb-btn lb-prev" onClick={(e) => { e.stopPropagation(); step(-1); }} aria-label="Previous"><ChevronLeft size={26} /></button>}
          <div className="lb-body" onClick={(e) => e.stopPropagation()}>
            {curKind === "image" ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={cur.url} alt={cur.caption || "Farewell gallery photo"} />
            ) : curEmbed ? (
              <iframe src={curEmbed} title={cur.caption || "Video"} allow="accelerometer; autoplay; encrypted-media; picture-in-picture" allowFullScreen />
            ) : (
              <video key={cur.url} src={cur.url} controls autoPlay playsInline />
            )}
            {cur.caption && <p>{cur.caption}</p>}
          </div>
          {items.length > 1 && <button type="button" className="lb-btn lb-next" onClick={(e) => { e.stopPropagation(); step(1); }} aria-label="Next"><ChevronRight size={26} /></button>}
        </div>
      )}
    </>
  );
}
