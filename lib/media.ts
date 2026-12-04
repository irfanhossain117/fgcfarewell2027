/** Shared (client + server safe) rules for gallery / site media. */

export type MediaKind = "image" | "video";

/** Browser-safe types we accept for upload. (SVG is excluded on purpose: it can carry scripts.) */
export const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];
export const VIDEO_TYPES = ["video/mp4", "video/webm", "video/quicktime"];

export const MAX_VIDEO_BYTES = 200 * 1024 * 1024; // 200 MB
export const MAX_IMAGE_BYTES = 15 * 1024 * 1024; // 15 MB before compression
/** Largest file that goes through our own server (Vercel body limit is ~4.5 MB). */
export const MAX_SERVER_UPLOAD = 4 * 1024 * 1024;
/** Largest image that can be kept inside Firestore (document limit is 1 MiB). */
export const MAX_FIRESTORE_IMAGE = 850 * 1024;

const EXT_KIND: Record<string, MediaKind> = {
  jpg: "image", jpeg: "image", png: "image", webp: "image", gif: "image", avif: "image",
  mp4: "video", webm: "video", mov: "video", m4v: "video", ogv: "video",
};

/** Decide whether a URL is a photo or a video (YouTube / Vimeo links and video file extensions count as video). */
export function kindOf(url: string, explicit?: string): MediaKind {
  if (explicit === "image" || explicit === "video") return explicit;
  if (youtubeId(url) || vimeoId(url)) return "video";
  const ext = url.split("?")[0].split("#")[0].split(".").pop()?.toLowerCase() ?? "";
  return EXT_KIND[ext] ?? "image";
}

export function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/i);
  return m ? m[1] : null;
}

export function vimeoId(url: string): string | null {
  const m = url.match(/vimeo\.com\/(?:video\/)?(\d{6,12})/i);
  return m ? m[1] : null;
}

/** URL to put in an <iframe> for YouTube / Vimeo links, or null for plain files. */
export function embedUrl(url: string): string | null {
  const y = youtubeId(url);
  if (y) return `https://www.youtube-nocookie.com/embed/${y}?rel=0`;
  const v = vimeoId(url);
  if (v) return `https://player.vimeo.com/video/${v}`;
  return null;
}

/** Thumbnail for a YouTube link (used in the gallery grid before the video is opened). */
export function posterOf(url: string): string | null {
  const y = youtubeId(url);
  return y ? `https://i.ytimg.com/vi/${y}/hqdefault.jpg` : null;
}

/** Accept only http(s) links or site-relative paths. */
export function isSafeUrl(u: string): boolean {
  return /^https?:\/\/[^\s]+$/i.test(u) || /^\/[^\s/][^\s]*$/.test(u);
}
