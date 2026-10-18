-- P7 additive operations. Defaults HOLD traffic and maintenance until configured.
-- Original onboarding/P2/P3 artifacts are unchanged. Never rerun onboarding.
begin;
create table member_profile.release_settings (
  singleton boolean primary key default true check(singleton),
  enabled boolean not null default false,
  maintenance_enabled boolean not null default false,
  public_requests_hour bigint check(public_requests_hour>0),
  egress_bytes_month bigint check(egress_bytes_month>0),
  processing_global_hour bigint check(processing_global_hour>0),
  private_data_bytes bigint check(private_data_bytes>0),
  receipt_bytes bigint check(receipt_bytes>0),
  cleanup_batch integer check(cleanup_batch between 1 and 100)
);
insert into member_profile.release_settings(singleton) values(true);
create table member_profile.release_counters (
  kind text not null,window_start timestamptz not null,used bigint not null check(used>=0),primary key(kind,window_start)
);
alter table member_profile.release_settings enable row level security;
alter table member_profile.release_counters enable row level security;
revoke all on member_profile.release_settings,member_profile.release_counters from public,anon,authenticated;
grant all on member_profile.release_settings,member_profile.release_counters to service_role;

create function member_profile.consume_release(kind text,quantity bigint default 1) returns void
language plpgsql security definer set search_path='' as $$
declare b member_profile.release_settings; cap bigint; w timestamptz; n bigint; begin
  -- All global quotas use the original budget lock first, avoiding inverse lock order.
  perform 1 from member_profile.budgets where singleton for update;
  select * into b from member_profile.release_settings where singleton for update;
  if not b.enabled then raise exception 'UNAVAILABLE' using errcode='42501'; end if;
  if quantity is null or quantity<1 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  if kind='public' then cap:=b.public_requests_hour;w:=date_trunc('hour',now());
  elsif kind='egress' then cap:=b.egress_bytes_month;w:=date_trunc('month',now() at time zone 'UTC') at time zone 'UTC';
  elsif kind='processing' then cap:=b.processing_global_hour;w:=date_trunc('hour',now());
  else raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  if cap is null then raise exception 'LIMITS_UNCONFIGURED' using errcode='55000'; end if;
  insert into member_profile.release_counters values(kind,w,quantity)
    on conflict on constraint release_counters_pkey do update set used=member_profile.release_counters.used+excluded.used returning used into n;
  if n>cap then raise exception 'RATE_LIMITED' using errcode='54000'; end if;
end $$;

-- Preserve durable replay receipts. Capacity is bounded; there is no silent pruning
-- that could allow an old request key to become a new mutation.
create function member_profile.track_private_bytes() returns trigger language plpgsql security definer set search_path='' as $$
declare delta bigint; b member_profile.release_settings; n bigint; kind text; cap bigint; begin
  perform 1 from member_profile.budgets where singleton for update;
  select * into b from member_profile.release_settings where singleton;
  delta:=case when tg_op='DELETE' then -pg_column_size(old) when tg_op='UPDATE' then pg_column_size(new)-pg_column_size(old) else pg_column_size(new) end;
  if delta>0 and b.private_data_bytes is null then raise exception 'LIMITS_UNCONFIGURED' using errcode='55000'; end if;
  insert into member_profile.release_counters values('private-bytes','1970-01-01 00:00:00+00',greatest(delta,0))
    on conflict on constraint release_counters_pkey do update set used=greatest(0,member_profile.release_counters.used+delta) returning used into n;
  if delta>0 and n>b.private_data_bytes then raise exception 'RATE_LIMITED' using errcode='54000'; end if;
  if tg_table_name in ('operations','http_receipts') then
    kind:='receipt-bytes';cap:=b.receipt_bytes;
    if delta>0 and cap is null then raise exception 'LIMITS_UNCONFIGURED' using errcode='55000'; end if;
    insert into member_profile.release_counters values(kind,'1970-01-01 00:00:00+00',greatest(delta,0))
      on conflict on constraint release_counters_pkey do update set used=greatest(0,member_profile.release_counters.used+delta) returning used into n;
    if delta>0 and n>cap then raise exception 'RATE_LIMITED' using errcode='54000'; end if;
  end if;
  if tg_op='DELETE' then return old; else return new; end if;
end $$;
do $$ declare t text; total bigint:=0; receipts bigint:=0; bytes bigint; begin
  foreach t in array array['state','content','preferences','library','favourites','assets','attachments','operations','http_receipts','proofs','relationships','blocks','groups','group_members','overviews'] loop
    execute format('select coalesce(sum(pg_column_size(x)),0) from member_profile.%I x',t) into bytes;
    total:=total+bytes;if t in ('operations','http_receipts') then receipts:=receipts+bytes;end if;
    execute format('create trigger p7_track_bytes before insert or update or delete on member_profile.%I for each row execute function member_profile.track_private_bytes()',t);
  end loop;
  insert into member_profile.release_counters values('private-bytes','1970-01-01 00:00:00+00',total),('receipt-bytes','1970-01-01 00:00:00+00',receipts);
end $$;
-- Permanent username reservations are deliberately excluded: their creation is
-- part of existing onboarding even while profiles/budgets are disabled.

-- Keep previous implementations internal and non-callable, then add release gates.
alter function member_profile.require_member() rename to require_member_before_p7;
create function member_profile.require_member() returns uuid language plpgsql security definer set search_path='' as $$
begin
  if not coalesce((select enabled from member_profile.release_settings where singleton),false) then raise exception 'UNAVAILABLE' using errcode='42501'; end if;
  return member_profile.require_member_before_p7();
end $$;

alter function member_profile.normalize_profile(jsonb,uuid,boolean) rename to normalize_profile_before_p7;
create function member_profile.normalize_profile(v jsonb,u uuid,check_refs boolean default true) returns jsonb language plpgsql set search_path='' as $$
declare p jsonb; d date; today date:=(now() at time zone 'UTC')::date; years integer; begin
  p:=member_profile.normalize_profile_before_p7(v,u,check_refs);d:=(p->>'dob')::date;
  years:=extract(year from today)::integer-extract(year from d)::integer-case when to_char(today,'MM-DD')<to_char(d,'MM-DD') then 1 else 0 end;
  if years<14 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  return p;
end $$;

alter function public.get_member_overview(text) rename to get_member_overview_before_p7;
-- The P2 body qualified its argument with its original function name. Preserve
-- that explicit PL/pgSQL label after renaming, rather than changing projection rules.
do $$ declare definition text; begin
  definition:=pg_get_functiondef('public.get_member_overview_before_p7(text)'::regprocedure);
  definition:=replace(definition,'get_member_overview.username','get_member_overview_before_p7.username');
  execute definition;
end $$;
create function public.get_member_overview(username text) returns jsonb language plpgsql security definer set search_path='' as $$
begin
  if not coalesce((select enabled from member_profile.release_settings where singleton),false) then return null; end if;
  perform member_profile.consume_release('public');
  return public.get_member_overview_before_p7(username);
end $$;
revoke all on function public.get_member_overview_before_p7(text),public.get_member_overview(text) from public,anon,authenticated,service_role;
grant execute on function public.get_member_overview(text) to anon,authenticated,service_role;

alter function member_profile.authorize_media(uuid) rename to authorize_media_before_p7;
create function member_profile.authorize_media(aid uuid) returns text language plpgsql security definer set search_path='' as $$
declare key text; bytes bigint; begin
  if not coalesce((select enabled from member_profile.release_settings where singleton),false) then return null; end if;
  key:=member_profile.authorize_media_before_p7(aid);if key is null then return null; end if;
  select output_bytes into bytes from member_profile.assets where id=aid;
  perform member_profile.consume_release('egress',bytes);
  -- Reservation remains charged if a subsequent Storage/network operation fails.
  return key;
end $$;

alter function member_profile.admit_attempt(text,uuid) rename to admit_attempt_before_p7;
create function member_profile.admit_attempt(category text,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); old boolean; begin
  perform member_profile.lock_member(u);
  select exists(select 1 from member_profile.operations where owner_id=u and request_key=k) into old;
  if category='upload_processing' and not old then perform member_profile.consume_release('processing'); end if;
  return member_profile.admit_attempt_before_p7(category,k);
end $$;

-- Operator cleanup can process inactive/banned owners, without impersonating them.
-- It takes the same account row lock as Save and never claims attached media.
create function member_profile.operator_cleanup_candidates() returns table(id uuid) language plpgsql security definer set search_path='' as $$
declare b member_profile.release_settings; begin
  select * into b from member_profile.release_settings where singleton;
  if not b.maintenance_enabled or b.cleanup_batch is null then raise exception 'LIMITS_UNCONFIGURED' using errcode='55000'; end if;
  return query select a.id from member_profile.assets a where a.status<>'deleted'
    and (a.cleanup_after is not null or a.expires_at<=now())
    and not exists(select 1 from member_profile.attachments at where at.asset_id=a.id)
    order by (a.status='delete_pending') desc,a.cleanup_after nulls last,a.staged_at limit b.cleanup_batch;
end $$;
create function member_profile.operator_claim_cleanup(aid uuid) returns text language plpgsql security definer set search_path='' as $$
declare u uuid; a member_profile.assets; begin
  if not coalesce((select maintenance_enabled from member_profile.release_settings where singleton),false) then raise exception 'UNAVAILABLE' using errcode='42501'; end if;
  select owner_id into u from member_profile.assets where id=aid;
  if u is null then return null; end if;
  perform 1 from public.account_profiles where user_id=u for update;
  select * into a from member_profile.assets where id=aid for update;
  if a.status='deleted' or exists(select 1 from member_profile.attachments where asset_id=aid)
    or (a.cleanup_after is null and a.expires_at>now()) then return null; end if;
  update member_profile.assets set status='delete_pending' where id=aid;
  return a.storage_key;
end $$;
create function member_profile.operator_ack_cleanup(aid uuid) returns boolean language plpgsql security definer set search_path='' as $$
declare u uuid; begin
  select owner_id into u from member_profile.assets where id=aid;
  if u is null then return false; end if;
  perform 1 from public.account_profiles where user_id=u for update;
  if exists(select 1 from member_profile.attachments where asset_id=aid) then return false; end if;
  update member_profile.assets set status='deleted' where id=aid and status='delete_pending';return found;
end $$;

revoke all on function member_profile.track_private_bytes(),member_profile.consume_release(text,bigint),member_profile.require_member(),member_profile.require_member_before_p7(),member_profile.normalize_profile(jsonb,uuid,boolean),member_profile.normalize_profile_before_p7(jsonb,uuid,boolean),member_profile.authorize_media(uuid),member_profile.authorize_media_before_p7(uuid),member_profile.admit_attempt(text,uuid),member_profile.admit_attempt_before_p7(text,uuid),member_profile.operator_cleanup_candidates(),member_profile.operator_claim_cleanup(uuid),member_profile.operator_ack_cleanup(uuid) from public,anon,authenticated,service_role;
grant execute on function member_profile.authorize_media(uuid),member_profile.admit_attempt(text,uuid),member_profile.operator_cleanup_candidates(),member_profile.operator_claim_cleanup(uuid),member_profile.operator_ack_cleanup(uuid) to service_role;
commit;
