import fs from 'node:fs/promises';
import { fetchPublicChannelStats } from '../src/lib/youtube-public.ts';
const env=await fs.readFile('.env.local','utf8');
const key=env.match(/^YOUTUBE_API_KEY=(.+)$/m)?.[1]?.trim();
if(!key)throw Error('Local API configuration missing');
const snapshots=JSON.parse(await fs.readFile('src/content/creator-channel-snapshots.json','utf8'));
const formats=JSON.parse(await fs.readFile("src/content/creator-upload-formats.json","utf8"));
const results={};
for(const [id,snapshot] of Object.entries(snapshots)) {
  try { results[id]=await fetchPublicChannelStats(snapshot.channelId,key,formats); console.log(id,'verified',results[id].subscribers,'subscribers;',results[id].catalogSize,'catalog uploads'); }
  catch { console.log(id,'API unavailable; retaining public snapshot'); }
}
await fs.writeFile('src/content/creator-api-snapshots.json',JSON.stringify(results,null,2));
