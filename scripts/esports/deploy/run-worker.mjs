import { readFileSync, realpathSync, lstatSync } from 'node:fs';
import { spawn } from 'node:child_process';

// This root-owned launcher selects a separately packaged worker, independent of app slots.
function trusted(file, directory = false) {
  const stat=lstatSync(file);
  if (stat.uid!==0 || stat.isSymbolicLink() || (stat.mode & 0o022) || (directory ? !stat.isDirectory() : !stat.isFile())) throw Error('WORKER_PATH_UNTRUSTED');
}
const selection='/etc/infirals/esports-worker.json'; trusted(selection);
const {release}=JSON.parse(readFileSync(selection,'utf8'));
if(typeof release!=='string'||!/^\/srv\/infirals\/workers\/esports\/releases\/[a-zA-Z0-9-]+$/.test(release)||realpathSync(release)!==release) throw Error('WORKER_RELEASE_INVALID');
let parent='';for(const part of release.split('/').filter(Boolean)){parent+='/'+part;trusted(parent,true);}
const entry=release+'/scripts/esports/automation-worker.mjs';trusted(entry);
const production=JSON.parse(readFileSync('/etc/infirals/production.json','utf8')), env={...process.env};
for(const name of ['ESPORTS_STUDIO_DATABASE_URL','ESPORTS_STUDIO_DATABASE_CA_PEM','ESPORTS_STUDIO_DATABASE_CA_FILE']) if(typeof production[name]==='string')env[name]=production[name];
env.ESPORTS_AUTOMATION_DB='/srv/infirals/shared/esports-automation/state.sqlite';
const child=spawn(process.execPath,[entry,'--seed-sources','--max-sources','25','--max-jobs','2','--max-pages','3'],{cwd:release,env,stdio:'inherit'});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>child.kill(signal));
child.once('error',()=>{console.error('Esports worker could not start.');process.exitCode=1;});
child.once('exit',(code,signal)=>{process.exitCode=signal?1:code??1;});
