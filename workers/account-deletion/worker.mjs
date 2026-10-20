// Separate from profile-media maintenance. Only the existing account-deletion
// endpoint decides whether a user-confirmed deletion request is due.
export async function invokeAccountDeletion(env,fetcher=fetch) {
  if(env.ACCOUNT_DELETION_SCHEDULE_ENABLED!=='true')return {status:'disabled'};
  if(typeof env.ACCOUNT_DELETION_WORKER_SECRET!=='string'||env.ACCOUNT_DELETION_WORKER_SECRET.length<32)throw Error('SCHEDULER_NOT_CONFIGURED');
  const response=await fetcher('https://infirals.in/api/account/deletion/worker',{
    method:'POST',headers:{Authorization:`Bearer ${env.ACCOUNT_DELETION_WORKER_SECRET}`},
    redirect:'error',signal:AbortSignal.timeout(50000),
  });
  if(!response.ok)throw Error('DELETION_ENDPOINT_UNAVAILABLE');
  const size=Number(response.headers.get('content-length'));
  if(size>1024)throw Error('INVALID_DELETION_RESULT');
  const reader=response.body?.getReader();
  if(!reader)throw Error('INVALID_DELETION_RESULT');
  let bytes=new Uint8Array();
  for(;;){const {done,value}=await reader.read();if(done)break;if(bytes.length+value.length>1024){await reader.cancel();throw Error('INVALID_DELETION_RESULT');}const next=new Uint8Array(bytes.length+value.length);next.set(bytes);next.set(value,bytes.length);bytes=next;}
  let result;try{result=JSON.parse(new TextDecoder().decode(bytes));}catch{throw Error('INVALID_DELETION_RESULT');}
  if(!Number.isSafeInteger(result.deleted)||result.deleted<0||result.deleted>5||!Number.isSafeInteger(result.retry)||result.retry<0||result.retry>5)throw Error('INVALID_DELETION_RESULT');
  return {status:result.retry?'retry_required':'completed',deleted:result.deleted,retry:result.retry};
}
const worker = {
  async fetch(){return new Response('Not found',{status:404});},
  async scheduled(_event,env){
    try{const result=await invokeAccountDeletion(env);console.log(JSON.stringify({event:'account_deletion_schedule',...result}));if(result.status==='retry_required')throw Error('DELETION_RETRY_REQUIRED');}
    catch{console.error(JSON.stringify({event:'account_deletion_schedule',status:'failed'}));throw Error('ACCOUNT_DELETION_SCHEDULE_FAILED');}
  },
};
export default worker;
