import type { Metadata } from "next";
import SectionHead from "@/app/components/SectionHead";
import Empty from "@/app/components/Empty";
import GalleryGrid from "@/app/components/GalleryGrid";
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
          <GalleryGrid items={photos.map((p) => ({ id: p.id, url: p.url, caption: p.caption }))} />
        ) : <Empty title="Gallery coming soon" text={s.pages.gallery.empty} />}
      </div>
    </section>
  );
}
