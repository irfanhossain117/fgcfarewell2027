"use client";
import { useCallback, useEffect, useRef, useState } from "react";

type Props = { name: string; dept: string; eventLabel?: string };

const SIZE = 1080;
const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });

function archPath(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number) {
  const r = w / 2;
  ctx.beginPath();
  ctx.moveTo(x, y + h - 22);
  ctx.lineTo(x, y + r);
  ctx.arc(x + r, y + r, r, Math.PI, 0);
  ctx.lineTo(x + w, y + h - 22);
  ctx.quadraticCurveTo(x + w, y + h, x + w - 22, y + h);
  ctx.lineTo(x + 22, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - 22);
  ctx.closePath();
}

/**
 * Makes a square 1080×1080 Facebook profile photocard in the browser.
 * The student's photo never leaves their device. Everything important sits inside the central circle,
 * because Facebook shows profile pictures as circles.
 */
export default function PhotoCardMaker({ name, dept, eventLabel = "Farewell Ceremony" }: Props) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const [open, setOpen] = useState(false);
  const [photo, setPhoto] = useState<HTMLImageElement | null>(null);
  const [zoom, setZoom] = useState(1);
  const [dx, setDx] = useState(0);
  const [dy, setDy] = useState(0);
  const [assets, setAssets] = useState<{ crest?: HTMLImageElement; campus?: HTMLImageElement }>({});
  const [error, setError] = useState("");

  useEffect(() => {
    if (!open) return;
    let live = true;
    Promise.all([loadImage("/crest.png").catch(() => undefined), loadImage("/campus.jpg").catch(() => undefined)])
      .then(([crest, campus]) => { if (live) setAssets({ crest, campus }); });
    return () => { live = false; };
  }, [open]);

  const draw = useCallback(async () => {
    const el = canvas.current;
    const ctx = el?.getContext("2d");
    if (!el || !ctx) return;
    const css = getComputedStyle(document.documentElement);
    const head = `${css.getPropertyValue("--font-head").trim() || "Georgia, serif"}, ${css.getPropertyValue("--font-bangla").trim() || "sans-serif"}`;
    const body = `${css.getPropertyValue("--font-body").trim() || "system-ui, sans-serif"}, ${css.getPropertyValue("--font-bangla").trim() || "sans-serif"}`;
    try { await Promise.all([document.fonts.load(`700 60px ${head}`), document.fonts.load(`600 30px ${body}`)]); } catch { /* use fallback fonts */ }

    // background
    const g = ctx.createLinearGradient(0, 0, 0, SIZE);
    g.addColorStop(0, "#124765"); g.addColorStop(0.55, "#0A2E45"); g.addColorStop(1, "#06202F");
    ctx.fillStyle = g; ctx.fillRect(0, 0, SIZE, SIZE);
    if (assets.campus) {
      ctx.save(); ctx.globalAlpha = 0.22;
      const s = SIZE / assets.campus.height;
      ctx.drawImage(assets.campus, (SIZE - assets.campus.width * s) / 2, 0, assets.campus.width * s, SIZE);
      ctx.restore();
      const veil = ctx.createLinearGradient(0, 0, 0, SIZE);
      veil.addColorStop(0, "rgba(6,32,47,.55)"); veil.addColorStop(1, "rgba(6,32,47,.9)");
      ctx.fillStyle = veil; ctx.fillRect(0, 0, SIZE, SIZE);
    }
    // brick course along the bottom
    for (let x = 0; x < SIZE; x += 36) { ctx.fillStyle = (x / 36) % 2 ? "#8A1F22" : "#A8292B"; ctx.fillRect(x, SIZE - 30, 34, 30); }
    // rings (profile pictures are shown as circles)
    ctx.lineWidth = 10; ctx.strokeStyle = "#A8292B"; ctx.beginPath(); ctx.arc(SIZE / 2, SIZE / 2, 520, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 3; ctx.strokeStyle = "#7FD3F5"; ctx.beginPath(); ctx.arc(SIZE / 2, SIZE / 2, 500, 0, Math.PI * 2); ctx.stroke();

    // crest
    if (assets.crest) {
      ctx.save(); ctx.beginPath(); ctx.arc(SIZE / 2, 112, 44, 0, Math.PI * 2); ctx.fillStyle = "#fff"; ctx.fill(); ctx.clip();
      ctx.drawImage(assets.crest, SIZE / 2 - 40, 72, 80, 80); ctx.restore();
    }

    // photo in an arch (the building's arched windows)
    const ax = 280, ay = 178, aw = 520, ah = 560;
    ctx.save(); archPath(ctx, ax - 10, ay - 10, aw + 20, ah + 20); ctx.fillStyle = "#fff"; ctx.fill(); ctx.restore();
    ctx.save(); archPath(ctx, ax, ay, aw, ah); ctx.clip();
    if (photo) {
      const base = Math.max(aw / photo.width, ah / photo.height) * zoom;
      const w = photo.width * base, h = photo.height * base;
      const maxX = Math.max(0, (w - aw) / 2), maxY = Math.max(0, (h - ah) / 2);
      ctx.drawImage(photo, ax + (aw - w) / 2 - (dx / 100) * maxX, ay + (ah - h) / 2 - (dy / 100) * maxY, w, h);
    } else {
      ctx.fillStyle = "#E5F5FC"; ctx.fillRect(ax, ay, aw, ah);
      ctx.fillStyle = "#0B6A98"; ctx.font = `600 34px ${body}`; ctx.textAlign = "center"; ctx.fillText("Add your photo", SIZE / 2, ay + ah / 2);
    }
    ctx.restore();

    // name (shrinks to fit), department, event pill
    ctx.textAlign = "center"; ctx.fillStyle = "#fff";
    let size = 66; const shown = name.trim() || "Your Name";
    do { ctx.font = `700 ${size}px ${head}`; size -= 2; } while (ctx.measureText(shown).width > 640 && size > 30);
    ctx.fillText(shown, SIZE / 2, 818);
    ctx.fillStyle = "#7FD3F5"; ctx.font = `600 32px ${body}`;
    ctx.fillText(`${dept} · Feni Government College`, SIZE / 2, 866);
    ctx.fillStyle = "#A8292B";
    ctx.beginPath(); ctx.roundRect(SIZE / 2 - 250, 898, 500, 62, 31); ctx.fill();
    ctx.fillStyle = "#fff"; ctx.font = `700 30px ${body}`;
    ctx.fillText(`HSC Batch 2027 · ${eventLabel}`, SIZE / 2, 939);
  }, [assets, photo, zoom, dx, dy, name, dept, eventLabel]);

  useEffect(() => { if (open) void draw(); }, [open, draw]);

  async function onFile(file: File | undefined) {
    setError("");
    if (!file) return;
    try {
      const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
      const c = document.createElement("canvas");
      const scale = Math.min(1, 1600 / Math.max(bitmap.width, bitmap.height));
      c.width = Math.round(bitmap.width * scale); c.height = Math.round(bitmap.height * scale);
      c.getContext("2d")?.drawImage(bitmap, 0, 0, c.width, c.height);
      setPhoto(await loadImage(c.toDataURL("image/jpeg", 0.92)));
      setZoom(1); setDx(0); setDy(0);
    } catch {
      setError("This file could not be opened as a photo. Please choose a JPG or PNG.");
    }
  }

  function download() {
    canvas.current?.toBlob((blob) => {
      if (!blob) return;
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `fgc-farewell-2027-${(name || "photocard").toLowerCase().replace(/[^a-z0-9]+/g, "-")}.png`;
      a.click();
      setTimeout(() => URL.revokeObjectURL(a.href), 2000);
    }, "image/png");
  }

  if (!open) {
    return (
      <div className="card photocard-cta">
        <h3>Make your Facebook profile photocard</h3>
        <p>Add your photo and download a ready-to-use Farewell 2027 profile picture.</p>
        <button type="button" className="btn btn-primary btn-sm" onClick={() => setOpen(true)} style={{ marginTop: 12 }}>Create photocard</button>
      </div>
    );
  }

  return (
    <div className="card photocard">
      <h3>Your Farewell photocard</h3>
      <p>Your photo stays on your phone; nothing is uploaded. Download it and set it as your Facebook profile picture.</p>
      <canvas ref={canvas} width={SIZE} height={SIZE} className="photocard-canvas" aria-label="Photocard preview" />
      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="pcFile">Your photo</label>
        <input id="pcFile" type="file" accept="image/*" onChange={(e) => void onFile(e.target.files?.[0])} />
      </div>
      {error && <div className="form-msg err" role="alert" style={{ marginTop: 10 }}>{error}</div>}
      {photo && (
        <div className="photocard-sliders">
          <label>Zoom<input type="range" min="1" max="3" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} /></label>
          <label>Left / right<input type="range" min="-100" max="100" value={dx} onChange={(e) => setDx(Number(e.target.value))} /></label>
          <label>Up / down<input type="range" min="-100" max="100" value={dy} onChange={(e) => setDy(Number(e.target.value))} /></label>
        </div>
      )}
      <button type="button" className="btn btn-primary" disabled={!photo} onClick={download} style={{ marginTop: 14, width: "100%" }}>Download photocard (PNG)</button>
    </div>
  );
}
