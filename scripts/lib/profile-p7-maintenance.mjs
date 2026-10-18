// P7 operator rehearsal: remote targets are dry-run only; deletion is loopback-only.
const loopback=value=>{try{return ['127.0.0.1','localhost','[::1]'].includes(new URL(value).hostname);}catch{return false;}};
export async function maintenanceCycle({pool,storage,storageOrigin,allowIsolatedCleanup=false,operationRole='service_role'}) {
  if(!['service_role','member_profile_maintenance'].includes(operationRole))throw new Error('OPERATION_ROLE_INVALID');
  const database=pool.options.connectionString;
  if(allowIsolatedCleanup&&(!loopback(database)||!loopback(storageOrigin)))throw new Error('LIVE_CLEANUP_NOT_AUTHORIZED');
  if((pool.options.max??10)<2)throw new Error('POOL_NEEDS_TWO_CONNECTIONS');
  const call=async(sql,args=[],readOnly=false)=>{
    const client=await pool.connect();try {
      await client.query(readOnly?'begin read only':'begin isolation level read committed');await client.query('set local role '+operationRole);
      const rows=(await client.query(sql,args)).rows;await client.query('commit');return rows;
    }catch(error){await client.query('rollback').catch(()=>{});throw error;}finally{client.release();}
  };
  const state=async()=> {
    const row=(await call('select enabled,maintenance_enabled,cleanup_batch from member_profile.release_settings',[],true))[0];
    if(!row)throw new Error('MAINTENANCE_STATE_UNAVAILABLE');
    return row;
  };
  const report={mode:allowIsolatedCleanup?'isolated-cleanup':'dry-run',claimed:0,deleted:0,acknowledged:0,failed:0,candidates:0,held:false,busy:false,paused:false};
  const lock=await pool.connect();let locked=false;
  try {
    locked=(await lock.query("select pg_try_advisory_lock(hashtextextended('member-profile:p7-maintenance',0)) locked")).rows[0].locked;
    if(!locked){report.busy=true;return report;}
    const setting=await state();if(!setting.maintenance_enabled){report.held=true;return report;}
    if(!Number.isInteger(setting.cleanup_batch)||setting.cleanup_batch<1||setting.cleanup_batch>100)throw new Error('BATCH_UNCONFIGURED');
    const candidates=(await call('select id from member_profile.operator_cleanup_candidates()',[],true)).slice(0,Math.min(10,setting.cleanup_batch));report.candidates=candidates.length;
    if(!allowIsolatedCleanup)return report;
    for(const {id} of candidates) {
      if(!(await state()).maintenance_enabled){report.paused=true;break;}
      try {
        const key=(await call('select member_profile.operator_claim_cleanup($1) result',[id]))[0].result;
        if(!key)continue;report.claimed++;
        if(!/^[0-9a-f-]{36}\/[0-9a-f-]{36}\.webp$/i.test(key)||key.split('/')[1]!==id+'.webp')throw new Error('OBJECT_KEY_INVALID');
        // Claim status plus the owner lock prevents a racing Save reattaching it.
        if(!(await state()).maintenance_enabled){report.paused=true;break;}
        const removed=await storage.remove([key]);if(removed.error)throw new Error('OBJECT_REMOVE_FAILED');report.deleted++;
        const info=await storage.info(key);
        if(!info.error||String(info.error.statusCode)!=='404')throw new Error('OBJECT_ABSENCE_UNPROVED');
        if(!(await state()).maintenance_enabled){report.paused=true;break;}
        const ack=(await call('select member_profile.operator_ack_cleanup($1) result',[id]))[0].result;
        if(ack)report.acknowledged++;else report.failed++;
      }catch{report.failed++;} // Count only; no member identifiers, object keys or provider diagnostics.
    }
    return report;
  }finally {
    if(locked)await lock.query("select pg_advisory_unlock(hashtextextended('member-profile:p7-maintenance',0))").catch(()=>{});
    lock.release();
  }
}
