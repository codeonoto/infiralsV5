-- P7 capacity preparation. No backfill, data deletion or release enable.
-- Staging reserves the maximum output size. After verified upload/finalize,
-- charge actual normalized bytes; failed/unconfirmed objects remain reserved.
begin;
alter function member_profile.finalize_asset(uuid,bigint,integer,integer,integer,integer,integer,boolean,uuid)
  rename to finalize_asset_before_actual_charge;
create function member_profile.finalize_asset(aid uuid,bytes bigint,w integer,h integer,input_width integer,input_height integer,frames integer,moderation_approved boolean,k uuid)
returns jsonb language plpgsql security definer set search_path='' as $$
declare result jsonb; u uuid:=member_profile.require_member(); begin
  result:=member_profile.finalize_asset_before_actual_charge(aid,bytes,w,h,input_width,input_height,frames,moderation_approved,k);
  -- Existing finalize owns validation, membership, owner lock and replay checks.
  -- The server calls it only after private Storage acknowledges upload success.
  -- Replay uses the persisted output, never caller-supplied bytes for accounting.
  update member_profile.assets set reserved_bytes=output_bytes
    where id=aid and owner_id=u and status='ready' and output_bytes>0 and reserved_bytes>output_bytes;
  return result;
end $$;
revoke all on function member_profile.finalize_asset_before_actual_charge(uuid,bigint,integer,integer,integer,integer,integer,boolean,uuid),member_profile.finalize_asset(uuid,bigint,integer,integer,integer,integer,integer,boolean,uuid) from public,anon,authenticated,service_role;
grant execute on function member_profile.finalize_asset(uuid,bigint,integer,integer,integer,integer,integer,boolean,uuid) to service_role;
commit;
