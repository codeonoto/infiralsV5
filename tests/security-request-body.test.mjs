import test from 'node:test';
import assert from 'node:assert/strict';
import {readRequestBytes,readRequestText} from '../src/lib/security/request-body.mjs';

function streamed(chunks,headers={}) {
  let cancelled=false,reads=0;
  const request=new Request('http://localhost/',{method:'POST',headers,duplex:'half',body:new ReadableStream({
    pull(controller){reads++;const chunk=chunks.shift();if(chunk)controller.enqueue(chunk);else controller.close();},
    cancel(){cancelled=true;},
  },{highWaterMark:0})});
  return {request,cancelled:()=>cancelled,reads:()=>reads};
}
test('chunked requests stop and cancel at the byte limit without consuming the remainder',async()=>{
  for(const headers of [{},{'content-length':'1'}]) {
    const f=streamed([new Uint8Array(4),new Uint8Array(4),new Uint8Array(100)],headers);
    await assert.rejects(readRequestBytes(f.request,7),{status:413});
    assert.equal(f.cancelled(),true);assert.equal(f.reads(),2);
  }
});
test('declared oversized requests are rejected before reading',async()=>{
  const f=streamed([new Uint8Array(20)],{'content-length':'20'});
  await assert.rejects(readRequestBytes(f.request,10),{status:413});
  assert.equal(f.cancelled(),true);assert.equal(f.reads(),0);
});
test('UTF-8 limits count bytes and preserve characters split across chunks',async()=>{
  const bytes=new TextEncoder().encode('é🙂');
  assert.equal(await readRequestText(streamed([bytes.slice(0,3),bytes.slice(3)]).request,6),'é🙂');
  await assert.rejects(readRequestText(streamed([bytes]).request,5),{status:413});
  await assert.rejects(readRequestText(streamed([new Uint8Array([255])]).request,5),{status:400});
});
test('bounded bodies can be parsed as multipart without trusting file MIME or length headers',async()=>{
  const data=new FormData();data.set('image',new Blob(['image bytes'],{type:'image/png'}),'test.png');
  const request=new Request('http://localhost/',{method:'POST',body:data});
  const bytes=await readRequestBytes(request,1024);
  const form=await new Request(request.url,{method:'POST',headers:{'content-type':request.headers.get('content-type')},body:bytes}).formData();
  assert.equal(await form.get('image').text(),'image bytes');
});
