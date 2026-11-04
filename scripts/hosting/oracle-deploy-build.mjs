// Runs as the isolated build user. Its JSON input must contain public names only.
import {readFileSync,writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
import {publicBuildConfig,buildCommandPlan,productionNextConfig,shaPattern} from './oracle-deploy-lib.mjs';
const [release,sha]=process.argv.slice(2);
if(!shaPattern.test(sha)||!release?.startsWith('/srv/infirals-build/releases/'))throw Error('BUILD_TARGET_INVALID');
const env={PATH:'/usr/local/bin:/usr/bin:/bin',HOME:'/srv/infirals-build/home',LANG:'C.UTF-8',...publicBuildConfig(JSON.parse(readFileSync('/etc/infirals/build-public.json','utf8')),sha),NODE_OPTIONS:'--max-old-space-size=2048'};
const filename=release+'/next.config.ts';
const config=readFileSync(filename,'utf8');
// The same verified commit identifier is embedded in both client and server.
// Next 16 otherwise uses a constant BUILD_ID when deploymentId is configured;
// manifest paths must differ between commits in the shared retained static store.
writeFileSync(filename,productionNextConfig(config,sha));
// NODE_ENV stays production for Next. Install the developer tools explicitly;
// npm otherwise omits them under this environment before lint/typecheck/build.
for(const command of buildCommandPlan(process.execPath)) {
  const result=spawnSync(command[0],command[1],{cwd:release,env,stdio:'inherit'});
  if(result.status!==0)throw Error('BUILD_CHECK_FAILED: '+command[0]+' '+command[1].join(' '));
}
