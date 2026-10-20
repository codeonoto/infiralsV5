import 'server-only';
import {createHash} from 'node:crypto';
import {ProfileError} from './errors.mjs';
import {link, text} from './validation.mjs';
import {createSteamProfile} from './steam-profile.mjs';

const definitions = {
  spotify: {authorize:'https://accounts.spotify.com/authorize',token:'https://accounts.spotify.com/api/token',scope:'',basic:true},
  instagram: {authorize:'https://www.instagram.com/oauth/authorize',token:'https://api.instagram.com/oauth/access_token',scope:'instagram_business_basic'},
  youtube: {authorize:'https://accounts.google.com/o/oauth2/v2/auth',token:'https://oauth2.googleapis.com/token',scope:'https://www.googleapis.com/auth/youtube.readonly',pkce:true},
  discord: {authorize:'https://discord.com/oauth2/authorize',token:'https://discord.com/api/oauth2/token',scope:'identify'},
  github: {authorize:'https://github.com/login/oauth/authorize',token:'https://github.com/login/oauth/access_token',scope:'',pkce:true},
  twitch: {authorize:'https://id.twitch.tv/oauth2/authorize',token:'https://id.twitch.tv/oauth2/token',scope:''},
  x: {authorize:'https://x.com/i/oauth2/authorize',token:'https://api.x.com/2/oauth2/token',scope:'tweet.read users.read',pkce:true,basic:true},
  kick: {authorize:'https://id.kick.com/oauth/authorize',token:'https://id.kick.com/oauth/token',scope:'user:read',pkce:true},
};
export function connectionRedirect(provider, origin, env = process.env) {
  const path = `/api/member-profile/connections/${provider}/callback`;
  const fallback = new URL(path,origin);
  if(provider==='spotify'&&fallback.hostname==='localhost')fallback.hostname='127.0.0.1';
  const override = provider === 'instagram' ? env.PROFILE_CONNECT_INSTAGRAM_REDIRECT_URI : '';
  if (!override) return fallback.href;
  let target;
  try { target = new URL(override); } catch { throw new ProfileError('PROVIDER_UNAVAILABLE'); }
  if (target.protocol !== 'https:' || target.username || target.password || target.search || target.hash || target.pathname !== path) throw new ProfileError('PROVIDER_UNAVAILABLE');
  // A temporary callback relay is permitted only for loopback development.
  if (target.origin !== fallback.origin && !['localhost','127.0.0.1','[::1]'].includes(fallback.hostname)) throw new ProfileError('PROVIDER_UNAVAILABLE');
  return target.href;
}
export function providerConfiguration(provider, env = process.env) {
  const key = `PROFILE_CONNECT_${provider.toUpperCase()}`;
  return {...definitions[provider],clientId:env[key+'_CLIENT_ID'],clientSecret:env[key+'_CLIENT_SECRET']};
}
export function providerAvailability(provider, env = process.env) {
  if (provider === 'steam') return {available:true,reason:''};
  if (provider === 'instagram' && env.PROFILE_CONNECT_INSTAGRAM_OAUTH_ENABLED !== 'true') return {available:false,reason:'Add your Instagram profile link manually. Account verification is not available yet.'};
  if (!definitions[provider]) return {available:false,reason:provider === 'instagram' ? 'Instagram account linking requires an eligible professional account and an approved Meta integration.' : provider === 'website' ? 'Add your website address.' : 'Account linking for this platform needs an approved provider integration.'};
  const c = providerConfiguration(provider,env);
  return {available:Boolean(c.clientId && c.clientSecret),reason:c.clientId && c.clientSecret ? '' : 'Account linking is waiting for this platform’s developer app setup.'};
}
export function authorizationURL(provider, redirect, state, verifier, env = process.env) {
  if (!providerAvailability(provider,env).available) throw new ProfileError('PROVIDER_UNAVAILABLE');
  if (provider === 'steam') {
    const url = new URL('https://steamcommunity.com/openid/login');
    const returnTo = new URL(redirect); returnTo.searchParams.set('state',state);
    for (const [k,v] of Object.entries({'openid.ns':'http://specs.openid.net/auth/2.0','openid.mode':'checkid_setup','openid.return_to':returnTo.href,'openid.realm':new URL(redirect).origin+'/','openid.identity':'http://specs.openid.net/auth/2.0/identifier_select','openid.claimed_id':'http://specs.openid.net/auth/2.0/identifier_select'})) url.searchParams.set(k,v);
    return url.href;
  }
  const c = providerConfiguration(provider,env), url = new URL(c.authorize);
  for (const [k,v] of Object.entries({client_id:c.clientId,redirect_uri:redirect,response_type:'code',scope:c.scope,state})) url.searchParams.set(k,v);
  if (c.pkce) { url.searchParams.set('code_challenge',createHash('sha256').update(verifier).digest('base64url')); url.searchParams.set('code_challenge_method','S256'); }
  if (provider === 'youtube') url.searchParams.set('prompt','select_account consent');
  return url.href;
}
async function readJSON(fetcher, url, options = {}) {
  const response = await fetcher(url,{...options,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
  if (!response.ok) throw new ProfileError('PROVIDER_UNAVAILABLE');
  return response.json();
}
function identity(provider, id, label, url) {
  return {externalId:text(String(id ?? ''),1,256),label:text(label,1,60),url:link(provider,url)};
}
export async function exchangeIdentity(provider, callback, redirect, verifier, env = process.env, fetcher = fetch) {
  if (provider === 'steam') {
    const p = callback.searchParams, claimed = p.get('openid.claimed_id');
    const returnTo = new URL(redirect); returnTo.searchParams.set('state',p.get('state'));
    const signed = (p.get('openid.signed') ?? '').split(',');
    if (p.get('openid.ns') !== 'http://specs.openid.net/auth/2.0' || p.get('openid.mode') !== 'id_res' || p.get('openid.op_endpoint') !== 'https://steamcommunity.com/openid/login' || p.get('openid.return_to') !== returnTo.href || p.get('openid.identity') !== claimed || !/^https:\/\/steamcommunity.com\/openid\/id\/\d{17}$/.test(claimed ?? '') || !['op_endpoint','claimed_id','identity','return_to','response_nonce','assoc_handle'].every(k=>signed.includes(k))) throw new ProfileError('FORBIDDEN');
    const body = new URLSearchParams([...p].filter(([k])=>k.startsWith('openid.'))); body.set('openid.mode','check_authentication');
    const response = await fetcher('https://steamcommunity.com/openid/login',{method:'POST',body,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(10000)});
    if (!response.ok || !/^is_valid:true\r?$/m.test(await response.text())) throw new ProfileError('FORBIDDEN');
    const id = claimed.split('/').at(-1);
    const url=`https://steamcommunity.com/profiles/${id}`;
    const profile=await createSteamProfile({fetcher,cache:new Map(),inflight:new Map()})(url);
    return identity(provider,id,profile.displayName,url);
  }
  const code = callback.searchParams.get('code');
  if (!code || code.length > 4096) throw new ProfileError('FORBIDDEN');
  const c = providerConfiguration(provider,env), body = new URLSearchParams({grant_type:'authorization_code',code,redirect_uri:redirect,client_id:c.clientId});
  const headers = {Accept:'application/json'};
  if (c.basic) headers.Authorization = 'Basic '+Buffer.from(encodeURIComponent(c.clientId)+':'+encodeURIComponent(c.clientSecret)).toString('base64');
  else body.set('client_secret',c.clientSecret);
  if (c.pkce) body.set('code_verifier',verifier);
  const tokenResponse = await readJSON(fetcher,c.token,{method:'POST',headers,body});
  const tokens = provider === 'instagram' ? tokenResponse.data?.[0] ?? tokenResponse : tokenResponse;
  if (typeof tokens.access_token !== 'string' || !tokens.access_token) throw new ProfileError('PROVIDER_UNAVAILABLE');
  // Tokens are used for this identity check only; never returned, logged or persisted.
  const auth = {Authorization:'Bearer '+tokens.access_token};
  if(provider==='spotify') {
    const user=await readJSON(fetcher,'https://api.spotify.com/v1/me',{headers:auth});
    if(typeof user.account_id!=='string'||!/^[A-Za-z0-9._-]{1,128}$/.test(user.account_id)||typeof user.id!=='string'||!/^[A-Za-z0-9._-]{1,128}$/.test(user.id))throw new ProfileError('PROVIDER_IDENTITY_MISSING');
    return identity(provider,user.account_id,user.display_name||user.id,`https://open.spotify.com/user/${user.id}`);
  }
  if (provider === 'instagram') {
    const result = await readJSON(fetcher,'https://graph.instagram.com/v26.0/me?fields=user_id,username',{headers:auth});
    const user = result.data?.[0] ?? result;
    if (typeof user.user_id !== 'string' || !/^\d{1,30}$/.test(user.user_id) || typeof user.username !== 'string' || !/^[A-Za-z0-9_.]{1,30}$/.test(user.username)) throw new ProfileError('PROVIDER_IDENTITY_MISSING');
    return identity(provider,user.user_id,user.username,`https://instagram.com/${user.username}`);
  }
  if (provider === 'youtube') {
    const user = (await readJSON(fetcher,'https://www.googleapis.com/youtube/v3/channels?part=snippet&mine=true',{headers:auth})).items?.[0];
    if (!user || !/^UC[A-Za-z0-9_-]{22}$/.test(user.id)) throw new ProfileError('PROVIDER_IDENTITY_MISSING');
    return identity(provider,user.id,user.snippet?.title,`https://youtube.com/channel/${user.id}`);
  }
  if (provider === 'discord') { const u = await readJSON(fetcher,'https://discord.com/api/v10/users/@me',{headers:auth}); return identity(provider,u.id,u.username,`https://discord.com/users/${u.id}`); }
  if (provider === 'github') { const u = await readJSON(fetcher,'https://api.github.com/user',{headers:{...auth,'User-Agent':'INFIRALS','Accept':'application/vnd.github+json'}}); return identity(provider,u.id,u.login,`https://github.com/${u.login}`); }
  if (provider === 'twitch') { const u = (await readJSON(fetcher,'https://api.twitch.tv/helix/users',{headers:{...auth,'Client-Id':c.clientId}})).data?.[0]; return identity(provider,u?.id,u?.login,`https://twitch.tv/${u?.login}`); }
  if (provider === 'x') { const u = (await readJSON(fetcher,'https://api.x.com/2/users/me',{headers:auth})).data; return identity(provider,u?.id,u?.username,`https://x.com/${u?.username}`); }
  if (provider === 'kick') { const u = (await readJSON(fetcher,'https://api.kick.com/public/v1/users',{headers:auth})).data?.[0]; return identity(provider,u?.user_id,u?.name,`https://kick.com/${u?.name}`); }
  throw new ProfileError('PROVIDER_UNAVAILABLE');
}
