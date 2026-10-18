// Standalone offline verification, using the owner's key only. Never restore/write raw data.
import fs from 'node:fs/promises';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {createDecipheriv,createHash} from 'node:crypto';
import readline from 'node:readline';
import {Writable} from 'node:stream';
import {recoverBundleKey,envelopeArchiveList} from './lib/profile-p7-portable-key.mjs';
export async function verifyEncryptedPack(folder,key) {
  const envelopePath=path.join(folder,'portable-recovery-envelope.p7keys');if((await fs.stat(envelopePath)).size>1000000)throw new Error('ENVELOPE_LIMIT');
  const envelope=JSON.parse(await fs.readFile(envelopePath,'utf8'));
  const authenticatedList=envelopeArchiveList(envelope,key);
  if(envelope.archives&&JSON.stringify(envelope.archives)!==JSON.stringify(authenticatedList))throw new Error('ARCHIVE_LIST_MISMATCH');
  const names=authenticatedList.map(row=>row.name),verified=[];
  if(!Array.isArray(names)||!names.length||names.length>10||new Set(names).size!==names.length||names.some(name=>typeof name!=='string'||!/^[a-z0-9-]+\.p7bak$/.test(name)))throw new Error('ARCHIVE_LIST_INVALID');
  for(const name of names) {
    const file=path.join(folder,name);if((await fs.stat(file)).size>256*1024*1024)throw new Error('ARCHIVE_LIMIT');
    const bundle=JSON.parse(await fs.readFile(file,'utf8'));
    const recovered=recoverBundleKey(envelope,key,name,bundle.archiveSha256);
    const decipher=createDecipheriv('aes-256-gcm',recovered,Buffer.from(bundle.iv,'base64'));decipher.setAuthTag(Buffer.from(bundle.tag,'base64'));
    const bytes=Buffer.concat([decipher.update(Buffer.from(bundle.ciphertext,'base64')),decipher.final()]);recovered.fill(0);
    const digest=createHash('sha256').update(bytes).digest('hex');bytes.fill(0);if(digest!==bundle.archiveSha256)throw new Error('ARCHIVE_HASH_MISMATCH');verified.push(name);
  }
  return {status:'PASS',verifiedArchives:verified.length,originalWindowsAccountRequired:false,hostedRestore:false,plaintextWritten:false};
}
async function ownerKey() {
  if(!process.stdin.isTTY)throw new Error('OWNER_INTERACTIVE_TERMINAL_REQUIRED');
  const muted=new Writable({write(_chunk,_encoding,callback){callback();}});
  const prompt=readline.createInterface({input:process.stdin,output:muted,terminal:true});process.stdout.write('Recovery key (hidden; never paste into chat): ');
  const text=await new Promise((resolve,reject)=>{prompt.once('SIGINT',()=>{prompt.close();reject(new Error('CANCELLED'));});prompt.question('',value=>{prompt.close();resolve(value);});});process.stdout.write('\n');
  const clean=text.replace(/[\s-]/g,'');if(!/^[a-f0-9]{64}$/i.test(clean))throw new Error('KEY_FORMAT');return Buffer.from(clean,'hex');
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)) {
  let key;try{key=await ownerKey();console.log(JSON.stringify(await verifyEncryptedPack(path.resolve(process.argv[2]??'.'),key)));}
  catch{console.error('Verification failed. Check the private key and complete encrypted pack; no raw diagnostics or data printed.');process.exitCode=1;}
  finally{key?.fill(0);}
}
