export function localEsportsPreviewDatabase() {
  if (process.env.NODE_ENV !== "development" || process.env.INFIRALS_LOCAL_ESPORTS_WRITABLE_PREVIEW !== "true") return null;
  const url = process.env.INFIRALS_LOCAL_ESPORTS_PREVIEW_DATABASE_URL;
  if (!url) return null;
  try {
    const address = new URL(url);
    const oracle = process.env.ESPORTS_STUDIO_DATABASE_URL;
    if (oracle && new URL(oracle).host === address.host) return null;
    return address.protocol === "postgresql:" && address.hostname === "127.0.0.1" ? url : null;
  } catch {
    return null;
  }
}

export function isLocalEsportsReadOnly() {
  return process.env.NODE_ENV === "development" &&
    (process.env.INFIRALS_LOCAL_ESPORTS_READ_ONLY === "true" || process.env.INFIRALS_LOCAL_ESPORTS_WRITABLE_PREVIEW === "true") &&
    !localEsportsPreviewDatabase();
}
