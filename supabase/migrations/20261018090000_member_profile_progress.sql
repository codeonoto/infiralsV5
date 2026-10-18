-- Server-owned, permanent reward keys prevent remove/re-add and retry farming.
create table if not exists member_profile.xp_events (
 owner_id uuid not null references auth.users(id) on delete cascade,
 reward_key text not null, category text not null, xp integer not null check(xp>0),
 created_at timestamptz not null default now(), primary key(owner_id,reward_key)
);
alter table member_profile.xp_events enable row level security;
revoke all on member_profile.xp_events from public,anon,authenticated;
grant select,insert on member_profile.xp_events to service_role;

create or replace function member_profile.award_xp(u uuid,k text,c text,amount integer) returns void
language sql security definer set search_path=pg_catalog,member_profile as $$
 insert into member_profile.xp_events(owner_id,reward_key,category,xp) values(u,k,c,amount) on conflict do nothing;
$$;

create or replace function member_profile.sync_xp(u uuid) returns void
language plpgsql security definer set search_path=pg_catalog,member_profile as $$
declare d jsonb; field text; item record; filled integer:=0; i integer;
begin
 select data into d from member_profile.content where owner_id=u;
 if d is not null then
  foreach field in array array['displayName','firstName','lastName','bio','pronouns','location'] loop
   if nullif(btrim(d->>field),'') is not null and d->>field<>'none' then
    perform member_profile.award_xp(u,'profile:'||field,'profile',100); filled:=filled+1;
   end if;
  end loop;
  if filled=6 then perform member_profile.award_xp(u,'profile:complete','profile',100); end if;
  if d#>>'{character,kind}' in ('gallery','custom') then perform member_profile.award_xp(u,'character','profile',100); end if;
  if d->'spotify' is not null and d->'spotify'<>'null'::jsonb then perform member_profile.award_xp(u,'music','music',100); end if;
  for i in 1..least(6,jsonb_array_length(coalesce(d->'favouriteGameIds','[]'::jsonb))) loop
   perform member_profile.award_xp(u,'favourite:'||i,'favourites',50);
  end loop;
  for item in select value->>'provider' provider from jsonb_array_elements(coalesce(d->'socialLinks','[]'::jsonb)||coalesce(d->'gamingLinks','[]'::jsonb)) loop
   perform member_profile.award_xp(u,'connection:'||item.provider,'connections',100);
  end loop;
 end if;
 for item in select game_id from member_profile.library where owner_id=u loop
  perform member_profile.award_xp(u,'game:'||item.game_id,'games',100);
 end loop;
 for item in select provider from member_profile.proofs where owner_id=u and revoked_at is null and verified_at is not null loop
  perform member_profile.award_xp(u,'connection:'||item.provider,'connections',100);
  perform member_profile.award_xp(u,'verified:'||item.provider,'verification',100);
 end loop;
 for item in select provider from auth.identities where user_id=u and provider in ('discord','google','email') loop
  perform member_profile.award_xp(u,'signin:'||item.provider,'signin',100);
 end loop;
end $$;

create or replace function member_profile.xp_change() returns trigger
language plpgsql security definer set search_path=pg_catalog,member_profile as $$
begin
 if tg_table_schema='auth' then
  if new.provider in ('discord','google','email') then
   perform member_profile.award_xp(new.user_id,'signin:'||new.provider,'signin',100);
  end if;
 elsif tg_table_name='library' then
  perform member_profile.award_xp(new.owner_id,'game:'||new.game_id,'games',100);
 elsif tg_table_name='proofs' then
  if new.revoked_at is null and new.verified_at is not null then
   perform member_profile.award_xp(new.owner_id,'connection:'||new.provider,'connections',100);
   perform member_profile.award_xp(new.owner_id,'verified:'||new.provider,'verification',100);
  end if;
 else perform member_profile.sync_xp(new.owner_id); end if;
 return new;
end $$;
drop trigger if exists profile_xp on member_profile.content;
create trigger profile_xp after insert or update on member_profile.content for each row execute function member_profile.xp_change();
drop trigger if exists library_xp on member_profile.library;
create trigger library_xp after insert or update on member_profile.library for each row execute function member_profile.xp_change();
drop trigger if exists proof_xp on member_profile.proofs;
create trigger proof_xp after insert or update on member_profile.proofs for each row execute function member_profile.xp_change();
drop trigger if exists signin_xp on auth.identities;
create trigger signin_xp after insert or update on auth.identities for each row execute function member_profile.xp_change();

create or replace function member_profile.claim_daily_xp(u uuid) returns void
language plpgsql security definer set search_path=pg_catalog,member_profile as $$
begin
 perform member_profile.award_xp(u,'daily:'||(now() at time zone 'Asia/Kolkata')::date,'daily',50);
end $$;
revoke all on function member_profile.award_xp(uuid,text,text,integer),member_profile.sync_xp(uuid),member_profile.xp_change(),member_profile.claim_daily_xp(uuid) from public,anon,authenticated;
grant execute on function member_profile.claim_daily_xp(uuid) to service_role;
do $$ declare u uuid; begin
 for u in select user_id from public.account_profiles loop perform member_profile.sync_xp(u); end loop;
end $$;
