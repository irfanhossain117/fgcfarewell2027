import type { Metadata } from "next";
import SectionHead from "@/app/components/SectionHead";
import Empty from "@/app/components/Empty";
import { getSettings } from "@/lib/settings";
import { getAlbums } from "@/lib/data";
import { driveEmbedUrl, driveFolderId, driveFolderUrl } from "@/lib/drive";

export const revalidate = 60;
export const metadata: Metadata = { title: "Albums" };

export default async function AlbumsPage() {
  const [s, albums] = await Promise.all([getSettings(), getAlbums()]);
  const shown = albums.map((a) => ({ ...a, id: a.id, folderId: driveFolderId(a.folder) })).filter((a) => a.folderId);
  return (
    <section>
      <div className="wrap">
        <SectionHead p={s.pages.albums} />
        {shown.length ? (
          <div className="album-list">
            {shown.map((a) => (
              <article className="card album" key={a.id}>
                <div className="album-head">
                  <div>
                    <h3>{a.title}</h3>
                    {a.desc && <p>{a.desc}</p>}
                  </div>
                  <a className="btn btn-primary btn-sm" href={driveFolderUrl(a.folderId!)} target="_blank" rel="noopener noreferrer">Open in Google Drive</a>
                </div>
                <iframe
                  className="album-frame"
                  src={driveEmbedUrl(a.folderId!)}
                  title={`${a.title} — Google Drive album`}
                  loading="lazy"
                  sandbox="allow-scripts allow-same-origin allow-popups allow-popups-to-escape-sandbox"
                  referrerPolicy="no-referrer"
                />
              </article>
            ))}
          </div>
        ) : <Empty title="Albums coming soon" text={s.pages.albums.empty} />}
      </div>
    </section>
  );
}
