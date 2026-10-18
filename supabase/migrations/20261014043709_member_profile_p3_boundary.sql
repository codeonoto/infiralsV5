-- P3 adapter helpers only. CLI-created; apply ONLY to a fresh isolated target for tests.
-- No exposed schema, onboarding rewrite, launch budget or provider configuration.
begin;

-- HTTP receipts retain the original response, including canonical-name friend
-- lookup, so retries after peer renames do not change intent or resolve an alias.
create table member_profile.http_receipts (
  owner_id uuid not null references member_profile.state(owner_id) on delete cascade,
  request_key uuid not null, operation text not null, input_hash text not null check(input_hash ~ '^[a-f0-9]{64}$'),
  result jsonb not null, created_at timestamptz not null default now(), primary key(owner_id,request_key)
);
alter table member_profile.http_receipts enable row level security;
revoke all on member_profile.http_receipts from public,anon,authenticated;
grant all on member_profile.http_receipts to service_role;

create function member_profile.verify_member() returns uuid language sql security definer set search_path='' as $$ select member_profile.require_member() $$;
revoke all on function member_profile.verify_member() from public,anon,authenticated,service_role;
grant execute on function member_profile.verify_member() to service_role;
create function member_profile.verify_session(sid uuid) returns boolean language sql security definer set search_path='' as $$
  select exists(select 1 from auth.sessions where id=sid and user_id=auth.uid() and (not_after is null or not_after>now()))
$$;
revoke all on function member_profile.verify_session(uuid) from public,anon,authenticated,service_role;
grant execute on function member_profile.verify_session(uuid) to service_role;
-- The service role intentionally has SELECT only on account_profiles. Lock through
-- a subject-derived definer; do not broaden canonical onboarding table grants.
create function member_profile.lock_request() returns void language plpgsql security definer set search_path='' as $$
begin perform member_profile.lock_member(member_profile.require_member()); end $$;
revoke all on function member_profile.lock_request() from public,anon,authenticated,service_role;
grant execute on function member_profile.lock_request() to service_role;

-- One authoritative allowlist for saved Overview and owner-only unsaved preview.
create function member_profile.project_profile(u uuid,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
declare dto jsonb; links jsonb; games jsonb; name text; begin
  select username into name from public.account_profiles where user_id=u;
  select coalesce(jsonb_agg(jsonb_build_object('provider',e->>'provider','label',coalesce(e->>'label',e->>'handle'),'url',e->>'url','verified',exists(select 1 from member_profile.proofs pr where pr.owner_id=u and pr.provider=e->>'provider' and pr.identity_label=coalesce(e->>'label',e->>'handle') and pr.identity_url=e->>'url' and pr.revoked_at is null))), '[]') into links from jsonb_array_elements((p->'socialLinks')||(p->'gamingLinks')) e;
  select coalesce(jsonb_agg(jsonb_build_object('gameId',l.game_id,'title',c.title,'category',c.category,'hours',l.hours,'completion',l.completion,'rank',l.rank,'source','Self-reported') order by f.ordinality),'[]') into games
    from jsonb_array_elements_text(p->'favouriteGameIds') with ordinality f
    join member_profile.library l on l.id=f.value::uuid and l.owner_id=u join member_profile.catalog c on c.game_id=l.game_id;
  dto:=jsonb_build_object('username',name,'displayName',p->>'displayName','bio',p->>'bio','pronouns',p->>'pronouns','location',p->>'location','appearance',p->'appearance','connections',links,'favourites',games,'spotify',p->'spotify','xp','Coming soon',
    'stats',(select jsonb_build_object('games',count(*),'hours',coalesce(sum(hours),0),'source','Self-reported') from member_profile.library where owner_id=u),
    'gameActivities',jsonb_build_object('available',false));
  if p->>'avatarAssetId' is not null then dto:=dto||jsonb_build_object('avatarURL','/api/profile-media/'||(p->>'avatarAssetId')); end if;
  if p->'character'->>'kind'='custom' then dto:=dto||jsonb_build_object('characterURL','/api/profile-media/'||(p->'character'->>'assetId'));
  elsif p->'character'->>'kind'='gallery' then dto:=dto||jsonb_build_object('character',jsonb_build_object('galleryId',p->'character'->>'galleryId')); end if;
  return dto;
end $$;
create or replace function member_profile.rebuild(u uuid) returns void language plpgsql set search_path='' as $$
declare p jsonb; rev bigint; begin
  select c.data,s.profile_revision into p,rev from member_profile.content c join member_profile.state s on s.owner_id=c.owner_id where c.owner_id=u;
  if not found then return; end if;
  insert into member_profile.overviews(owner_id,dto,revision) values(u,member_profile.project_profile(u,p),rev)
    on conflict(owner_id) do update set dto=excluded.dto,revision=excluded.revision,updated_at=now();
end $$;
create function member_profile.preview_profile(p jsonb,expected_library bigint) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); rev bigint; begin
  -- Serialize with Save/library/cleanup, without lazy record creation.
  perform 1 from public.account_profiles where user_id=u for share;
  select coalesce((select library_revision from member_profile.state where owner_id=u),0) into rev;
  if expected_library is null or expected_library<>rev then raise exception 'REVISION_CONFLICT' using errcode='40001'; end if;
  p:=member_profile.normalize_profile(p,u,true);
  return member_profile.project_profile(u,p);
end $$;

-- DELETE means explicit owner removal of an unattached staging/ready asset. Claim
-- locks against Save; quota is retained until storage deletion and acknowledgement.
create function member_profile.remove_staging(aid uuid,k uuid) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb:=jsonb_build_object('assetId',aid); r jsonb; begin
  perform member_profile.lock_member(u);
  r:=member_profile.receipt(u,k,'remove_staging',body); if r is not null then return r; end if;
  if not exists(select 1 from member_profile.assets where id=aid and owner_id=u and status<>'deleted')
    or exists(select 1 from member_profile.attachments where asset_id=aid) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  perform member_profile.consume(u);
  update member_profile.assets set cleanup_after=now() where id=aid and owner_id=u;
  return member_profile.finish(u,k,'remove_staging',body,jsonb_build_object('assetId',aid,'status','delete_pending'));
end $$;
revoke all on function member_profile.project_profile(uuid,jsonb),member_profile.preview_profile(jsonb,bigint),member_profile.remove_staging(uuid,uuid) from public,anon,authenticated,service_role;
grant execute on function member_profile.preview_profile(jsonb,bigint),member_profile.remove_staging(uuid,uuid) to service_role;
commit;
