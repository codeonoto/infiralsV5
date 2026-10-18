-- Upload admission already durably charges the daily upload/processing quotas.
-- Reserve once against that receipt; retain the legacy RPC's direct-call limits.
begin;
create or replace function member_profile.reserve_admitted_asset(kind text,mime text,input_size bigint,reservation bigint,k uuid,admission_key uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb; r jsonb; b member_profile.budgets; aid uuid:=gen_random_uuid(); admission member_profile.operations; begin
  if kind is null or kind not in ('avatar','character') or mime is null or input_size is null or reservation is null or reservation<=0
    or (kind='avatar' and (mime not in ('image/jpeg','image/png','image/webp') or input_size not between 1 and 10485760))
    or (kind='character' and (mime not in ('image/png','image/webp') or input_size not between 1 and 15728640)) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  perform member_profile.lock_member(u);
  body:=jsonb_build_object('kind',kind,'mime',mime,'inputBytes',input_size,'reservation',reservation,'admissionKey',admission_key);
  r:=member_profile.receipt(u,k,'admitted_asset',body); if r is not null then return r; end if;
  select * into admission from member_profile.operations where owner_id=u and request_key=admission_key for update;
  if not found or admission.operation<>'admission' or admission.input_hash<>sha256(convert_to(jsonb_build_object('category','upload_processing')::text,'UTF8'))
    or admission.result->>'admitted' is distinct from 'true' or admission.result ? 'reservationKey' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  -- The admission charge remains committed even if later reservation/processing fails.
  perform member_profile.consume(u,false); select * into b from member_profile.budgets where singleton for update;
  if b.storage_global_bytes is null or b.storage_per_member_bytes is null or b.staging_per_member is null or b.staging_ttl is null then raise exception 'LIMITS_UNCONFIGURED' using errcode='55000'; end if;
  if (select coalesce(sum(reserved_bytes),0) from member_profile.assets where status<>'deleted')+reservation>b.storage_global_bytes
    or (select coalesce(sum(reserved_bytes),0) from member_profile.assets where owner_id=u and status<>'deleted')+reservation>b.storage_per_member_bytes
    or (select count(*) from member_profile.assets where owner_id=u and status in ('staged','processing','ready') and attached_at is null)>=b.staging_per_member then raise exception 'RATE_LIMITED' using errcode='54000'; end if;
  insert into member_profile.assets(id,owner_id,kind,storage_key,reserved_bytes,input_mime,input_bytes,expires_at) values(aid,u,kind,u::text||'/'||aid::text||'.webp',reservation,mime,input_size,now()+b.staging_ttl);
  update member_profile.operations set result=result||jsonb_build_object('reservationKey',k) where owner_id=u and request_key=admission_key;
  return member_profile.finish(u,k,'admitted_asset',body,jsonb_build_object('assetId',aid,'status','staged'));
end $$;
revoke all on function member_profile.reserve_admitted_asset(text,text,bigint,bigint,uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function member_profile.reserve_admitted_asset(text,text,bigint,bigint,uuid,uuid) to service_role;
commit;
