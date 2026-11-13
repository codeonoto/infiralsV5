import { mkdirSync, readFileSync, copyFileSync, writeFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { createHash } from 'node:crypto';

// An explicit allowlist keeps private configuration, local databases and unrelated tools out.
const files = [
  'scripts/esports/automation-worker.mjs', 'scripts/esports/source-worker.mjs',
  ...['automation-model','automation-store','automation-legacy','automation-lifecycle','source-adapters','source-data','studio-repository','studio-permissions','public-snapshot-cache'].map(n => `src/lib/esports/${n}.mjs`),
];
const root = resolve('output/esports-worker'); mkdirSync(root,{recursive:true});
const lock = JSON.parse(readFileSync('package-lock.json','utf8')), dependencies = {};
for (const name of ['acorn','htmlparser2','pg','turbo-stream']) dependencies[name] = lock.packages['node_modules/'+name].version;
writeFileSync(resolve(root,'package.json'),JSON.stringify({name:'infirals-esports-worker',version:'1.0.0',private:true,type:'module',engines:{node:'>=24.5'},dependencies},null,2)+'\n');
const hashes = {};
for (const file of files) { const destination=resolve(root,file);mkdirSync(dirname(destination),{recursive:true});copyFileSync(file,destination);hashes[file]=createHash('sha256').update(readFileSync(file)).digest('hex'); }
writeFileSync(resolve(root,'manifest.json'),JSON.stringify({createdAt:new Date().toISOString(),files:hashes},null,2)+'\n');
console.log(JSON.stringify({package:root,files:files.length,configurationIncluded:false}));
