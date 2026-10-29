import {spawn} from 'node:child_process';
import nextEnv from '@next/env';
nextEnv.loadEnvConfig(process.cwd());
if((process.argv.includes('--webpack')||process.env.INFIRALS_DEV_COMPILER==='webpack')&&!process.argv.includes('--turbopack')){
  process.env.INFIRALS_BUILD_WEBPACK='yes';
  if(!process.argv.includes('--webpack'))process.argv.push('--webpack');
}
if(process.env.INFIRALS_LOCAL_BACKEND==='oracle'){
  await import('./dev-oracle.mjs');
}else{
  const child=spawn(process.execPath,['node_modules/next/dist/bin/next','dev',...(process.argv.includes('--webpack')?[]:['--turbopack']),'--hostname','127.0.0.1','--port','3001',...process.argv.slice(2)],{stdio:'inherit',windowsHide:true});
  for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>child.kill());
  child.once('exit',code=>{process.exitCode=code??0;});
}
