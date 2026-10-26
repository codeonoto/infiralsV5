import 'server-only';

export class AccountDeletionService {
 /** @param {import('../member-profile/repository.mjs').Repository} repository @param {import('@supabase/supabase-js').SupabaseClient} admin @param {{run:()=>Promise<unknown>}|null} emailDelivery */
 constructor(repository,admin,emailDelivery=null,storage=null) {this.repository=repository;this.admin=admin;this.emailDelivery=emailDelivery;this.storage=storage;}
 async deliverEmails() {try{return await this.emailDelivery?.run();}catch{return {retry:1};}}
 async call(subject,name,args=[]) {
  const allowed=['account_deletion_status','schedule_account_deletion','cancel_account_deletion','expedite_account_deletion','account_deletion_assets','retry_account_deletion'];
  if (!allowed.includes(name)) throw Error('FORBIDDEN');
  return this.repository.transaction(subject,'service_role',async db=>(await db.query(`select member_profile.${name}(${args.map((_,i)=>'$'+(i+1)).join(',')}) value`,args)).rows[0].value,'read committed');
 }
 async status(subject,sessionId) {
  const valid=await this.repository.transaction(subject,'service_role',async db=>(await db.query('select member_profile.verify_session($1) valid',[sessionId])).rows[0].valid);
  if (!valid) throw Error('SESSION_EXPIRED');
  const status=await this.call(subject,'account_deletion_status');
  if (!status.pending) await this.repository.transaction(subject,'service_role',db=>this.repository.member(db));
  return status;
 }
 async schedule(subject) {const result=await this.repository.lifecycleLock(subject,()=>this.call(subject,'schedule_account_deletion'));await this.deliverEmails();return result;}
 async cancel(subject) {const result=await this.repository.lifecycleLock(subject,()=>this.call(subject,'cancel_account_deletion'));await this.deliverEmails();return result;}
 async expedite(subject) {return this.repository.lifecycleLock(subject,()=>this.call(subject,'expedite_account_deletion'));}
 /** @param {string|null} onlyOwner */
 async run(onlyOwner=null) {
  const claims=await this.repository.transaction(null,'service_role',async db=>(await db.query('select * from member_profile.claim_account_deletions($1)',[onlyOwner])).rows,'read committed');
  let deleted=0,retry=0;
  for (const claim of claims) {
   try {
    await this.repository.lifecycleLock(claim.owner_id,async()=>{
     const subject=claim.owner_id,token=claim.lease_token;
     const keys=await this.call(subject,'account_deletion_assets',[token]);
     const validKey=key=>typeof key==='string' && key.startsWith(subject+'/') && /^[0-9a-f-]{36}\.webp$/i.test(key.slice(subject.length+1));
     if (!Array.isArray(keys) || keys.some(key=>!validKey(key))) throw Error('INVALID_MANIFEST');
     const all=new Set(keys),bucket=this.storage??this.admin.storage.from('profile-media');
     // Include orphaned objects in this owner's exact flat folder, without touching peers.
     for(let offset=0;;offset+=1000) {
      if(offset>=10000) throw Error('MANIFEST_LIMIT');
      const listed=await bucket.list(subject,{limit:1000,offset,sortBy:{column:'name',order:'asc'}});
      if(listed.error || !Array.isArray(listed.data)) throw Error('STORAGE_UNAVAILABLE');
      for(const file of listed.data) {const key=subject+'/'+file.name;if(!validKey(key))throw Error('INVALID_MANIFEST');all.add(key);}
      if(listed.data.length<1000)break;
     }
     const paths=[...all];
     for(let offset=0;offset<paths.length;offset+=100) {
      await this.call(subject,'account_deletion_assets',[token]);
      const removed=await bucket.remove(paths.slice(offset,offset+100));
      if(removed.error)throw Error('STORAGE_UNAVAILABLE');
     }
     await this.call(subject,'account_deletion_assets',[token]);
     const result=await this.admin.auth.admin.deleteUser(subject,false);
     if(result.error)throw Error('AUTH_UNAVAILABLE');
     deleted++;
    });
   } catch {
    retry++;
    await this.call(claim.owner_id,'retry_account_deletion',[claim.lease_token]).catch(()=>{});
   }
  }
  await this.deliverEmails();
  return {deleted,retry};
 }
}
