// Bounded encrypted object archive. No network, credentials, delete or live restore.
import fs from 'node:fs/promises';
import path from 'node:path';
import {randomBytes,createCipheriv,createDecipheriv,createHash} from 'node:crypto';
const hash=buffer=>createHash('sha256').update(buffer).digest('hex');
const maxObject=4194304,maxEntries=5000,maxTotal=500000000;
function keyCheck(key){if(!Buffer.isBuffer(key)||key.length!==32)throw new Error('KEY_REQUIRED');}
function seal(input,key){const iv=randomBytes(12),cipher=createCipheriv('aes-256-gcm',key,iv);const bytes=Buffer.concat([cipher.update(input),cipher.final()]);return Buffer.concat([iv,cipher.getAuthTag(),bytes]);}
function open(input,key){if(input.length<28)throw new Error('ARCHIVE_INVALID');const decipher=createDecipheriv('aes-256-gcm',key,input.subarray(0,12));decipher.setAuthTag(input.subarray(12,28));return Buffer.concat([decipher.update(input.subarray(28)),decipher.final()]);}
export async function writeMediaArchive(folder,entries,key) {
  keyCheck(key);if(!Array.isArray(entries)||entries.length>maxEntries)throw new Error('ENTRY_LIMIT');
  await fs.mkdir(folder,{recursive:true});const manifest={version:1,files:[]};let total=0;const keys=new Set();
  for(const [i,entry] of entries.entries()) {
    if(!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i.test(entry.storageKey)||keys.has(entry.storageKey)||!Buffer.isBuffer(entry.bytes)||entry.bytes.length<1||entry.bytes.length>maxObject)throw new Error('ENTRY_INVALID');
    keys.add(entry.storageKey);total+=entry.bytes.length;if(total>maxTotal)throw new Error('BYTE_LIMIT');
    const file=String(i).padStart(4,'0')+'.p7media';
    await fs.writeFile(path.join(folder,file),seal(entry.bytes,key),{flag:'wx'});
    manifest.files.push({file,storageKey:entry.storageKey,bytes:entry.bytes.length,sha256:hash(entry.bytes),metadata:entry.metadata??null});
  }
  manifest.totalBytes=total;
  const manifestBytes=Buffer.from(JSON.stringify(manifest));if(manifestBytes.length>4*1024*1024-28)throw new Error('MANIFEST_LIMIT');
  await fs.writeFile(path.join(folder,'manifest.p7media'),seal(manifestBytes,key),{flag:'wx'});
  return {objects:entries.length,totalBytes:total,encryption:'AES-256-GCM, random per-file nonce; manifest encrypted too',keyIncluded:false};
}
export async function* readMediaArchive(folder,key) {
  keyCheck(key);const stat=await fs.stat(path.join(folder,'manifest.p7media'));if(stat.size>4*1024*1024)throw new Error('MANIFEST_LIMIT');
  const manifest=JSON.parse(open(await fs.readFile(path.join(folder,'manifest.p7media')),key).toString());
  if(manifest.version!==1||!Array.isArray(manifest.files)||manifest.files.length>maxEntries)throw new Error('ARCHIVE_INVALID');
  let total=0;const keys=new Set();
  for(const entry of manifest.files) {
    if(!/^\d{4}\.p7media$/.test(entry.file)||!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i.test(entry.storageKey)||keys.has(entry.storageKey)||!Number.isSafeInteger(entry.bytes)||entry.bytes<1||entry.bytes>maxObject)throw new Error('ENTRY_INVALID');
    keys.add(entry.storageKey);const object=path.join(folder,entry.file);const info=await fs.stat(object);if(info.size!==entry.bytes+28)throw new Error('OBJECT_SIZE_MISMATCH');
    const bytes=open(await fs.readFile(object),key);if(bytes.length!==entry.bytes||hash(bytes)!==entry.sha256)throw new Error('OBJECT_HASH_MISMATCH');
    total+=bytes.length;if(total>maxTotal)throw new Error('BYTE_LIMIT');yield {storageKey:entry.storageKey,metadata:entry.metadata,bytes};
  }
  if(total!==manifest.totalBytes)throw new Error('ARCHIVE_SIZE_MISMATCH');
}
