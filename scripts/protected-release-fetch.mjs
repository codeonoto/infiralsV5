// Verification only: delegate deployment authentication to the supported Vercel CLI.
import fs from 'node:fs/promises';
import path from 'node:path';
import {spawnSync} from 'node:child_process';
import {randomUUID} from 'node:crypto';
export async function protectedReleaseFetch(url,options={}) {
 const target=new URL(url),cli=process.env.VERCEL_CLI_PATH;
 if(!cli||!/^infirals-v5-[a-z0-9]+-onotos-projects\.vercel\.app$/.test(target.hostname)||target.protocol!=='https:')throw Error('Expected explicit CLI and deployment');
 const dir=path.resolve('output/qa/protected-release');await fs.mkdir(dir,{recursive:true});const prefix=path.join(dir,randomUUID());
 const headers=new Headers(options.headers),lines=['silent','show-error','max-time = 30','request = '+JSON.stringify(options.method??'GET'),'dump-header = '+JSON.stringify(prefix+'.headers'),'output = '+JSON.stringify(prefix+'.body')];
 for(const [key,value] of headers)lines.push('header = '+JSON.stringify(key+': '+value));
 if(options.body){await fs.writeFile(prefix+'.request',options.body,{mode:0o600});lines.push('data-binary = '+JSON.stringify('@'+prefix+'.request'));}
 await fs.writeFile(prefix+'.curl',lines.join('\n')+'\n',{mode:0o600});
 const result=spawnSync(process.execPath,[cli,'curl',target.pathname+target.search,'--deployment',target.origin,'--scope','team_427sUU7vyQ0wIp50XuszHCXv','--','--config',prefix+'.curl'],{encoding:'utf8',timeout:60000});
 if(result.status!==0)throw Error('Authenticated Vercel request failed for '+target.pathname);
 const raw=await fs.readFile(prefix+'.headers','utf8'),block=raw.split(/\r?\n\r?\n/).filter(s=>/^HTTP\//.test(s)).at(-1);if(!block)throw Error('No HTTP status');
 const parts=block.split(/\r?\n/),status=Number(parts.shift().match(/^HTTP\/\S+\s+(\d+)/)[1]),responseHeaders=new Headers();
 for(const line of parts){const colon=line.indexOf(':');if(colon>0)responseHeaders.append(line.slice(0,colon),line.slice(colon+1).trim());}
 return new Response(await fs.readFile(prefix+'.body'),{status,headers:responseHeaders});
}
