import "server-only";

// Unsaved previews belong to the uploader before a draft references the image.
// These bounded grants expire and reset when this application process restarts.
const grants = new Map<string, number>();
const lifetime = 30 * 60 * 1000;
export function grantUploadedMedia(actor: string, asset: string) {
  const now = Date.now();
  for (const [key, expires] of grants) if (expires <= now) grants.delete(key);
  while (grants.size >= 4096) grants.delete(grants.keys().next().value!);
  grants.set(`${actor}:${asset}`, now + lifetime);
}
export function canPreviewUploadedMedia(actor: string, asset: string) {
  return (grants.get(`${actor}:${asset}`) ?? 0) > Date.now();
}
