import 'server-only';
import {accountLifecycleEmail} from '../../../workers/email/account-lifecycle.mjs';

export class AccountEmailDelivery {
  constructor(repository,{key=process.env.RESEND_API_KEY,fetcher=fetch}={}) {this.repository=repository;this.key=key;this.fetcher=fetcher;}
  async run() {
    if(!this.key)return {accepted:0,retry:0,configured:false};
    const events=await this.repository.transaction(null,'service_role',async db=>(await db.query('select * from member_profile.claim_account_emails()')).rows,'read committed');
    let accepted=0,retry=0;
    for(const event of events) {
      let sent=false;
      try {
        const message=accountLifecycleEmail(event.kind,{dueAt:event.due_at});
        const response=await this.fetcher('https://api.resend.com/emails',{method:'POST',headers:{Authorization:`Bearer ${this.key}`,'Content-Type':'application/json','Idempotency-Key':`infirals-account-event-${event.id}`},body:JSON.stringify({from:'INFIRALS <updates@infirals.in>',reply_to:'help@infirals.in',to:[event.recipient],...message}),redirect:'error',signal:AbortSignal.timeout(12000)});
        sent=response.ok;
        await response.body?.cancel();
      } catch { /* The durable event remains retryable; no recipient or secret logs. */ }
      await this.repository.transaction(null,'service_role',db=>db.query('select member_profile.finish_account_email($1,$2,$3)',[event.id,event.lease_token,sent]),'read committed');
      if(sent)accepted++;else retry++;
    }
    return {accepted,retry,configured:true};
  }
}
