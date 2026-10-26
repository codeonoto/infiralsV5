import {readFileSync} from 'node:fs';
import {spawn} from 'node:child_process';
const config=JSON.parse(readFileSync(process.env.INFIRALS_CONFIG_FILE||'/etc/infirals/staging.json','utf8'));
const mode=process.argv[2];
if(!['build','start'].includes(mode))throw Error('Expected build or start');
const child=spawn(mode==='build'?'npm':'node',mode==='build'?['run','build','--','--webpack']:['.next/standalone/server.js'],{cwd:'/srv/infirals/releases/migration-20261026',env:{...process.env,...config},stdio:'inherit'});
for(const signal of ['SIGTERM','SIGINT'])process.on(signal,()=>child.kill(signal));
child.on('exit',code=>{process.exitCode=code??1;});
