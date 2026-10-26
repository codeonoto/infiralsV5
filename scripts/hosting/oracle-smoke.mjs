import https from 'node:https';
import {writeFileSync} from 'node:fs';
const routes=[['/',200],['/about',200],['/auth',200],['/news',200],['/guides',200],['/blog',200],['/privacy',200],['/u/sblock',200],['/account/profile/edit',307],['/api/member-profile',401],['/api/dev/profile-regions',404]];
async function request(route) {
  return new Promise((resolve,reject)=>{
    const req=https.request({hostname:'92.4.89.121',servername:'infirals.in',path:route,headers:{host:'infirals.in'},timeout:30000},res=>{
      let body='';res.setEncoding('utf8');res.on('data',part=>{if(body.length<2500000)body+=part;});res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}));
    });req.on('timeout',()=>req.destroy(Error('Request timeout')));req.on('error',reject);req.end();
  });
}
const results=[];
for(const [route,status] of routes) {
  const res=await request(route);
  const streamedAuthRedirect=route==='/account/profile/edit'&&res.status===200&&res.body.includes('NEXT_REDIRECT')&&res.body.includes('/auth');
  if(res.status!==status&&!streamedAuthRedirect)throw Error(`${route}: expected ${status}, got ${res.status}`);
  if(route==='/privacy'&&!res.body.includes('Oracle Cloud hosts the website'))throw Error('New hosting disclosure missing');
  if(route==='/'&&res.body.includes('/_vercel/insights/script.js'))throw Error('Vercel-only analytics script present');
  results.push({route,status:res.status});
}
writeFileSync('output/oracle-migration-20261026/oracle-smoke.json',JSON.stringify({checkedAt:new Date().toISOString(),tlsVerified:true,directOrigin:true,results},null,2));
console.log(JSON.stringify({checks:results.length,tlsVerified:true,results}));
