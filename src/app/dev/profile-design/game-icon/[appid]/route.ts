import { decodeShortcutIcon } from "@/lib/dev/steam-shortcut-icon";
import { profileDesignAvailable } from "@/lib/dev/profile-design-access.mjs";

export const runtime = "nodejs";

export async function GET(_request: Request, { params }: { params: Promise<{ appid: string }> }) {
  if (!profileDesignAvailable(_request.headers.get("host"))) return new Response(null, { status: 404 });
  const { appid } = await params;
  if (!/^[1-9]\d{0,9}$/.test(appid)) return new Response(null, { status: 400 });
  try {
    const metadata = await fetch(`https://api.steamcmd.net/v1/info/${appid}`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6000) });
    if (!metadata.ok) throw new Error("Metadata unavailable");
    type AppInfo = { data?: Record<string, { common?: { clienticon?: string; icon?: string; parent?: string } }> };
    const json = await metadata.json() as AppInfo;
    let common = json.data?.[appid]?.common;
    let iconAppId = appid;
    if (!common?.clienticon && !common?.icon && common?.parent && /^[1-9]\d{0,9}$/.test(common.parent)) {
      iconAppId = common.parent;
      const parent = await fetch(`https://api.steamcmd.net/v1/info/${iconAppId}`, { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6000) });
      if (parent.ok) common = ((await parent.json()) as AppInfo).data?.[iconAppId]?.common;
    }
    const hash = common?.clienticon;
    const origin = `https://cdn.cloudflare.steamstatic.com/steamcommunity/public/images/apps/${iconAppId}/`;
    try {
      if (!hash || !/^[a-f0-9]{40}$/.test(hash)) throw new Error("Shortcut unavailable");
      const source = await fetch(origin + hash + ".ico", { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6000) });
      if (!source.ok) throw new Error("Shortcut unavailable");
      const bytes = Buffer.from(await source.arrayBuffer());
      if (bytes.length > 8 * 1024 * 1024) throw new Error("Invalid icon");
      const image = await decodeShortcutIcon(bytes);
      const output = await image.webp({ lossless: true }).toBuffer();
      return new Response(new Uint8Array(output), { headers: { "Content-Type": "image/webp", "Cache-Control": "public, max-age=86400" } });
    } catch {
      if (!common?.icon || !/^[a-f0-9]{40}$/.test(common.icon)) throw new Error("Fallback unavailable");
      const fallback = await fetch(origin + common.icon + ".jpg", { next: { revalidate: 86400 }, signal: AbortSignal.timeout(6000) });
      if (!fallback.ok) throw new Error("Fallback unavailable");
      return new Response(await fallback.arrayBuffer(), { headers: { "Content-Type": "image/jpeg", "Cache-Control": "public, max-age=3600" } });
    }
  } catch {
    return new Response(null, { status: 502 });
  }
}
