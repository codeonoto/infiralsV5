const patterns: Record<string, { hosts: string[]; path: RegExp }> = {
  spotify: { hosts:["open.spotify.com"], path:/^\/user\/[A-Za-z0-9._-]{1,128}\/?$/ },
  youtube: { hosts:["youtube.com","www.youtube.com"], path:/^\/(?:@[\p{L}\p{N}_.-]{3,30}|channel\/UC[A-Za-z0-9_-]{22})\/?$/u },
  instagram: { hosts:["instagram.com","www.instagram.com"], path:/^\/[A-Za-z0-9_.]{1,30}\/?$/ },
  x: { hosts:["x.com","www.x.com"], path:/^\/[A-Za-z0-9_]{1,15}\/?$/ },
  github: { hosts:["github.com","www.github.com"], path:/^\/[A-Za-z0-9-]{1,39}\/?$/ },
  discord: { hosts:["discord.com","www.discord.com"], path:/^\/users\/\d{17,20}\/?$/ },
  linkedin: { hosts:["linkedin.com","www.linkedin.com"], path:/^\/in\/[A-Za-z0-9_-]{1,100}\/?$/ },
  twitch: { hosts:["twitch.tv","www.twitch.tv"], path:/^\/[A-Za-z0-9_]{3,25}\/?$/ },
  kick: { hosts:["kick.com","www.kick.com"], path:/^\/[A-Za-z0-9_-]{1,60}\/?$/ },
  steam: { hosts:["steamcommunity.com","www.steamcommunity.com"], path:/^\/(?:profiles\/\d{17}|id\/[A-Za-z0-9_-]{2,64})\/?$/ },
  riot: { hosts:["account.riotgames.com"], path:/^\/?$/ },
  epic: { hosts:["epicgames.com","www.epicgames.com"], path:/^\/id\/account\/?$/ },
  xbox: { hosts:["xbox.com","www.xbox.com"], path:/^\/[a-z]{2}-[a-z]{2}\/play\/user\/[A-Za-z0-9%_-]+\/?$/i },
  playstation: { hosts:["profile.playstation.com"], path:/^\/[A-Za-z0-9_-]{1,60}\/?$/ },
};
const reserved = new Set(["login","signup","settings","accounts","explore","search","p","reel","reels","stories","direct","home","directory","downloads","videos","pricing","about","contact","orgs","apps","users","marketplace","features"]);
export function validProfileLink(provider: string, value: string): boolean {
  if (!value || value.length > 512 || /[\s\\\u0000-\u001f]/u.test(value)) return false;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || (url.port && url.port !== "443")) return false;
    if (provider === "website") return !["localhost","127.0.0.1","[::1]"].includes(url.hostname);
    const rule = patterns[provider];
    return Boolean(rule && rule.hosts.includes(url.hostname) && !url.search && !url.hash && rule.path.test(url.pathname) && (provider === "discord" || !reserved.has(url.pathname.split("/")[1].toLowerCase())));
  } catch { return false; }
}
