// Owner-approved local key handoff; no network, hosted restore or secret stdout.
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawn} from 'node:child_process';
import {randomBytes,createDecipheriv,createHash} from 'node:crypto';
import {createKeyEnvelope,recoverBundleKey} from './lib/profile-p7-portable-key.mjs';
const mode=process.argv[2];if(mode!=='--prepare-owner-key')throw new Error('Only --prepare-owner-key is supported. No upload/live restore mode.');
const folder=path.resolve('output/qa/p7-release'),envelopeFile=path.join(folder,'portable-recovery-envelope.p7keys'),localMaster=path.join(folder,'portable-recovery-master.dpapi');
const names=['pre-profile-backup.p7bak','pre-profile-backup-before-apply-20261014.p7bak','pre-profile-backup-before-capacity-20261014.p7bak'];
const baseEnv=Object.fromEntries(Object.entries(process.env).filter(([k])=>['PATH','SYSTEMROOT','SYSTEMDRIVE','WINDIR','COMSPEC','TEMP','TMP','USERPROFILE','LOCALAPPDATA','APPDATA','PROGRAMDATA'].includes(k.toUpperCase())));
async function pipe(args,input,interactive=false) {
  return new Promise((resolve,reject)=>{
    const child=spawn('powershell.exe',['-NoProfile','-STA',...(interactive?[]:['-WindowStyle','Hidden']),...args],{env:baseEnv,windowsHide:!interactive,stdio:['pipe','pipe','pipe']});const chunks=[];let count=0;
    child.stdout.on('data',x=>{count+=x.length;if(count>1000000){child.kill();reject(new Error('OUTPUT_LIMIT'));}else chunks.push(x);});child.stderr.on('data',()=>{});
    child.on('error',()=>reject(new Error('HELPER_UNAVAILABLE')));child.on('exit',code=>code===0?resolve(Buffer.concat(chunks)):reject(new Error('HELPER_FAILED')));child.stdin.on('error',()=>{});child.stdin.end(input);
  });
}
async function dpapi(bytes,action) {
  const code=`Add-Type -AssemblyName System.Security; $p7Input=[Convert]::FromBase64String([Console]::In.ReadToEnd()); $p7Output=[System.Security.Cryptography.ProtectedData]::${action}($p7Input,$null,[System.Security.Cryptography.DataProtectionScope]::CurrentUser); [Console]::Out.Write([Convert]::ToBase64String($p7Output)); [Array]::Clear($p7Input,0,$p7Input.Length); [Array]::Clear($p7Output,0,$p7Output.Length)`;
  return Buffer.from((await pipe(['-Command',code],bytes.toString('base64'))).toString(),'base64');
}
let key,failed=false;
try {
  const bundles=[];for(const name of names)bundles.push({name,bundle:JSON.parse(await fs.readFile(path.join(folder,name),'utf8'))});
  try{key=await dpapi(await fs.readFile(localMaster),'Unprotect');}catch(error){if(error.code!=='ENOENT')throw error;key=randomBytes(32);await fs.writeFile(localMaster,await dpapi(key,'Protect'),{flag:'wx'});}
  let envelope;try{envelope=JSON.parse(await fs.readFile(envelopeFile,'utf8'));}catch(error){if(error.code!=='ENOENT')throw error;envelope=await createKeyEnvelope(bundles,key,bytes=>dpapi(bytes,'Unprotect'));await fs.writeFile(envelopeFile,JSON.stringify(envelope),{flag:'wx'});}
  const verified=[];
  // Portable decoding uses only the owner key, envelope and encrypted archives;
  // never DPAPI for archive-key recovery. Raw dumps exist only in memory.
  for(const {name,bundle} of bundles) {
    const recovered=recoverBundleKey(envelope,key,name,bundle.archiveSha256);
    const decipher=createDecipheriv('aes-256-gcm',recovered,Buffer.from(bundle.iv,'base64'));decipher.setAuthTag(Buffer.from(bundle.tag,'base64'));
    const bytes=Buffer.concat([decipher.update(Buffer.from(bundle.ciphertext,'base64')),decipher.final()]);recovered.fill(0);
    if(createHash('sha256').update(bytes).digest('hex')!==bundle.archiveSha256)throw new Error('PORTABLE_ARCHIVE_MISMATCH');bytes.fill(0);verified.push(name);
  }
  const pending={date:'2026-10-14',status:'PREPARED_OWNER_SAVE_PENDING',scope:'Three existing encrypted archives decoded and hash-verified with independent owner key; no DPAPI used for portable archive decoding, no hosted data/network/restore',keyFingerprint:envelope.keyFingerprint,verifiedBundles:verified,ownerPhoneKeySave:'PENDING',encryptedEnvelope:'ignored output/qa/p7-release/portable-recovery-envelope.p7keys',rawKeyIncludedInEnvelope:false,rawKeyPrinted:false,keySentToPhoneByAgent:false,offDeviceBackupFiles:'BLOCKED: owner copy of encrypted files not yet confirmed',keyPurpose:'Decrypt backup archives, not INFIRALS login; key and files both needed',paidChanges:false};
  await fs.writeFile('docs/accounts/profile/evidence/p7-portable-recovery-20261014.json',JSON.stringify(pending,null,2)+'\n');
  console.log('Portable recovery envelope verified. Owner-only key window opening; no key is printed or sent.');
  const confirmation=JSON.parse((await pipe(['-File',path.resolve('scripts/profile-p7-recovery-key-window.ps1')],JSON.stringify({key:key.toString('hex')}),true)).toString());
  const report={date:'2026-10-14',status:confirmation.confirmed?'PASS':'PREPARED_OWNER_SAVE_PENDING',scope:'Three existing encrypted archives decoded and hash-verified with independent owner key; no DPAPI used for portable archive decoding, no hosted data/network/restore',keyFingerprint:envelope.keyFingerprint,verifiedBundles:verified,ownerPhoneKeySave:confirmation.confirmed?'OWNER_CONFIRMED_LOCKED_NOTE_AND_FULL_KEY_MATCH':'PENDING',encryptedEnvelope:'ignored output/qa/p7-release/portable-recovery-envelope.p7keys',rawKeyIncludedInEnvelope:false,rawKeyPrinted:false,keySentToPhoneByAgent:false,offDeviceBackupFiles:'BLOCKED: owner copy of encrypted files not yet confirmed',keyPurpose:'Decrypt backup archives, not INFIRALS login; key and files both needed',paidChanges:false};
  await fs.writeFile('docs/accounts/profile/evidence/p7-portable-recovery-20261014.json',JSON.stringify(report,null,2)+'\n');console.log(JSON.stringify(report));
}catch(error){failed=true;console.error(JSON.stringify({status:'FAIL',code:/^[A-Z0-9_]+$/.test(error.code??error.message)?error.code??error.message:'WITHHELD',rawDiagnosticSuppressed:true}));}
finally{key?.fill(0);}
if(failed)process.exit(1);
