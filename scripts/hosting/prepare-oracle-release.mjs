import {readFile,writeFile,mkdir,copyFile,lstat} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import path from 'node:path';
import {fileURLToPath} from 'node:url';

const root=fileURLToPath(new URL('../../',import.meta.url));
const evidence=path.join(root,'output/oracle-migration-20261026');
const source=path.join(root,'output/rupesh-complete-release-20261023');
const destination=path.join(evidence,'candidate');
const manifest=JSON.parse(await readFile(path.join(evidence,'live-source-manifest.json'),'utf8'));
const overlays=['src/lib/member-profile/disk-storage.mjs','src/lib/member-profile/server.ts','src/lib/accounts/account-deletion.mjs'];
const hash=bytes=>createHash('sha1').update(bytes).digest('hex');
const safe=filename=>typeof filename==='string'&&!filename.startsWith('/')&&!filename.includes('\\')&&!filename.split('/').some(part=>!part||part==='.'||part==='..')&&!filename.split('/').some(part=>part.startsWith('.env'));
if(!Array.isArray(manifest)||!manifest.length)throw Error('LIVE_MANIFEST_REQUIRED');
// Validate every input before copying any source. No workspace-wide deployment.
for(const file of manifest) {
  if(!safe(file.path)||!/^[0-9a-f]{40}$/.test(file.sha1))throw Error('MANIFEST_INVALID');
  const filename=path.join(source,file.path),info=await lstat(filename);
  if(!info.isFile()||info.isSymbolicLink()||hash(await readFile(filename))!==file.sha1)throw Error('BASELINE_MISMATCH: '+file.path);
}
await mkdir(destination); // Refuse to merge with an older or partial candidate.
for(const file of manifest) {
  const target=path.join(destination,file.path);
  await mkdir(path.dirname(target),{recursive:true});
  await copyFile(path.join(source,file.path),target);
}
for(const filename of overlays) {
  // Existing overlaid modules must differ from live only by the migration edits.
  if(filename!=='src/lib/member-profile/disk-storage.mjs') {
    const live=(await readFile(path.join(source,filename),'utf8')).replaceAll('\r\n','\n');
    let candidate=(await readFile(path.join(root,filename),'utf8')).replaceAll('\r\n','\n');
    if(filename.endsWith('/server.ts')) {
      candidate=candidate.replace('import { DiskProfileStorage } from "./disk-storage.mjs";\n','')
        .replace('  const storage = enabled && process.env.MEMBER_PROFILE_STORAGE_BACKEND === "disk"\n    ? new DiskProfileStorage(process.env.MEMBER_PROFILE_MEDIA_ROOT)\n    : enabled && secret && authURL ?', '  const storage = enabled && secret && authURL ?')
        .replace('new AccountDeletionService(repository,admin,emailDelivery,boundary().media.storage)','new AccountDeletionService(repository,admin,emailDelivery)');
    } else {
      candidate=candidate.replace('constructor(repository,admin,emailDelivery=null,storage=null) {this.repository=repository;this.admin=admin;this.emailDelivery=emailDelivery;this.storage=storage;}','constructor(repository,admin,emailDelivery=null) {this.repository=repository;this.admin=admin;this.emailDelivery=emailDelivery;}')
        .replace("bucket=this.storage??this.admin.storage.from('profile-media')","bucket=this.admin.storage.from('profile-media')");
    }
    if(candidate.replaceAll('\r\n','\n')!==live.replaceAll('\r\n','\n'))throw Error('OVERLAY_HAS_UNRELATED_CHANGES: '+filename);
  }
  await copyFile(path.join(root,filename),path.join(destination,filename));
}
const configFile=path.join(destination,'next.config.ts');
const config=await readFile(configFile,'utf8');
if(!config.includes('const config: NextConfig = {'))throw Error('CONFIG_MISMATCH');
await writeFile(configFile,config.replace('const config: NextConfig = {','const config: NextConfig = {\n  output: "standalone",').replace('cssChunking: "graph"','cssChunking: process.env.INFIRALS_BUILD_WEBPACK === "yes" ? true : "graph"'));
const report={deployment:'dpl_9ztEqmhgtjs17LVzGziwdvSHoP23',sourceFilesVerified:manifest.length,overlays,configuration:'standalone',destination,createdAt:new Date().toISOString(),deployed:false};
await writeFile(path.join(evidence,'candidate.json'),JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify(report));
