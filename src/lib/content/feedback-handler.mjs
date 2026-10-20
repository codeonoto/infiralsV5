import {guestLifetime,mintGuest,validGuest,voterHash,csrfToken,validCsrf,guestCookie} from './feedback-identity.mjs';
const headers={'Cache-Control':'private, no-store','Vary':'Cookie','X-Robots-Tag':'noindex, nofollow','X-Content-Type-Options':'nosniff'};
const reply=(data,status=200,extra={})=>Response.json(data,{status,headers:{...headers,...extra}});
const failure=(error,status)=>reply({error},status);
async function readBody(request) {
  if(!/^application\/json(?:;|$)/i.test(request.headers.get('content-type')??''))throw new Error('MEDIA');
  const reader=request.body?.getReader();if(!reader)throw new Error('BODY');
  const chunks=[];let size=0;
  try {
    while(true){const {done,value}=await reader.read();if(done)break;size+=value.byteLength;if(size>1024){await reader.cancel();throw new Error('LARGE');}chunks.push(value);}
  } finally {reader.releaseLock();}
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}
/** Store reads/writes only this anonymous browser's answer. Never returns totals. */
export function createFeedbackHandler({store,origin,secret,eligible,now=()=>Date.now()}) {
  return async function handle(request,articleId) {
    if(!['GET','PUT'].includes(request.method))return failure('Method not allowed.',405);
    if(!/^[A-Za-z0-9_-]{1,100}$/.test(articleId)||!eligible(articleId,request))return failure('Article not found.',404);
    const source=request.headers.get('origin'), site=request.headers.get('sec-fetch-site');
    if((source&&source!==origin)||(site&&!['same-origin','none'].includes(site))||(request.method==='PUT'&&source!==origin))return failure('This request is not allowed.',403);
    if(!store||!origin||typeof secret!=='string'||secret.length<32)return failure('Feedback is unavailable right now.',503);
    const secure=new URL(origin).protocol==='https:', name=secure?'__Host-infirals_article_guest':'infirals_article_guest';
    const existing=guestCookie(request.headers,name), valid=validGuest(existing,secret,now());
    if(request.method==='PUT'&&!valid)return failure('Refresh feedback and try again.',409);
    const cookie=valid?existing:mintGuest(secret,now()), voter=voterHash(cookie,secret);
    try {
      if(request.method==='GET'){
        const answer=await store.read(articleId,voter);
        const extra=valid?{}:{'Set-Cookie':name+'='+cookie+'; Path=/; HttpOnly; SameSite=Lax; Max-Age='+guestLifetime+(secure?'; Secure':'')};
        return reply({answer,csrfToken:csrfToken(cookie,articleId,secret)},200,extra);
      }
      let body;
      try {body=await readBody(request);} catch(error) {
        return failure('Invalid feedback request.',error.message==='LARGE'?413:error.message==='MEDIA'?415:400);
      }
      if(!body||typeof body!=='object'||Array.isArray(body)||Object.keys(body).some(key=>!['answer','csrfToken'].includes(key))||!Object.hasOwn(body,'answer')||![null,'yes','no'].includes(body.answer))return failure('Choose Yes or No.',400);
      if(!validCsrf(body.csrfToken,cookie,articleId,secret))return failure('Refresh feedback and try again.',403);
      const answer=await store.save(articleId,voter,body.answer);
      return reply({answer});
    } catch(error) {
      if(error?.message==='feedback_rate_limited')return reply({error:'Please wait a minute before changing your answer again.'},429,{'Retry-After':'60'});
      return failure('Could not save your feedback. Try again.',503);
    }
  };
}
