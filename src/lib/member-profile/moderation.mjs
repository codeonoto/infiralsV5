import 'server-only';
import {ProfileError} from './errors.mjs';

// Only normalized static output is submitted. No member identity/DOB accompanies it.
// This classifier is not a CSAM detector or a complete human abuse-review system.
export function createModeration(key,policy,request=fetch) {
  if(!key || policy!=='reject-flagged-v1')return null;
  return async image=>{
    if(!Buffer.isBuffer(image)||!image.length||image.length>4194304)throw new ProfileError('IMAGE_INVALID');
    let response;
    try {
      response=await request('https://api.openai.com/v1/moderations',{
        method:'POST',headers:{Authorization:'Bearer '+key,'Content-Type':'application/json'},
        body:JSON.stringify({model:'omni-moderation-latest',input:[{type:'image_url',image_url:{url:'data:image/webp;base64,'+image.toString('base64')}}]}),
        signal:AbortSignal.timeout(8000),
      });
    }catch{throw new ProfileError('SERVICE_UNAVAILABLE');}
    if(response.status===429)throw new ProfileError('RATE_LIMITED');
    if(!response.ok||!response.body)throw new ProfileError('SERVICE_UNAVAILABLE');
    const reader=response.body.getReader();const chunks=[];let bytes=0;
    try{while(true){const part=await reader.read();if(part.done)break;bytes+=part.value.byteLength;if(bytes>65536){await reader.cancel();throw new ProfileError('SERVICE_UNAVAILABLE');}chunks.push(Buffer.from(part.value));}}
    catch{throw new ProfileError('SERVICE_UNAVAILABLE');}finally{reader.releaseLock();}
    let body;try{body=JSON.parse(Buffer.concat(chunks).toString('utf8'));}catch{throw new ProfileError('SERVICE_UNAVAILABLE');}
    const result=body.results?.[0];
    if(typeof body.model!=='string'||!body.model.startsWith('omni-moderation-')||body.results?.length!==1||typeof result?.flagged!=='boolean'||!result.categories||!Object.keys(result.categories).length||Object.values(result.categories).some(value=>typeof value!=='boolean'))throw new ProfileError('SERVICE_UNAVAILABLE');
    // Any returned flagged category rejects the upload. Ambiguous/unavailable results never approve.
    return result.flagged===false&&!Object.values(result.categories).some(Boolean);
  };
}
