import {createHmac, randomBytes, timingSafeEqual} from 'node:crypto';
export const guestLifetime = 365 * 86400;
const mac = (secret, value) => createHmac('sha256', secret).update(value).digest('base64url');
function equal(a, b) {
  const x=Buffer.from(a), y=Buffer.from(b);
  return x.length===y.length && timingSafeEqual(x,y);
}
export function mintGuest(secret, now=Date.now()) {
  const payload='v1.'+Math.floor(now/1000)+'.'+randomBytes(32).toString('base64url');
  return payload+'.'+mac(secret,'guest\0'+payload);
}
export function validGuest(value, secret, now=Date.now()) {
  if(typeof value!=='string'||!/^v1\.\d{10}\.[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/.test(value))return false;
  const parts=value.split('.'), issued=Number(parts[1]), age=Math.floor(now/1000)-issued;
  return age>=0 && age<guestLifetime && equal(parts[3],mac(secret,'guest\0'+parts.slice(0,3).join('.')));
}
export function voterHash(cookie, secret) {
  return createHmac('sha256',secret).update('voter\0'+cookie).digest('hex');
}
export function csrfToken(cookie, articleId, secret) { return mac(secret,'csrf\0'+cookie+'\0'+articleId); }
export function validCsrf(value,cookie,articleId,secret) {
  return typeof value==='string'&&value.length===43&&equal(value,csrfToken(cookie,articleId,secret));
}
export function guestCookie(headers, name) {
  const matches=(headers.get('cookie')??'').split(';').map(part=>part.trim()).filter(part=>part.startsWith(name+'='));
  return matches.length===1 ? matches[0].slice(name.length+1) : null;
}
