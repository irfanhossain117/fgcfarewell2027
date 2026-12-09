"use client";
import { useCallback, useRef, useState } from "react";
import { CloudUpload, FolderOpen, ImagePlus } from "lucide-react";
import { filesFromDrop, isAcceptedFile, uploadFile } from "@/lib/uploadClient";
import type { MediaKind } from "@/lib/media";

export type UploadedItem = { url: string; kind: MediaKind; name: string };

type Row = { id: number; name: string; pct: number; state: "wait" | "up" | "done" | "err"; msg?: string };

type Props = {
  /** Called once per batch with every file that uploaded successfully. */
  onUploaded: (items: UploadedItem[]) => void | Promise<void>;
  multiple?: boolean;
  accept?: "image" | "media";
  /** Small single-file version used inside forms. */
  compact?: boolean;
  /** Keep PNG transparency (logos). */
  keepPng?: boolean;
};

let seq = 0;

export default function MediaUpload({ onUploaded, multiple = false, accept = "media", compact = false, keepPng = false }: Props) {
  const [rows, setRows] = useState<Row[]>([]);
  const [over, setOver] = useState(false);
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const folderInput = useRef<HTMLInputElement>(null);

  const patch = (id: number, p: Partial<Row>) => setRows((r) => r.map((x) => (x.id === id ? { ...x, ...p } : x)));

  const run = useCallback(
    async (picked: File[]) => {
      const files = picked.filter((f) => !f.name.startsWith("."));
      if (!files.length) return;
      const ok = files.filter((f) => isAcceptedFile(f, accept));
      const skipped = files.length - ok.length;
      const use = multiple ? ok : ok.slice(0, 1);

      const initial: Row[] = use.map((f) => ({ id: ++seq, name: f.name, pct: 0, state: "wait" }));
      const notes: Row[] = skipped
        ? [{ id: ++seq, name: `${skipped} file${skipped > 1 ? "s" : ""} skipped`, pct: 0, state: "err", msg: accept === "image" ? "Only photos are allowed here." : "Only photos (JPG, PNG, WebP, GIF) and videos (MP4, WebM, MOV) are allowed." }]
        : [];
      setRows([...notes, ...initial]);
      if (!use.length) return;

      setBusy(true);
      const done: UploadedItem[] = [];
      let next = 0;
      // Two files at a time keeps big folders moving without flooding the connection.
      const worker = async () => {
        while (next < use.length) {
          const i = next++;
          const f = use[i];
          const id = initial[i].id;
          patch(id, { state: "up" });
          try {
            const r = await uploadFile(f, (pct) => patch(id, { pct }), { keepPng });
            done.push({ url: r.url, kind: r.kind, name: f.name });
            patch(id, { state: "done", pct: 100 });
          } catch (e) {
            patch(id, { state: "err", msg: e instanceof Error ? e.message : "Upload failed." });
          }
        }
      };
      await Promise.all([worker(), worker()]);
      if (done.length) await onUploaded(done);
      setBusy(false);
    },
    [accept, keepPng, multiple, onUploaded],
  );

  async function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setOver(false);
    if (busy) return;
    run(await filesFromDrop(e.dataTransfer));
  }

  function picked(e: React.ChangeEvent<HTMLInputElement>) {
    const list = Array.from(e.target.files ?? []);
    e.target.value = ""; // allow choosing the same file again
    run(list);
  }

  const accepts = accept === "image" ? "image/jpeg,image/png,image/webp,image/gif,image/avif" : "image/jpeg,image/png,image/webp,image/gif,image/avif,video/mp4,video/webm,video/quicktime,.mov";
  const noun = accept === "image" ? (multiple ? "photos" : "a photo") : multiple ? "photos or videos" : "a photo or video";

  return (
    <div className={"dz-wrap" + (compact ? " compact" : "")}>
      <div
        className={"dz" + (over ? " over" : "") + (busy ? " busy" : "")}
        role="button"
        tabIndex={0}
        aria-label={`Upload ${noun}: drag and drop here or press Enter to choose`}
        onClick={() => !busy && fileInput.current?.click()}
        onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && !busy && (e.preventDefault(), fileInput.current?.click())}
        onDragOver={(e) => { e.preventDefault(); setOver(true); }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
      >
        <CloudUpload size={compact ? 20 : 30} strokeWidth={1.6} aria-hidden="true" />
        <div className="dz-text">
          <b>{busy ? "Uploading…" : compact ? `Drop ${noun} here or click to choose` : `Drag & drop ${noun} here`}</b>
          {!compact && !busy && <span>{multiple ? "or choose them from a folder on your device" : "or choose one from your device"}</span>}
        </div>
        {!compact && (
          <div className="dz-actions" onClick={(e) => e.stopPropagation()}>
            <button type="button" className="btn btn-primary btn-sm" disabled={busy} onClick={() => fileInput.current?.click()}><ImagePlus size={15} /> Choose {multiple ? "files" : "file"}</button>
            {multiple && <button type="button" className="btn btn-ghost btn-sm" disabled={busy} onClick={() => folderInput.current?.click()}><FolderOpen size={15} /> Choose folder</button>}
          </div>
        )}
      </div>
      <input ref={fileInput} type="file" hidden accept={accepts} multiple={multiple} onChange={picked} />
      {multiple && <input ref={folderInput} type="file" hidden multiple onChange={picked} {...({ webkitdirectory: "", directory: "" } as Record<string, string>)} />}

      {rows.length > 0 && (
        <ul className="dz-list" aria-live="polite">
          {rows.map((r) => (
            <li key={r.id} className={r.state}>
              <span className="nm">{r.name}</span>
              {r.state === "err" ? <span className="st">{r.msg}</span> : r.state === "done" ? <span className="st">Uploaded ✓</span> : (
                <span className="bar" aria-hidden="true"><i style={{ width: `${r.state === "wait" ? 0 : r.pct}%` }} /></span>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
