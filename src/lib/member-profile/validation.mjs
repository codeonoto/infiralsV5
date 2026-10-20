import 'server-only';
import {ProfileError} from './errors.mjs';
import {validProfileDob} from './age.mjs';
import {validRegion} from './regions.mjs';
import {validMusic} from './music.mjs';
import {selectedBlockAvatar} from '../profile-avatar.mjs';
import {parsePosterLayout} from './poster-layout.mjs';

export const providers = ['youtube','instagram','x','github','discord','linkedin','website','twitch','kick','riot','steam','epic','xbox','playstation','spotify'];
export function invalid() { throw new ProfileError('FIELD_INVALID'); }
export function keys(value, allowed) {
  if (!value || typeof value !== 'object' || Array.isArray(value) || Object.keys(value).length !== allowed.length || Object.keys(value).some(key => !allowed.includes(key))) throw new ProfileError('INVALID_REQUEST');
  return value;
}
export function text(value, min, max, multiline = false) {
  if (typeof value !== 'string') invalid();
  const result = value.normalize('NFC').replaceAll('\r\n','\n').trim();
  if ([...result].length < min || [...result].length > max || Buffer.byteLength(result) > max * 4 || /[\u0000-\u001f\u007f-\u009f]/u.test(multiline ? result.replaceAll('\n','') : result)) invalid();
  return result;
}
export function uuid(value) {
  if (typeof value !== 'string' || !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(value)) invalid();
  return value.toLowerCase();
}
export function revision(value) { if (!Number.isSafeInteger(value) || value < 0) invalid(); return value; }
export function username(value) { const v = text(value,3,24).toLowerCase(); if (!/^[a-z0-9][a-z0-9_]{2,23}$/.test(v)) invalid(); return v; }
function enumValue(value, values) { if (!values.includes(value)) invalid(); return value; }
export function list(value, max, map) { if (!Array.isArray(value) || value.length > max) invalid(); return value.map(map); }
function unique(values) { if (new Set(values).size !== values.length) invalid(); }
const patterns = {
  spotify:[['open.spotify.com'], /^\/user\/[A-Za-z0-9._-]{1,128}\/?$/],
  youtube:[['youtube.com','www.youtube.com'], /^\/(?:@[\p{L}\p{N}_.-]{3,30}|channel\/UC[A-Za-z0-9_-]{22})\/?$/u],
  instagram:[['instagram.com','www.instagram.com'], /^\/[A-Za-z0-9_.]{1,30}\/?$/],
  x:[['x.com','www.x.com'], /^\/[A-Za-z0-9_]{1,15}\/?$/],
  github:[['github.com','www.github.com'], /^\/[A-Za-z0-9-]{1,39}\/?$/],
  discord:[['discord.com','www.discord.com'], /^\/users\/\d{17,20}\/?$/],
  linkedin:[['linkedin.com','www.linkedin.com'], /^\/in\/[A-Za-z0-9_-]{1,100}\/?$/],
  twitch:[['twitch.tv','www.twitch.tv'], /^\/[A-Za-z0-9_]{3,25}\/?$/],
  kick:[['kick.com','www.kick.com'], /^\/[A-Za-z0-9_-]{1,60}\/?$/],
  steam:[['steamcommunity.com','www.steamcommunity.com'], /^\/(?:profiles\/\d{17}|id\/[A-Za-z0-9_-]{2,64})\/?$/],
  riot:[['account.riotgames.com'], /^\/?$/], epic:[['epicgames.com','www.epicgames.com'], /^\/id\/account\/?$/],
  xbox:[['xbox.com','www.xbox.com'], /^\/[a-z]{2}-[a-z]{2}\/play\/user\/[A-Za-z0-9%_-]+\/?$/i],
  playstation:[['profile.playstation.com'], /^\/[A-Za-z0-9_-]{1,60}\/?$/],
};
const reserved = new Set(['login','signup','settings','accounts','explore','search','p','reel','reels','stories','direct','home','directory','downloads','videos','pricing','about','contact','orgs','apps','users','marketplace','features']);
export function link(provider, value, optional = false) {
  const v = text(value,optional ? 0 : 1,512);
  if (!v && optional) return '';
  if (/[\s\\\u0000-\u001f]/u.test(v)) invalid();
  let url; try { url = new URL(v); } catch { invalid(); }
  if (url.protocol !== 'https:' || url.username || url.password || (url.port && url.port !== '443')) invalid();
  if (provider === 'website') { if (['localhost','127.0.0.1','[::1]'].includes(url.hostname)) invalid(); }
  else {
    const rule = patterns[provider];
    if (!rule || !rule[0].includes(url.hostname) || url.search || url.hash || !rule[1].test(url.pathname) || provider !== 'discord' && reserved.has(url.pathname.split('/')[1].toLowerCase())) invalid();
  }
  return url.href;
}
export function profile(value) {
  keys(value,['displayName','firstName','lastName','dob','bio','pronouns','location','avatarAssetId','avatarPreference','character','appearance','socialLinks','gamingLinks','favouriteGameIds','spotify',...(Object.hasOwn(value??{},'posterLayout')?['posterLayout']:[])]);
  const result = {...value,displayName:text(value.displayName,3,60),firstName:text(value.firstName,0,60),lastName:text(value.lastName,0,60),dob:text(value.dob,10,10),bio:text(value.bio,0,250,true),location:text(value.location,0,80)};
  if (result.bio.split(/\s+/u).filter(Boolean).length > 50 || !/^\d{4}-\d{2}-\d{2}$/.test(result.dob)) invalid();
  const date = new Date(result.dob+'T00:00:00Z');
  if (!Number.isFinite(date.getTime()) || date.toISOString().slice(0,10) !== result.dob || result.dob > new Date().toISOString().slice(0,10)) invalid();
  if (!validProfileDob(result.dob)) invalid();
  if (!validRegion(result.location)) invalid();
  enumValue(value.pronouns,['none','he/him','she/her','they/them','he/they','she/they','any pronouns']);
  keys(value.appearance,['mode','start','end']); enumValue(value.appearance.mode,['light','dark']);
  if (![value.appearance.start,value.appearance.end].every(v => typeof v === 'string' && /^#[a-f0-9]{6}$/i.test(v))) invalid();
  result.appearance = {...value.appearance,start:value.appearance.start.toUpperCase(),end:value.appearance.end.toUpperCase()};
  if (!selectedBlockAvatar(value.avatarPreference)) enumValue(value.avatarPreference,['initials','custom','provider']);
  result.avatarAssetId = value.avatarAssetId === null ? null : uuid(value.avatarAssetId);
  if ((value.avatarPreference === 'initials' || value.avatarPreference.startsWith('block:')) !== (result.avatarAssetId === null)) invalid();
  keys(value.character,['kind','galleryId','assetId']); enumValue(value.character.kind,['none','gallery','custom']);
  result.character = {...value.character,assetId:value.character.assetId === null ? null : uuid(value.character.assetId)};
  if (value.character.kind === 'none' && (value.character.galleryId !== null || value.character.assetId !== null) || value.character.kind === 'gallery' && (value.character.assetId !== null || typeof value.character.galleryId !== 'string') || value.character.kind === 'custom' && (value.character.galleryId !== null || !result.character.assetId)) invalid();
  if (value.character.kind === 'gallery') result.character.galleryId = text(value.character.galleryId,1,160);
  for (const [name, gaming] of [['socialLinks',false],['gamingLinks',true]]) {
    result[name] = list(value[name],gaming ? 5 : 10,e => {
      keys(e,gaming ? ['provider','handle','url'] : ['provider','label','url']);
      enumValue(e.provider,gaming ? providers.slice(9,14) : [...providers.slice(0,9),'spotify']);
      return {provider:e.provider,[gaming ? 'handle' : 'label']:text(e[gaming ? 'handle' : 'label'],1,60),url:link(e.provider,e.url,gaming)};
    }); unique(result[name].map(e => e.provider));
  }
  result.favouriteGameIds = list(value.favouriteGameIds,6,uuid); unique(result.favouriteGameIds);
  if (value.spotify !== null) { keys(value.spotify,['kind','id']); if (!validMusic(value.spotify)) invalid(); }
  if (Object.hasOwn(value,'posterLayout')) {
    try { result.posterLayout=parsePosterLayout(value.posterLayout); } catch { invalid(); }
  }
  return result;
}
export function library(value) {
  const records = list(value,200,e => {
    keys(e,['id','gameId','provider','gamertag','mode','status','hours','completion','rank','favorite',...(Object.hasOwn(e,'libraryGroup')?['libraryGroup']:[]),...(Object.hasOwn(e,'platform')?['platform']:[])]);
    if(e.libraryGroup!==undefined)enumValue(e.libraryGroup,['story','fps']); if(e.platform!==undefined)enumValue(e.platform,['mobile','pc']);
    enumValue(e.mode,['manual']); enumValue(e.provider,[...providers.slice(9,14),'manual']); enumValue(e.status,['Playing','Played','Want to play']);
    if (typeof e.favorite !== 'boolean') invalid();
    for (const [field,max] of [['hours',100000],['completion',100]]) if (e[field] !== null && (typeof e[field] !== 'number' || !Number.isFinite(e[field]) || e[field] < 0 || e[field] > max)) invalid();
    return {...e,id:uuid(e.id),gameId:text(e.gameId,1,160),gamertag:text(e.gamertag,0,60),rank:text(e.rank,0,60)};
  }); unique(records.map(e => e.id)); unique(records.map(e => e.gameId)); return records;
}
export function groups(value) {
  const records = list(value,20,e => { keys(e,['id','name','friendIds']); const ids = list(e.friendIds,200,uuid); unique(ids); return {id:uuid(e.id),name:text(e.name,1,40),friendIds:ids}; });
  unique(records.map(e => e.id)); return records;
}
export async function bounded(request, limit) {
  if (!request.body) throw new ProfileError('INVALID_REQUEST');
  const reader = request.body.getReader(); let size = 0; const chunks = [];
  try { for (;;) { const {done,value} = await reader.read(); if (done) break; size += value.byteLength; if (size > limit) { await reader.cancel(); throw new ProfileError('FILE_TOO_LARGE'); } chunks.push(value); } }
  finally { reader.releaseLock(); }
  return Buffer.concat(chunks,size);
}
export async function body(request, limit = 16384) {
  if (request.headers.get('content-type')?.split(';')[0].trim() !== 'application/json') throw new ProfileError('INVALID_REQUEST');
  let result; try { result = JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(await bounded(request,limit))); }
  catch (error) { if (error instanceof ProfileError) throw error; throw new ProfileError('INVALID_REQUEST'); }
  return result;
}
