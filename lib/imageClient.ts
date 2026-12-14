/** Browser-only: shrink a photo to a small JPEG data URL (about 150–500 KB) so it uploads fast on mobile data. */
export async function compressToJpeg(file: File, maxSide = 1400, maxBytes = 560_000): Promise<string> {
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  let scale = Math.min(1, maxSide / Math.max(bitmap.width, bitmap.height));
  for (let round = 0; round < 4; round += 1) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("no canvas");
    ctx.fillStyle = "#fff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    for (const q of [0.82, 0.72, 0.62, 0.52]) {
      const url = canvas.toDataURL("image/jpeg", q);
      if (url.length * 0.75 <= maxBytes) { bitmap.close?.(); return url; }
    }
    scale *= 0.75;
  }
  bitmap.close?.();
  throw new Error("too large");
}
