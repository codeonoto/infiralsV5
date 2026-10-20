import 'server-only';
import {createHmac,randomBytes,timingSafeEqual,createHash} from 'node:crypto';
const signature=(payload,secret)=>createHmac('sha256',secret).update('infirals-account-deletion\0'+payload).digest('base64url');
export function createDeletionProof(owner,email,stage,secret,now=Date.now(),intent='schedule') {
 if(!['sent','verified'].includes(stage)||!secret)throw Error('INVALID_PROOF');
 if(!['schedule','delete_now'].includes(intent))throw Error('INVALID_PROOF');
 const payload=Buffer.from(JSON.stringify({owner,email:createHash('sha256').update(email.toLowerCase()).digest('hex'),stage,intent,expires:now+600000,nonce:randomBytes(32).toString('base64url')})).toString('base64url');
 return payload+'.'+signature(payload,secret);
}
export function validDeletionProof(value,owner,email,stage,secret,now=Date.now(),intent='schedule') {
 try {
  if(!secret||typeof value!=='string'||value.length>2048)return false;
  const [payload,sig,...extra]=value.split('.');
  if(extra.length||!/^[A-Za-z0-9_-]{43}$/.test(sig??'')||!timingSafeEqual(Buffer.from(sig),Buffer.from(signature(payload,secret))))return false;
  const proof=JSON.parse(Buffer.from(payload,'base64url').toString());
  return proof.owner===owner&&proof.email===createHash('sha256').update(email.toLowerCase()).digest('hex')&&proof.stage===stage&&proof.intent===intent&&proof.expires>now&&proof.expires<=now+600000&&/^[A-Za-z0-9_-]{43}$/.test(proof.nonce);
 } catch {return false;}
}
