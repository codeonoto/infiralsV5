begin;
-- Public display is opt-in and bound to one exact authenticated Discord identity.
create table if not exists member_profile.discord_visibility (
 owner_id uuid primary key references auth.users(id) on delete cascade,
 discord_id text not null check(discord_id ~ '^[0-9]{17,20}$'),
 identity_key text,
 visible boolean not null default false,
 updated_at timestamptz not null default now()
);
alter table member_profile.discord_visibility add column if not exists identity_key text;
alter table member_profile.discord_visibility enable row level security;
revoke all on member_profile.discord_visibility from public,anon,authenticated;
grant select,insert,update,delete on member_profile.discord_visibility to service_role;

create or replace function member_profile.discord_for_member(u uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare i jsonb; external text; label text; shown boolean; begin
 select to_jsonb(a) into i from auth.identities a where a.user_id=u and a.provider='discord' limit 1;
 if i is null then return null; end if;
 external:=coalesce(i->>'provider_id',i->'identity_data'->>'provider_id',i->'identity_data'->>'sub');
 if external is null or external !~ '^[0-9]{17,20}$' then return null; end if;
 label:=left(regexp_replace(coalesce(nullif(i->'identity_data'->>'user_name',''),nullif(i->'identity_data'->>'preferred_username',''),nullif(i->'identity_data'->>'full_name',''),nullif(i->'identity_data'->>'name',''),external),'[[:cntrl:]]','','g'),60);
 select v.visible into shown from member_profile.discord_visibility v where v.owner_id=u and v.discord_id=external and v.identity_key=coalesce(i->>'id',i->>'identity_id');
 return jsonb_build_object('username',label,'url','https://discord.com/users/'||external,'visible',coalesce(shown,false));
end $$;
create or replace function member_profile.get_discord_account() returns jsonb
language sql security definer set search_path='' as $$
 select member_profile.discord_for_member(member_profile.verify_member())
$$;
create or replace function member_profile.set_discord_visibility(shown boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.verify_member(); identity jsonb; external text; identity_key text; begin
 if shown is null then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
 perform member_profile.lock_member(u);
 identity:=member_profile.discord_for_member(u);
 if identity is null then raise exception 'DISCORD_NOT_LINKED' using errcode='22023'; end if;
 external:=substring(identity->>'url' from '/users/([0-9]+)$');
 select coalesce(to_jsonb(a)->>'id',to_jsonb(a)->>'identity_id') into identity_key from auth.identities a where a.user_id=u and a.provider='discord' limit 1;
 if identity_key is null then raise exception 'DISCORD_NOT_LINKED' using errcode='22023'; end if;
 insert into member_profile.discord_visibility(owner_id,discord_id,identity_key,visible) values(u,external,identity_key,shown)
 on conflict(owner_id) do update set discord_id=excluded.discord_id,identity_key=excluded.identity_key,visible=excluded.visible,updated_at=now();
 return member_profile.discord_for_member(u);
end $$;
create or replace function member_profile.public_discord(name text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid; identity jsonb; begin
 -- Reuse the visitor availability/blocking gate before revealing any identity.
 if public.get_member_overview(name) is null then return null; end if;
 select a.user_id into u from public.account_profiles a where a.username=name;
 identity:=member_profile.discord_for_member(u);
 if identity is null or not (identity->>'visible')::boolean then return null; end if;
 return jsonb_build_object('provider','discord','label',identity->>'username','url',identity->>'url','verified',true);
end $$;
revoke all on function member_profile.discord_for_member(uuid),member_profile.get_discord_account(),member_profile.set_discord_visibility(boolean),member_profile.public_discord(text) from public,anon,authenticated,service_role;
grant execute on function member_profile.get_discord_account(),member_profile.set_discord_visibility(boolean),member_profile.public_discord(text) to service_role;

-- Preserve all existing availability/block/privacy gates in the reviewed projection,
-- then replace Discord with the consented sign-in identity even for direct RPC reads.
do $$ begin
 if to_regprocedure('member_profile.overview_before_discord(text)') is null then
  alter function public.get_member_overview(text) rename to overview_before_discord;
  alter function public.overview_before_discord(text) set schema member_profile;
  execute replace(pg_get_functiondef('member_profile.overview_before_discord(text)'::regprocedure),'get_member_overview.username','overview_before_discord.username');
 end if;
end $$;
revoke all on function member_profile.overview_before_discord(text) from public,anon,authenticated,service_role;
create or replace function public.get_member_overview(username text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare dto jsonb; u uuid; identity jsonb; links jsonb; begin
 dto:=member_profile.overview_before_discord(username);
 if dto is null then return null; end if;
 select a.user_id into u from public.account_profiles a where a.username=get_member_overview.username;
 select coalesce(jsonb_agg(e),'[]'::jsonb) into links from jsonb_array_elements(dto->'connections') e where e->>'provider'<>'discord';
 identity:=member_profile.discord_for_member(u);
 if identity is not null and (identity->>'visible')::boolean then
  links:=links||jsonb_build_array(jsonb_build_object('provider','discord','label',identity->>'username','url',identity->>'url','verified',true));
 end if;
 return jsonb_set(dto,'{connections}',links);
end $$;
revoke all on function public.get_member_overview(text) from public;
grant execute on function public.get_member_overview(text) to anon,authenticated,service_role;
commit;
