begin;
create table if not exists member_profile.account_deletions (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 requested_at timestamptz not null default now(),
 due_at timestamptz not null default now()+interval '24 hours',
 status text not null default 'scheduled' check(status in ('scheduled','processing')),
 lease_token uuid,lease_until timestamptz,attempts integer not null default 0,
 last_error text check(last_error is null or last_error='RETRY_REQUIRED')
);
alter table member_profile.account_deletions enable row level security;
revoke all on member_profile.account_deletions from public,anon,authenticated,service_role;
create index if not exists account_deletions_due on member_profile.account_deletions(due_at,lease_until);

create or replace function member_profile.account_deletion_status() returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); d member_profile.account_deletions; begin
 if u is null or not exists(select 1 from public.account_profiles where user_id=u) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 select * into d from member_profile.account_deletions where owner_id=u;
 return jsonb_build_object('pending',found,'dueAt',d.due_at,'status',d.status,'serverNow',now());
end $$;
create or replace function member_profile.schedule_account_deletion() returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); begin
 if u is null then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 if exists(select 1 from member_profile.account_deletions where owner_id=u) then return member_profile.account_deletion_status(); end if;
 perform member_profile.verify_member();perform member_profile.lock_member(u);
 insert into member_profile.account_deletions(owner_id) values(u) on conflict do nothing;
 update member_profile.state set available=false where owner_id=u;
 return member_profile.account_deletion_status();
end $$;
create or replace function member_profile.cancel_account_deletion() returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); d member_profile.account_deletions; begin
 if u is null then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 perform member_profile.lock_member(u);
 select * into d from member_profile.account_deletions where owner_id=u for update;
 if not found then return member_profile.account_deletion_status(); end if;
 if d.status<>'scheduled' or d.due_at<=now() then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 delete from member_profile.account_deletions where owner_id=u;
 update member_profile.state set available=true where owner_id=u;
 return member_profile.account_deletion_status();
end $$;
create or replace function member_profile.expedite_account_deletion() returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=auth.uid(); begin
 perform member_profile.schedule_account_deletion();
 update member_profile.account_deletions set due_at=now() where owner_id=u and status='scheduled';
 return member_profile.account_deletion_status();
end $$;

create or replace function member_profile.claim_account_deletions(only_owner uuid default null) returns table(owner_id uuid,lease_token uuid)
language sql security definer set search_path='' as $$
 with due as (select d.owner_id from member_profile.account_deletions d where d.due_at<=now() and (only_owner is null or d.owner_id=only_owner) and (d.lease_until is null or d.lease_until<now()) order by d.due_at for update skip locked limit 5)
 update member_profile.account_deletions d set status='processing',lease_token=gen_random_uuid(),lease_until=now()+interval '5 minutes',attempts=attempts+1 from due where d.owner_id=due.owner_id returning d.owner_id,d.lease_token
$$;
create or replace function member_profile.account_deletion_assets(token uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
begin
 update member_profile.account_deletions d set lease_until=now()+interval '5 minutes' where d.owner_id=auth.uid() and d.status='processing' and d.lease_token=token and d.lease_until>now();
 if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
 return (select coalesce(jsonb_agg(a.storage_key),'[]') from member_profile.assets a where a.owner_id=auth.uid());
end $$;
create or replace function member_profile.retry_account_deletion(token uuid) returns void
language sql security definer set search_path='' as $$
 update member_profile.account_deletions d set last_error='RETRY_REQUIRED',lease_until=now()+interval '1 minute' where d.owner_id=auth.uid() and d.lease_token=token
$$;
revoke all on function member_profile.account_deletion_status(),member_profile.schedule_account_deletion(),member_profile.cancel_account_deletion(),member_profile.expedite_account_deletion(),member_profile.claim_account_deletions(uuid),member_profile.account_deletion_assets(uuid),member_profile.retry_account_deletion(uuid) from public,anon,authenticated,service_role;
grant execute on function member_profile.account_deletion_status(),member_profile.schedule_account_deletion(),member_profile.cancel_account_deletion(),member_profile.expedite_account_deletion(),member_profile.claim_account_deletions(uuid),member_profile.account_deletion_assets(uuid),member_profile.retry_account_deletion(uuid) to service_role;
commit;
