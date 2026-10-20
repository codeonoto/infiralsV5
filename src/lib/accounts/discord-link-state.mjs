import 'server-only';
import {createHmac,randomBytes,timingSafeEqual} from 'node:crypto';
const signature=(payload,secret)=>createHmac('sha256',secret).update('infirals-discord-link\0'+payload).digest('base64url');
/** @param {string} owner @param {string} secret @param {number} now @param {string|null} flowId @param {'discord'|'google'} provider */
export function createDiscordLinkState(owner,secret,now=Date.now(),flowId=null,provider='discord') {
 if (!secret || !owner) throw Error('CONFIGURATION_MISSING');
 if (!['discord','google'].includes(provider)) throw Error('INVALID_PROVIDER');
 const payload=Buffer.from(JSON.stringify({owner,provider,expires:now+600000,nonce:randomBytes(32).toString('base64url'),flowId})).toString('base64url');
 return payload+'.'+signature(payload,secret);
}
export function readDiscordLinkState(value,secret,now=Date.now()) {
 try {
  if (!secret || typeof value!=='string' || value.length>1024) return null;
  const [payload,sig,...extra]=value.split('.');
  if (extra.length || !/^[A-Za-z0-9_-]{43}$/.test(sig ?? '')) return null;
  const expected=Buffer.from(signature(payload,secret));
  if (!timingSafeEqual(Buffer.from(sig),expected)) return null;
  const state=JSON.parse(Buffer.from(payload,'base64url').toString());
  return ['discord','google'].includes(state.provider ?? 'discord') && typeof state.owner==='string' && /^[0-9a-f-]{36}$/i.test(state.owner) && typeof state.expires==='number' && state.expires>now && state.expires<=now+600000 && /^[A-Za-z0-9_-]{43}$/.test(state.nonce) ? state : null;
 } catch {return null;}
}
export function canUnlinkDiscord(user) {
 const identities=user?.identities ?? [];
 return identities.some(i=>i.provider==='discord') && identities.some(i=>i.provider==='google' || i.provider==='email' && Boolean(user.email_confirmed_at));
}
