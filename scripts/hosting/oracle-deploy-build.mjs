// Runs as the isolated build user. Its JSON input must contain public names only.
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {publicBuildConfig,shaPattern} from './oracle-deploy-lib.mjs';
const [release,sha]=process.argv.slice(2);
if(!shaPattern.test(sha)||!release?.startsWith('/srv/infirals-build/releases/'))throw Error('BUILD_TARGET_INVALID');
const env={PATH:'/usr/local/bin:/usr/bin:/bin',HOME:'/srv/infirals-build/home',LANG:'C.UTF-8',...publicBuildConfig(JSON.parse(readFileSync('/etc/infirals/build-public.json','utf8')),sha)};
const filename=release+'/next.config.ts';
const config=readFileSync(filename,'utf8');
if(!/output:\s*["']standalone["']/.test(config))throw Error('STANDALONE_CONFIG_REQUIRED');
if(!config.includes('const config: NextConfig = {'))throw Error('NEXT_CONFIG_FORMAT_UNRECOGNIZED');
// The same verified commit identifier is embedded in both client and server.
if(!config.includes('deploymentId: process.env.DEPLOYMENT_VERSION')) {
  if(/\bdeploymentId\s*:/.test(config))throw Error('DEPLOYMENT_ID_CONFIG_CONFLICT');
  writeFileSync(filename,config.replace('const config: NextConfig = {','const config: NextConfig = {\n  deploymentId: process.env.DEPLOYMENT_VERSION,'));
}
for(const command of [['npm',['ci','--no-audit','--no-fund']],['npm',['run','lint']],['npm',['run','typecheck']],[process.execPath,['--conditions=react-server','--test','tests/profile-disk-storage.test.mjs']],['npm',['run','build','--','--webpack']]]) {
  const result=spawnSync(command[0],command[1],{cwd:release,env,stdio:'inherit'});
  if(result.status!==0)throw Error('BUILD_CHECK_FAILED: '+command[0]+' '+command[1].join(' '));
}
