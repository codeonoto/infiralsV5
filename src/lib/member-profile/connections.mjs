import 'server-only';
import {createHash,randomBytes,randomUUID} from 'node:crypto';
import {ProfileError,json,safeError} from './errors.mjs';
import * as v from './validation.mjs';
import {authorizationURL,exchangeIdentity,providerAvailability,connectionRedirect} from './connection-providers.mjs';
import {withConnectionStatistics} from './connection-statistics.mjs';

const hash = value => createHash('sha256').update(value).digest('hex');
const cookieName = 'profile_connection_browser';
function browserKey(request) {
  const value = request.headers.get('cookie')?.split(';').map(part=>part.trim()).find(part=>part.startsWith(cookieName+'='))?.slice(cookieName.length+1);
  return /^[A-Za-z0-9_-]{43}$/.test(value ?? '') ? value : null;
}
export function connectionReturnResponse(origin,provider,flowId=null) {
  const target=new URL('/account/connection-complete',origin);
  target.searchParams.set('section','public-profile');
  target.searchParams.set('panel','connections');
  target.searchParams.set('connectionProvider',provider);
  if(flowId)target.searchParams.set('connectionFlow',flowId);
  else target.searchParams.set('connectionResult','failed');
  return new Response(null,{status:303,headers:{Location:target.href,'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff'}});
}
export async function connectionRequest(api,request,path,subject) {
  const [ ,provider,action ] = path.split('/');
  if (!v.providers.includes(provider)) v.invalid();
  // Discord identity is managed only through Account sign-in methods.
  if (provider === 'discord') throw new ProfileError('DISCORD_USE_SIGNIN');
  const r = api.repository, key = browserKey(request), browserHash = key ? hash(key) : '';
  const redirect = connectionRedirect(provider,api.configuration.origin);
  if (action === 'availability' && request.method === 'GET') return json(providerAvailability(provider));
  if (action === 'start' && request.method === 'POST') {
    if (!providerAvailability(provider).available) throw new ProfileError('PROVIDER_UNAVAILABLE');
    const input = await v.body(request,1024); v.keys(input,[]);
    const state = randomBytes(32).toString('base64url'), verifier = randomBytes(32).toString('base64url'), browser = key ?? randomBytes(32).toString('base64url'), flowId = randomUUID();
    const url = authorizationURL(provider,redirect,state,verifier);
    await r.transaction(subject,'service_role',async db=>{
      await db.query('select member_profile.lock_request()');
      await r.member(db);
      // Bound retained rows per owner; only expired transient handshakes are removed.
      await db.query('delete from member_profile.connection_flows where owner_id=$1 and expires_at<now()',[subject]);
      const count = Number((await db.query('select count(*) from member_profile.connection_flows where owner_id=$1',[subject])).rows[0].count);
      if (count >= 15) throw new ProfileError('RATE_LIMITED');
      await db.query('insert into member_profile.connection_flows(id,owner_id,provider,state_hash,browser_hash,verifier) values($1,$2,$3,$4,$5,$6)',[flowId,subject,provider,hash(state),hash(browser),verifier]);
    },'read committed');
    const response = json({url,flowId});
    response.headers.append('Set-Cookie',`${cookieName}=${browser}; Path=/api/member-profile/connections; HttpOnly; SameSite=Lax; Max-Age=3600${new URL(api.configuration.origin).protocol==='https:'?'; Secure':''}`);
    return response;
  }
  if (action === 'callback' && request.method === 'GET') {
    const callback = new URL(request.url), state = callback.searchParams.get('state');
    if (!key || !/^[A-Za-z0-9_-]{43}$/.test(state ?? '')) return connectionReturnResponse(api.configuration.origin,provider);
    const flow = await r.transaction(subject,'service_role',async db=>(await db.query("update member_profile.connection_flows set status='exchanging' where owner_id=$1 and provider=$2 and state_hash=$3 and browser_hash=$4 and status='pending' and expires_at>now() returning id,verifier",[subject,provider,hash(state),browserHash])).rows[0],'read committed');
    if (!flow) return connectionReturnResponse(api.configuration.origin,provider);
    try {
      if (callback.searchParams.has('error') || callback.searchParams.get('openid.mode') === 'cancel') throw new ProfileError('AUTHORIZATION_CANCELLED');
      const identity = await exchangeIdentity(provider,callback,redirect,flow.verifier);
      const updated = await r.transaction(subject,'service_role',db=>db.query("update member_profile.connection_flows set status='authorized',identity=$1,verifier=null where id=$2 and owner_id=$3 and expires_at>now()",[JSON.stringify(identity),flow.id,subject]),'read committed');
      return connectionReturnResponse(api.configuration.origin,provider,updated.rowCount === 1 ? flow.id : null);
    } catch (error) {
      const code = safeError(error).code;
      await r.transaction(subject,'service_role',db=>db.query("update member_profile.connection_flows set status='failed',error_code=$1,verifier=null where id=$2 and owner_id=$3",[code,flow.id,subject]),'read committed');
      return connectionReturnResponse(api.configuration.origin,provider);
    }
  }
  if (action === 'status' && request.method === 'GET') {
    const flowId = v.uuid(new URL(request.url).searchParams.get('flowId'));
    const flow = await r.transaction(subject,'service_role',async db=>(await db.query('select status,identity,error_code from member_profile.connection_flows where id=$1 and owner_id=$2 and provider=$3 and browser_hash=$4 and expires_at>now()',[flowId,subject,provider,browserHash])).rows[0]);
    if (!flow) throw new ProfileError('AUTHORIZATION_EXPIRED');
    return json({status:flow.status,...flow.status==='authorized'?{identity:{label:flow.identity.label,url:flow.identity.url}}:{},...flow.error_code?{errorCode:flow.error_code}:{}});
  }
  if (action === 'save' && request.method === 'POST') {
    const input = await v.body(request,1024); v.keys(input,['flowId']); const flowId = v.uuid(input.flowId);
    const owner = await r.transaction(subject,'service_role',async db=>{
      await db.query('select member_profile.lock_request()');
      const flow = (await db.query('select status,identity from member_profile.connection_flows where id=$1 and owner_id=$2 and provider=$3 and browser_hash=$4 and expires_at>now() for update',[flowId,subject,provider,browserHash])).rows[0];
      if (!flow || !['authorized','saved'].includes(flow.status)) throw new ProfileError('AUTHORIZATION_EXPIRED');
      if (flow.status === 'saved') return r.snapshot(db,subject);
      const latest = await r.snapshot(db,subject);
      if (!latest.exists) throw new ProfileError('PROFILE_REQUIRED');
      const i = flow.identity, group = v.providers.slice(9,14).includes(provider) ? 'gamingLinks' : 'socialLinks';
      const entry = {provider,[group === 'gamingLinks' ? 'handle' : 'label']:i.label,url:i.url};
      const profile = {...latest.profile,[group]:[...latest.profile[group].filter(e=>e.provider!==provider),entry]};
      const collision = (await db.query('select 1 from member_profile.proofs where provider=$1 and external_id=$2 and owner_id<>$3 and revoked_at is null',[provider,i.externalId,subject])).rowCount;
      if (collision) throw new ProfileError('CONNECTION_COLLISION');
      // Serialize with every profile save; attach public identity and proof atomically.
      await db.query('set local role authenticated');
      await db.query('select member_profile.save_profile($1,$2,$3)',[JSON.stringify(profile),latest.profileRevision,randomUUID()]);
      await db.query('set local role service_role');
      try { await db.query('select member_profile.record_proof($1,$2,$3,$4,$5)',[provider,i.externalId,i.label,i.url,flowId]); }
      catch (error) { if (error.code === '23505') throw new ProfileError('CONNECTION_COLLISION'); throw error; }
      await db.query('delete from member_profile.manual_connection_counts where owner_id=$1 and provider=$2',[subject,provider]);
      await db.query("update member_profile.connection_flows set status='saved',identity=null,verifier=null where id=$1",[flowId]);
      return r.snapshot(db,subject);
    },'read committed');
    return json(await withConnectionStatistics(owner));
  }
  throw new ProfileError('UNAVAILABLE');
}
