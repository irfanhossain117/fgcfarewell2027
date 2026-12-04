import type { Metadata } from "next";
import SectionHead from "@/app/components/SectionHead";
import Empty from "@/app/components/Empty";
import { getSettings } from "@/lib/settings";
import { getPhotos } from "@/lib/data";

export const revalidate = 60;
export const metadata: Metadata = { title: "Gallery" };

export default async function GalleryPage() {
  const [s, photos] = await Promise.all([getSettings(), getPhotos()]);
  return (
    <section>
      <div className="wrap">
        <SectionHead p={s.pages.gallery} />
        {photos.length ? (
          <div className="gal">
            {photos.map((p) => (
              <figure key={p.id}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.url} alt={p.caption || "Farewell gallery photo"} loading="lazy" />
                {p.caption && <figcaption>{p.caption}</figcaption>}
              </figure>
            ))}
          </div>
        ) : <Empty title="Gallery coming soon" text={s.pages.gallery.empty} />}
      </div>
    </section>
  );
}
