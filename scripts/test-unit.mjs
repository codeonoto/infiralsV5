import {readdirSync} from 'node:fs';
import {spawnSync} from 'node:child_process';
const files=readdirSync('tests').filter(file=>file.endsWith('.test.mjs')).map(file=>'tests/'+file);
const client=['tests/motion-preference.test.mjs'];
let failed=false;
for(const [conditions,group] of [[[],client],[['--conditions=react-server'],files.filter(file=>!client.includes(file))]]) {
  const result=spawnSync(process.execPath,[...conditions,'--import','./tests/register-typescript.mjs','--test',...group],{stdio:'inherit'});
  if(result.status!==0)failed=true;
}
process.exitCode=failed?1:0;
