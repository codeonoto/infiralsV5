// Pull ciphertext only; verify/decrypt is a separate owner-PC recovery step.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {spawnSync} from 'node:child_process';
import {createHash} from 'node:crypto';

const namePattern=/^backup-\d{4}-\d{2}-\d{2}T\d{6}Z\.infbackup$/;
const magic=Buffer.from('INFIRALS-RECOVERY-2\n');
const maxBytes=512*1024*1024;
export function validateSnapshot(entry,now=Date.now()) {
 if(!entry||!namePattern.test(entry.name)||!Number.isSafeInteger(entry.bytes)||entry.bytes<=magic.length||entry.bytes>maxBytes||!/^[0-9a-f]{64}$/.test(entry.sha256))throw Error('SNAPSHOT_MANIFEST_INVALID');
 const [,day,time]=/^backup-(\d{4}-\d{2}-\d{2})T(\d{6})Z/.exec(entry.name);
 const created=Date.parse(`${day}T${time.slice(0,2)}:${time.slice(2,4)}:${time.slice(4)}Z`),age=now-created;
 if(!Number.isFinite(age)||age< -300000||age>10*60*60*1000)throw Error('SNAPSHOT_NOT_CURRENT');
 return entry;
}
export function validateCiphertext(entry,bytes) {
 if(bytes.length!==entry.bytes||!bytes.subarray(0,magic.length).equals(magic)||createHash('sha256').update(bytes).digest('hex')!==entry.sha256)throw Error('SNAPSHOT_TRANSFER_INVALID');
}
function quote(value){return "'"+value.replaceAll("'","'\"'\"'")+"'";}
function ssh(command) {
 const home=process.env.USERPROFILE||os.homedir();
 const binary=process.platform==='win32'?path.join(process.env.WINDIR||'C:/Windows','System32/OpenSSH/ssh.exe'):'ssh';
 const result=spawnSync(binary,['-i',path.join(home,'.ssh/infirals-oracle-20261025-secure'),'-o','IdentitiesOnly=yes','-o','BatchMode=yes','-o','StrictHostKeyChecking=yes','-o','ConnectTimeout=15','ubuntu@92.4.89.121',command],{windowsHide:true,timeout:180000,maxBuffer:maxBytes+1024});
 if(result.status!==0)throw Error('SUPABASE_BACKUP_SSH_FAILED');
 return result.stdout;
}
export function pull(destination=path.join(process.env.USERPROFILE||os.homedir(),'.infirals-oracle-ops/backups/supabase')) {
 const producer="import pathlib,re,json,hashlib; p=pathlib.Path('/var/backups/infirals-supabase'); a=sorted(x for x in p.iterdir() if re.fullmatch(r'backup-\\d{4}-\\d{2}-\\d{2}T\\d{6}Z\\.infbackup',x.name)); assert a; x=a[-1]; s=x.lstat(); assert x.is_file() and not x.is_symlink() and s.st_nlink==1 and s.st_size<536870912; print(json.dumps(dict(name=x.name,bytes=s.st_size,sha256=hashlib.sha256(x.read_bytes()).hexdigest())))";
 const entry=validateSnapshot(JSON.parse(ssh('sudo -n python3 -c '+quote(producer)).toString()));
 const folder=path.resolve(destination);fs.mkdirSync(folder,{recursive:true});
 if(fs.realpathSync(folder)!==folder||fs.lstatSync(folder).isSymbolicLink())throw Error('BACKUP_DESTINATION_UNSAFE');
 const filename=path.join(folder,entry.name);let downloaded=false;
 if(fs.existsSync(filename)) {
  const info=fs.lstatSync(filename);if(!info.isFile()||info.isSymbolicLink()||info.nlink!==1)throw Error('LOCAL_BACKUP_UNSAFE');
  validateCiphertext(entry,fs.readFileSync(filename));
 }else{
  const bytes=ssh('sudo -n cat -- '+quote('/var/backups/infirals-supabase/'+entry.name));validateCiphertext(entry,bytes);
  fs.writeFileSync(filename,bytes,{flag:'wx',mode:0o600});downloaded=true;
 }
 const old=fs.readdirSync(folder).filter(name=>namePattern.test(name)).sort().slice(0,-14);
 for(const name of old){const candidate=path.join(folder,name),info=fs.lstatSync(candidate);if(!info.isFile()||info.isSymbolicLink()||info.nlink!==1||path.dirname(fs.realpathSync(candidate))!==folder)throw Error('BACKUP_RETENTION_UNSAFE');fs.unlinkSync(candidate);}
 return {ok:true,filename,downloaded,bytes:entry.bytes,sha256:entry.sha256,ciphertextOnly:true,authenticatedDecryptionVerified:false};
}
if(process.argv[1]&&path.resolve(process.argv[1])===fileURLToPath(import.meta.url)){
 try{console.log(JSON.stringify(pull(process.argv[2])));}catch(error){console.error(JSON.stringify({ok:false,code:/^[A-Z_]+$/.test(error.message)?error.message:'SUPABASE_BACKUP_PULL_FAILED'}));process.exitCode=1;}
}
