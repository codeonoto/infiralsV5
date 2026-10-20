import 'server-only';
import {twitchStatistics} from './twitch-statistics.mjs';
import {steamProfile} from './steam-profile.mjs';

// Public channel statistics only. No OAuth tokens or private channel data retained.
const cache = new Map();
const pending = new Map();
const ttl = 15 * 60 * 1000;
export function youtubeSubscriberStatistics(channel) {
  const hidden = channel?.statistics?.hiddenSubscriberCount;
  const raw = channel?.statistics?.subscriberCount;
  const count = typeof raw === 'string' && /^\d+$/.test(raw) ? Number(raw) : NaN;
  if (hidden === true) return {subscriberCountHidden:true};
  return hidden === false && Number.isSafeInteger(count) && count >= 0 ? {count,subscriberCountHidden:false} : {};
}
export function createChannelStatistics({fetcher = fetch, key = () => process.env.YOUTUBE_API_KEY, now = Date.now, values = cache, inflight = pending} = {}) {
  return async function channelStatistics(url) {
    const id = /^https:\/\/(?:www\.)?youtube\.com\/channel\/(UC[A-Za-z0-9_-]{22})\/?$/.exec(url ?? '')?.[1];
    if (!id || !key()) return {};
    const current = values.get(id);
    if (current && current.expires > now()) return current.value;
    if (inflight.has(id)) return inflight.get(id);
    const work = (async () => {
      let value = {}, success = false;
      try {
        const target = new URL('https://www.googleapis.com/youtube/v3/channels');
        target.searchParams.set('part','statistics'); target.searchParams.set('id',id);
        const response = await fetcher(target,{headers:{'X-Goog-Api-Key':key()},cache:'no-store',redirect:'error',signal:AbortSignal.timeout(4000)});
        if (!response.ok) throw new Error('Unavailable');
        const channel = (await response.json()).items?.find(item => item.id === id);
        value = youtubeSubscriberStatistics(channel); success = Object.keys(value).length > 0;
        if (success) value = {...value,statisticsUpdatedAt:new Date(now()).toISOString()};
      } catch { /* A provider failure never prevents profile loading or becomes zero. */ }
      if (values.size >= 256) values.delete(values.keys().next().value);
      values.set(id,{value,expires:now()+(success ? ttl : 60000)});
      return value;
    })();
    inflight.set(id,work);
    try { return await work; } finally { inflight.delete(id); }
  };
}
const statistics = createChannelStatistics();
export async function withConnectionStatistics(value, read = statistics, readTwitch = twitchStatistics, readSteam = steamProfile) {
  if (!value || !Array.isArray(value.connections)) return value;
  const connections = await Promise.all(value.connections.map(async connection => {
    if(connection.provider==='steam'&&(connection.verified===true||connection.verifiedAt)) {
      if(value.profile&&!value.profile.gamingLinks.some(link=>link.provider==='steam'&&link.handle===connection.label&&link.url===connection.url))return connection;
      return {...connection,...await readSteam(connection.url)};
    }
    if (!['youtube','twitch'].includes(connection.provider) || !(connection.verified === true || connection.verifiedAt)) return connection;
    // Owner proofs must still match the currently saved public identity.
    if (value.profile && !value.profile.socialLinks.some(link => link.provider === connection.provider && link.label === connection.label && link.url === connection.url)) return connection;
    return {...connection,...await (connection.provider==='twitch'?readTwitch:read)(connection.url)};
  }));
  return {...value,connections:connections.map(connection=>connection.count===undefined&&connection.subscriberCountHidden!==true&&connection.manualCount!==undefined&&(!(connection.verified||connection.verifiedAt)||connection.provider==='kick')?{...connection,count:connection.manualCount,countSource:'manual'}:connection)};
}
