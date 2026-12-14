/** Google Drive folder links. Only the folder ID is kept; every URL is rebuilt from it. */
export function driveFolderId(input: string): string | null {
  try {
    const u = new URL(input.trim());
    if (u.protocol !== "https:" || !/^(drive|docs)\.google\.com$/.test(u.hostname)) return null;
    const id = u.pathname.match(/\/folders\/([A-Za-z0-9_-]{10,})/)?.[1] ?? u.searchParams.get("id");
    return id && /^[A-Za-z0-9_-]{10,}$/.test(id) ? id : null;
  } catch {
    return null;
  }
}
export const driveFolderUrl = (id: string) => `https://drive.google.com/drive/folders/${id}`;
export const driveEmbedUrl = (id: string) => `https://drive.google.com/embeddedfolderview?id=${id}#grid`;
