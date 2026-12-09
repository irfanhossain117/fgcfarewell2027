import { notFound } from "next/navigation";
import AdminCollection from "@/app/components/admin/AdminCollection";
import { COLLECTIONS, isCollectionKey, type CollectionConfig } from "@/lib/collections";
import { getSettings } from "@/lib/settings";
import { getPath } from "@/lib/siteConfig";

export const dynamic = "force-dynamic";

export default async function CollectionPage({ params }: { params: Promise<{ collection: string }> }) {
  const { collection } = await params;
  if (!isCollectionKey(collection)) notFound();
  const cfg: CollectionConfig = COLLECTIONS[collection];
  const s = await getSettings();
  // Resolve <select> options from the live site settings so admin edits stay in sync.
  const fields = cfg.fields.map((f) => {
    const opts = f.optionsFrom ? getPath(s, f.optionsFrom) : f.options;
    return { ...f, options: Array.isArray(opts) ? (opts as string[]) : f.options };
  });
  return (
    <AdminCollection
      collection={collection}
      title={cfg.label}
      singular={cfg.singular}
      fields={fields}
      primary={cfg.primary}
      secondary={cfg.secondary}
      statuses={cfg.statuses}
      orderable={cfg.orderable}
      exportable={collection === "registrations"}
      bulkMedia={collection === "photos"}
    />
  );
}
