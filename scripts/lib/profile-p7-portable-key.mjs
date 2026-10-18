import {randomBytes,createCipheriv,createDecipheriv,createHash} from 'node:crypto';
const fingerprint=key=>createHash('sha256').update(key).digest('hex').slice(0,12);
const validKey=key=>{if(!Buffer.isBuffer(key)||key.length!==32)throw new Error('RECOVERY_KEY_REQUIRED');};
export async function createKeyEnvelope(bundles,recoveryKey,unwrap) {
  validKey(recoveryKey);const keys=[];
  for(const {name,bundle} of bundles) {
    if(!/^[a-z0-9-]+\.p7bak$/.test(name)||bundle.version!==1||bundle.target!=='uvyolagblkpfmagfxskg'||!/^[a-f0-9]{64}$/.test(bundle.archiveSha256))throw new Error('BUNDLE_INVALID');
    const key=await unwrap(Buffer.from(bundle.wrappedKey,'base64'));validKey(key);
    try{keys.push({name,archiveSha256:bundle.archiveSha256,key:key.toString('base64')});}finally{key.fill(0);}
  }
  const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',recoveryKey,iv);cipher.setAAD(Buffer.from('INFIRALS-P7-PORTABLE-KEYS-v1'));
  const plaintext=Buffer.from(JSON.stringify(keys));const encrypted=Buffer.concat([cipher.update(plaintext),cipher.final()]);plaintext.fill(0);
  return {version:1,target:'uvyolagblkpfmagfxskg',keyFingerprint:fingerprint(recoveryKey),archives:bundles.map(({name,bundle})=>({name,archiveSha256:bundle.archiveSha256})),iv:iv.toString('base64'),tag:cipher.getAuthTag().toString('base64'),ciphertext:encrypted.toString('base64'),scope:'Encrypted keys for listed backup archives; no raw master key. Requires separately saved owner recovery key.'};
}
function decodeEnvelope(envelope,recoveryKey) {
  validKey(recoveryKey);if(envelope.version!==1||envelope.target!=='uvyolagblkpfmagfxskg'||envelope.keyFingerprint!==fingerprint(recoveryKey))throw new Error('RECOVERY_KEY_MISMATCH');
  const decipher=createDecipheriv('aes-256-gcm',recoveryKey,Buffer.from(envelope.iv,'base64'));decipher.setAAD(Buffer.from('INFIRALS-P7-PORTABLE-KEYS-v1'));decipher.setAuthTag(Buffer.from(envelope.tag,'base64'));
  const plaintext=Buffer.concat([decipher.update(Buffer.from(envelope.ciphertext,'base64')),decipher.final()]);let keys;try{keys=JSON.parse(plaintext.toString());}finally{plaintext.fill(0);}
  if(!Array.isArray(keys)||!keys.length||keys.length>10||new Set(keys.map(row=>row.name)).size!==keys.length)throw new Error('ENVELOPE_ARCHIVES_INVALID');
  return keys;
}
export function envelopeArchiveList(envelope,recoveryKey) {
  return decodeEnvelope(envelope,recoveryKey).map(({name,archiveSha256})=>({name,archiveSha256}));
}
export function recoverBundleKey(envelope,recoveryKey,name,archiveSha256) {
  const keys=decodeEnvelope(envelope,recoveryKey);
  const row=keys.find(x=>x.name===name&&x.archiveSha256===archiveSha256);if(!row)throw new Error('BUNDLE_NOT_IN_ENVELOPE');
  const key=Buffer.from(row.key,'base64');validKey(key);return key;
}
