import fs from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {DomUtils,parseDocument} from 'htmlparser2';
import path from 'node:path';
import {editorialLoader} from './content-c3-review.mjs';
import {readSitemapUrls} from './seo/read-sitemap.mjs';
const fetch=process.env.CONTENT_RELEASE_PROTECTED==='true'
 ? (await import('./protected-release-fetch.mjs')).protectedReleaseFetch
 : globalThis.fetch;
const base=process.argv[2]??'http://127.0.0.1:3002';
const output=process.argv[3]??'output/http-smoke.json';
const load=editorialLoader(),{contentRecords}=load('@/content/editorial/records'),{publicContent}=load('@/lib/content/registry'),{blogPosts}=load('@/content/blog');
const checks=[];
function check(name,condition){checks.push({name,pass:Boolean(condition)});if(!condition)console.error('FAIL '+name);}
for(const path of [...new Set(['/', '/realms','/creators','/esports','/about','/privacy','/terms','/blog',...publicContent.paths,...blogPosts.map(p=>'/blog/'+p.slug)])]){
 const response=await fetch(base+path,{signal:AbortSignal.timeout(20000)});const text=await response.text();
 check(path+' status',response.status===200);
 check(path+' private DTO absent',!/["&](?:privateNotes|identityRef|permissionRef|fingerprint)["&]/.test(text));
 check(path+' no private artwork',!text.includes('/dev/content-c1/artwork/'));
 if(path.startsWith('/guides')||path.startsWith('/news'))check(path+' canonical',text.includes('https://infirals.in'+path+'"'));
 const article=contentRecords.find(r=>r.canonicalPath===path);
 if(article){check(path+' actions',text.includes('Was this article helpful?')&&text.includes('Share this post'));check(path+' H1',/<h1\b/.test(text));const sources=DomUtils.getElementById('sources',parseDocument(text));check(path+' disclosure',Boolean(sources&&DomUtils.textContent(sources).includes(article.evidence.disclosure.replaceAll('`',''))));check(path+' schema',text.includes('application/ld+json'));}
 if(path.startsWith('/blog/')){check(path+' actions',text.includes('Was this article helpful?')&&text.includes('Share this post'));check(path+' no lower author bio',!text.includes('About the author'));}
}
for(const path of ['/dev/content-c1','/dev/content-c1/review/G-MC-01','/dev/content-c1/artwork/cover-g-mc-01','/guides/minecraft/unknown','/news/esports/unknown']){
 const response=await fetch(base+path,{signal:AbortSignal.timeout(20000)});const body=await response.text();check(path+' private/unknown denied',response.status===404&&body==='');check(path+' noindex',response.headers.get('x-robots-tag')?.includes('noindex'));
}
for(const article of contentRecords){const response=await fetch(base+article.canonicalPath,{headers:{RSC:'1'},signal:AbortSignal.timeout(20000)});const body=await response.text();check(article.id+' RSC status',response.status===200);check(article.id+' RSC projection',!body.includes('privateNotes')&&!body.includes('permissionRef')&&!body.includes('identityRef')&&!body.includes('fingerprint'));}
const manifest=JSON.parse(await fs.readFile('docs/content/evidence/release-20261020/publication.json','utf8'));
for(const asset of manifest.assets){const response=await fetch(base+asset.publicPath,{signal:AbortSignal.timeout(20000)});const bytes=Buffer.from(await response.arrayBuffer());check(asset.publicPath+' bytes',response.status===200&&createHash('sha256').update(bytes).digest('hex')===asset.sha256);}
const sitemap=await readSitemapUrls(base,{request:fetch,origin:'https://infirals.in'});for(const path of publicContent.paths)check(path+' sitemap',sitemap.has('https://infirals.in'+path));
const unknown=await fetch(base+'/api/content-feedback/UNKNOWN');check('unknown feedback article denied',unknown.status===404);
const result={at:new Date().toISOString(),base,checks,passed:checks.filter(c=>c.pass).length,failed:checks.filter(c=>!c.pass).length,visualProof:false};await fs.mkdir(path.dirname(output),{recursive:true});await fs.writeFile(output,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify({passed:result.passed,failed:result.failed,base}));if(result.failed)process.exitCode=1;
