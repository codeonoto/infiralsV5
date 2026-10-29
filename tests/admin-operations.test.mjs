import test from 'node:test';
import assert from 'node:assert/strict';
import {projectOperations} from '../src/lib/admin/operations.ts';
import {localProductionProfile} from '../src/lib/member-profile/local-production-api.ts';
import {commitLanes} from '../src/lib/admin/commit-graph.ts';

test('commit graph draws only real parent relationships and preserves a merge lane',()=>{
  const graph=commitLanes([{sha:'merge',parents:['left','right']},{sha:'left',parents:['base']},{sha:'right',parents:['base']},{sha:'base',parents:['outside-window']}]);
  assert.notEqual(graph.nodes[1].lane,graph.nodes[2].lane);
  assert.deepEqual(graph.edges.map(e=>[e.from.sha,e.to.sha]),[['merge','left'],['merge','right'],['left','base'],['right','base']]);
});

test('operations projection removes internal counters and unexpected sensitive fields at every depth',async()=>{
  const raw={version:1,checkedAt:'2026-10-28T00:00:00Z',host:{memoryTotal:100,memoryUsed:50,diskTotal:100,diskFree:80,uptime:90,load:0,cores:2,cpuPercent:0,swapUsed:0},services:[{id:'site',name:'Website',kind:'service',state:'active',detail:'running',memoryBytes:30,cpuTotalNs:400,uptime:80,restarts:0,logs:[]}],history:[],deployment:{activeSlot:'green',sha:'a'.repeat(40),branch:'production',changedAt:null,lastResult:null,failedSha:null,releases:[],branches:[],commits:[]},traffic:{from:'',to:'',requests:0,uniqueClients:0,bytesSent:0,statuses:{},paths:[],hourly:[],devices:{},referrers:[],source:'Nginx access logs',windowHours:24},alerts:[],backupCheck:{checkedAt:null,status:null,issues:[]},media:{files:0,bytes:0},_cpu:{total:80}};
  const secret='SHOULD_NEVER_BE_SERIALIZED';
  for(const object of [raw,raw.host,raw.deployment,raw.services[0],raw.services[0].logs[0],raw.traffic,raw.media,raw.backupCheck])if(object)object.password=secret;
  raw.services[0].logs=Array.from({length:40},(_,i)=>({at:raw.checkedAt,message:`Line ${i}`,level:6,password:secret}));
  const value=projectOperations(raw),json=JSON.stringify(value);
  assert.equal(json.includes(secret),false);assert.equal('_cpu' in value,false);assert.equal('cpuTotalNs' in value.services[0],false);
  assert.equal(value.services[0].logs.length,18);assert.equal(value.services[0].logs[0].message,'Line 22');assert.equal(value.deployment.sha,raw.deployment.sha);
});

test('local production bridge enforces its environment and origin, forwards bearer and body without cookies',async()=>{
  const before={NODE_ENV:process.env.NODE_ENV,INFIRALS_LOCAL_PROFILE_API:process.env.INFIRALS_LOCAL_PROFILE_API},original=globalThis.fetch;
  try{
    process.env.NODE_ENV='production';process.env.INFIRALS_LOCAL_PROFILE_API='production';
    assert.equal(await localProductionProfile(new Request('http://localhost:3001/api/member-profile'),'me','token'),null);
    process.env.NODE_ENV='development';
    for(const origin of ['https://evil.example','not-a-url']){
      const r=await localProductionProfile(new Request('http://localhost:3001/api/member-profile',{method:'POST',headers:{origin}}),'me','token');assert.equal(r.status,403);
    }
    assert.equal((await localProductionProfile(new Request('https://evil.example/api/member-profile'),'me','token')).status,403);
    let called=0;
    globalThis.fetch=async(url,init)=>{called++;assert.equal(url.href,'https://infirals.in/api/member-profile/me?view=private');assert.equal(init.method,'PATCH');assert.equal(init.headers.get('authorization'),'Bearer local-session');assert.equal(init.headers.get('origin'),'https://infirals.in');assert.equal(init.headers.has('cookie'),false);assert.equal(new TextDecoder().decode(init.body),'{}');return Response.json({ok:true});};
    const response=await localProductionProfile(new Request('http://localhost:3001/api/member-profile?view=private',{method:'PATCH',headers:{origin:'http://localhost:3001','content-type':'application/json',cookie:'unrelated=private'},body:'{}'}),'me','local-session');
    assert.equal(called,1);assert.equal(response.status,200);assert.equal(response.headers.get('cache-control'),'private, no-store');assert.deepEqual(await response.json(),{ok:true});
  }finally{globalThis.fetch=original;for(const [key,value] of Object.entries(before))if(value===undefined)delete process.env[key];else process.env[key]=value;}
});
