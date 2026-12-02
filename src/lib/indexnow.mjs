const key = "fc4f47a8d500bfe92694be1f5115f71e";
export const indexNowOrigin = "https://infirals.in";
export const indexNowKeyLocation = `${indexNowOrigin}/${key}.txt`;

export function indexNowUrls(paths) {
  return [...new Set(paths.map(path => {
    const url = new URL(path, indexNowOrigin);
    if (url.origin !== indexNowOrigin || url.username || url.password || url.search || url.hash) {
      throw new Error(`IndexNow requires an INFIRALS URL without credentials, a query or a fragment: ${path}`);
    }
    return url.href;
  }))];
}

export async function submitIndexNow(paths) {
  const urlList = indexNowUrls(paths);
  if (!urlList.length) return;

  const response = await fetch("https://api.indexnow.org/indexnow", {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: new URL(indexNowOrigin).hostname, key, keyLocation: indexNowKeyLocation, urlList }),
    signal: AbortSignal.timeout(8_000),
  });

  if (response.status !== 200 && response.status !== 202) {
    throw new Error(`IndexNow returned HTTP ${response.status}`);
  }
  return response.status;
}
