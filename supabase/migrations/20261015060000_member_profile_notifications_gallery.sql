begin;
-- Additive owner-only preferences. Existing RLS and the legacy birthday RPC remain intact.
alter table member_profile.preferences add column if not exists notifications jsonb not null default '{"community":true,"games":true}'::jsonb
  check (jsonb_typeof(notifications)='object' and notifications ?& array['community','games']
    and notifications - array['community','games'] = '{}'::jsonb
    and jsonb_typeof(notifications->'community')='boolean' and jsonb_typeof(notifications->'games')='boolean');

create or replace function member_profile.save_preferences(wishes boolean,expected bigint,k uuid,notices jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb:=jsonb_build_object('birthdayWishes',wishes,'expectedRevision',expected,'notifications',notices); r jsonb; rev bigint;
begin
  perform member_profile.lock_member(u);
  r:=member_profile.receipt(u,k,'preferences',body); if r is not null then return r; end if;
  if wishes is null or notices is null or jsonb_typeof(notices) is distinct from 'object' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  perform member_profile.keys(notices,array['community','games']);
  if jsonb_typeof(notices->'community') is distinct from 'boolean' or jsonb_typeof(notices->'games') is distinct from 'boolean' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  insert into member_profile.preferences(owner_id) values(u) on conflict do nothing;
  select revision into rev from member_profile.preferences where owner_id=u;
  if expected is null or expected<>rev then raise exception 'REVISION_CONFLICT' using errcode='40001'; end if;
  perform member_profile.consume(u);
  update member_profile.preferences set birthday_wishes=wishes,notifications=notices,revision=revision+1 where owner_id=u returning revision into rev;
  return member_profile.finish(u,k,'preferences',body,jsonb_build_object('revision',rev));
end $$;
revoke all on function member_profile.save_preferences(boolean,bigint,uuid,jsonb) from public,anon;
grant execute on function member_profile.save_preferences(boolean,bigint,uuid,jsonb) to authenticated;

insert into member_profile.gallery(id,asset_path) values
 ('killjoy','/assets/profile-design/characters/killjoy.webp'),
 ('jett','/assets/profile-design/characters/jett.webp')
on conflict(id) do nothing;
commit;
