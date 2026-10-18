-- P2 only. Reviewed package; NEVER apply to live without explicit owner approval.
begin;
create schema member_profile;
revoke all on schema member_profile from public, anon, authenticated;
grant usage on schema member_profile to authenticated, service_role;
alter default privileges in schema member_profile revoke execute on functions from public;

create table member_profile.state (
  owner_id uuid primary key references public.account_profiles(user_id) on delete cascade,
  profile_revision bigint not null default 0 check (profile_revision >= 0),
  library_revision bigint not null default 0 check (library_revision >= 0),
  groups_revision bigint not null default 0 check (groups_revision >= 0),
  username_changed_at timestamptz,
  available boolean not null default true
);
create table member_profile.content (
  owner_id uuid primary key references member_profile.state(owner_id) on delete cascade,
  data jsonb not null,
  saved_at timestamptz not null default now()
);
create table member_profile.preferences (
  owner_id uuid primary key references member_profile.state(owner_id) on delete cascade,
  birthday_wishes boolean not null default false,
  revision bigint not null default 0 check (revision >= 0)
);
create table member_profile.username_reservations (
  username text primary key check (username ~ '^[a-z0-9][a-z0-9_]{2,23}$'),
  -- Stable tombstone survives Auth account deletion; reservation is never a login alias.
  owner_id uuid not null,
  reserved_at timestamptz not null default now()
);
create index username_reservation_owner on member_profile.username_reservations(owner_id);
create table member_profile.gallery (
  id text primary key, asset_path text not null check (asset_path ~ '^/assets/profile-design/characters/[A-Za-z0-9_-]+\.webp$')
);
create table member_profile.catalog (
  game_id text primary key, provider text not null check (provider in ('steam','riot','epic','xbox','playstation')),
  title text not null check (char_length(title) between 1 and 160),
  category text not null check (category in ('FPS','AAA','Souls','Arcade','Puzzle','Sandbox','Strategy','Racing','Sports','RPG','Adventure','Indie','Survival','Simulation','Others')),
  ranks text[] not null default '{}', unique(game_id,provider)
);
create table member_profile.library (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references member_profile.state(owner_id) on delete cascade,
  game_id text not null, provider text not null, gamertag text not null default '',
  status text not null check (status in ('Playing','Played','Want to play')),
  hours numeric check (hours between 0 and 100000), completion numeric check (completion between 0 and 100),
  rank text not null default '', mode text not null default 'manual' check (mode = 'manual'),
  favorite boolean not null default false,
  foreign key (game_id,provider) references member_profile.catalog(game_id,provider), unique(owner_id,game_id), unique(owner_id,id)
);
create table member_profile.favourites (
  owner_id uuid not null, game_record_id uuid not null, position smallint not null check (position between 1 and 6),
  primary key(owner_id,position), unique(owner_id,game_record_id),
  foreign key(owner_id,game_record_id) references member_profile.library(owner_id,id) on delete cascade
);
create table member_profile.assets (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references member_profile.state(owner_id) on delete cascade,
  kind text not null check (kind in ('avatar','character')), storage_key text not null unique,
  status text not null default 'staged' check (status in ('staged','processing','ready','delete_pending','deleted','rejected')),
  reserved_bytes bigint not null check (reserved_bytes > 0), output_bytes bigint check (output_bytes > 0),
  input_mime text not null, input_bytes bigint not null,
  width integer, height integer, staged_at timestamptz not null default now(), expires_at timestamptz not null,
  cleanup_after timestamptz, attached_at timestamptz,
  check ((kind='avatar' and input_mime in ('image/jpeg','image/png','image/webp') and input_bytes between 1 and 10485760)
    or (kind='character' and input_mime in ('image/png','image/webp') and input_bytes between 1 and 15728640)),
  check (output_bytes is null or output_bytes <= reserved_bytes),
  check (status <> 'ready' or (output_bytes is not null and width > 0 and height > 0
    and ((kind='avatar' and width=512 and height=512) or (kind='character' and greatest(width,height)<=1600))))
);
create index assets_owner_status on member_profile.assets(owner_id,status);
create index assets_cleanup on member_profile.assets(expires_at,cleanup_after) where status <> 'deleted';
create table member_profile.attachments (
  owner_id uuid not null references member_profile.state(owner_id) on delete cascade,
  kind text not null check (kind in ('avatar','character')), asset_id uuid not null unique references member_profile.assets(id),
  primary key(owner_id,kind)
);
create table member_profile.proofs (
  id uuid primary key default gen_random_uuid(), owner_id uuid not null references member_profile.state(owner_id) on delete cascade,
  provider text not null check (provider in ('youtube','instagram','x','github','discord','linkedin','website','twitch','kick','riot','steam','epic','xbox','playstation')),
  external_id text not null check (char_length(external_id) between 1 and 256),
  identity_label text not null, identity_url text not null,
  verified_at timestamptz not null default now(), revoked_at timestamptz
);
create unique index active_external_proof on member_profile.proofs(provider,external_id) where revoked_at is null;
create unique index active_owner_proof on member_profile.proofs(owner_id,provider) where revoked_at is null;
create table member_profile.overviews (
  owner_id uuid primary key references member_profile.state(owner_id) on delete cascade,
  dto jsonb not null, revision bigint not null, updated_at timestamptz not null default now()
);
create table member_profile.operations (
  owner_id uuid not null references member_profile.state(owner_id) on delete cascade, request_key uuid not null,
  operation text not null, input_hash bytea not null, result jsonb not null,
  created_at timestamptz not null default now(), primary key(owner_id,request_key)
);
-- Deliberately unconfigured launch budgets. Test harness supplies SYNTHETIC budgets only.
create table member_profile.budgets (
  singleton boolean primary key default true check(singleton),
  requests_per_member_hour integer check(requests_per_member_hour > 0),
  requests_global_hour integer check(requests_global_hour > 0),
  storage_per_member_bytes bigint check(storage_per_member_bytes > 0),
  storage_global_bytes bigint check(storage_global_bytes > 0),
  staging_per_member integer check(staging_per_member > 0), staging_ttl interval check(staging_ttl > interval '0'),
  uploads_per_member_day integer check(uploads_per_member_day > 0)
);
insert into member_profile.budgets(singleton) values(true);
create table member_profile.request_counters (
  scope text not null, window_start timestamptz not null, used bigint not null check(used >= 0), primary key(scope,window_start)
);
create table member_profile.relationships (
  low_id uuid not null references public.account_profiles(user_id) on delete cascade, high_id uuid not null references public.account_profiles(user_id) on delete cascade,
  requester_id uuid not null, status text not null check(status in ('pending','accepted','declined','cancelled','removed')),
  revision bigint not null default 1, updated_at timestamptz not null default now(), primary key(low_id,high_id),
  check(low_id < high_id), check(requester_id in (low_id,high_id))
);
create index relationships_high on member_profile.relationships(high_id,status);
create table member_profile.blocks (
  owner_id uuid not null references member_profile.state(owner_id) on delete cascade, target_id uuid not null references public.account_profiles(user_id) on delete cascade,
  primary key(owner_id,target_id), check(owner_id <> target_id)
);
create index blocks_target on member_profile.blocks(target_id,owner_id);
create table member_profile.groups (
  id uuid primary key, owner_id uuid not null references member_profile.state(owner_id) on delete cascade,
  name text not null check(char_length(name) between 1 and 40), unique(owner_id,id)
);
create table member_profile.group_members (
  owner_id uuid not null, group_id uuid not null, friend_id uuid not null references public.account_profiles(user_id) on delete cascade,
  primary key(owner_id,group_id,friend_id), foreign key(owner_id,group_id) references member_profile.groups(owner_id,id) on delete cascade,
  check(owner_id <> friend_id)
);
create index group_members_friend on member_profile.group_members(friend_id,owner_id);
create index library_catalog on member_profile.library(game_id,provider);
create index favourites_record on member_profile.favourites(game_record_id);
create index proofs_owner on member_profile.proofs(owner_id);

-- Private schema, explicit ownership SELECT and zero client direct mutation grants.
do $$ declare t text; begin
  for t in select tablename from pg_tables where schemaname='member_profile' loop
    execute format('alter table member_profile.%I enable row level security',t);
    execute format('revoke all on member_profile.%I from public, anon, authenticated',t);
    execute format('grant all on member_profile.%I to service_role',t);
    if t in ('state','content','preferences','library','favourites','assets','attachments','operations','blocks','groups','group_members') then
      execute format('grant select on member_profile.%I to authenticated',t);
      execute format('create policy owner_read on member_profile.%I for select to authenticated using (owner_id=(select auth.uid()))',t);
    end if;
  end loop;
end $$;
-- This file is a single transaction; helper EXECUTE is revoked at the end.
grant select on member_profile.relationships to authenticated;
create policy participant_read on member_profile.relationships for select to authenticated using(auth.uid() in (low_id,high_id));
-- storage_key intentionally not granted to members: metadata delivered later by server DTO.
revoke select on member_profile.assets from authenticated;
grant select(id,owner_id,kind,status,reserved_bytes,output_bytes,input_mime,input_bytes,width,height,staged_at,expires_at,cleanup_after,attached_at) on member_profile.assets to authenticated;

create function member_profile.require_member() returns uuid language plpgsql security definer set search_path='' as $$
declare u uuid := auth.uid(); begin
  if u is null then raise exception 'SESSION_EXPIRED' using errcode='42501'; end if;
  if not exists(select 1 from public.account_profiles where user_id=u) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if exists(select 1 from member_profile.state where owner_id=u and not available) then raise exception 'UNAVAILABLE' using errcode='42501'; end if;
  if exists(select 1 from auth.users where id=u and (deleted_at is not null or banned_until > now())) then raise exception 'UNAVAILABLE' using errcode='42501'; end if;
  return u;
end $$;
create function member_profile.lock_member(u uuid) returns void language plpgsql set search_path='' as $$ begin
  perform 1 from public.account_profiles where user_id=u for update;
  insert into member_profile.state(owner_id) values(u) on conflict do nothing;
end $$;
create function member_profile.keys(v jsonb, allowed text[]) returns void language plpgsql set search_path='' as $$ begin
  if jsonb_typeof(v) is distinct from 'object' or (select count(*) from jsonb_object_keys(v)) <> cardinality(allowed)
    or exists(select 1 from jsonb_object_keys(v) k where not(k=any(allowed))) then raise exception 'INVALID_REQUEST' using errcode='22023'; end if;
end $$;
create function member_profile.text_value(v jsonb, lo integer, hi integer, multiline boolean default false) returns text language plpgsql set search_path='' as $$
declare s text; begin
  if jsonb_typeof(v) is distinct from 'string' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  s := normalize(replace(v#>>'{}',E'\r\n',E'\n'),NFC);
  s := regexp_replace(s,'^[[:space:]]+|[[:space:]]+$','','g');
  if char_length(s) not between lo and hi or octet_length(s)>hi*4
    or (case when multiline then replace(s,E'\n','') else s end) ~ '[[:cntrl:]]'
    then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  return s;
end $$;
create function member_profile.receipt(u uuid,k uuid,op text,body jsonb) returns jsonb language plpgsql set search_path='' as $$
declare r member_profile.operations; begin
  if k is null then raise exception 'INVALID_REQUEST' using errcode='22023'; end if;
  select * into r from member_profile.operations where owner_id=u and request_key=k;
  if found then
    if r.operation<>op or r.input_hash<>sha256(convert_to(body::text,'UTF8')) then raise exception 'REQUEST_KEY_REUSED' using errcode='23505'; end if;
    return r.result;
  end if;
  return null;
end $$;
create function member_profile.finish(u uuid,k uuid,op text,body jsonb,result jsonb) returns jsonb language plpgsql set search_path='' as $$ begin
  insert into member_profile.operations(owner_id,request_key,operation,input_hash,result) values(u,k,op,sha256(convert_to(body::text,'UTF8')),result);
  return result;
end $$;
create function member_profile.consume(u uuid, upload boolean default false) returns void language plpgsql set search_path='' as $$
declare b member_profile.budgets; n bigint; w timestamptz := date_trunc('hour',now()); begin
  select * into b from member_profile.budgets where singleton for update;
  if b.requests_per_member_hour is null or b.requests_global_hour is null then raise exception 'LIMITS_UNCONFIGURED' using errcode='55000'; end if;
  insert into member_profile.request_counters values('global',w,1) on conflict(scope,window_start) do update set used=member_profile.request_counters.used+1 returning used into n;
  if n>b.requests_global_hour then raise exception 'RATE_LIMITED' using errcode='54000'; end if;
  insert into member_profile.request_counters values(u::text,w,1) on conflict(scope,window_start) do update set used=member_profile.request_counters.used+1 returning used into n;
  if n>b.requests_per_member_hour then raise exception 'RATE_LIMITED' using errcode='54000'; end if;
  if upload then
    if b.uploads_per_member_day is null then raise exception 'LIMITS_UNCONFIGURED' using errcode='55000'; end if;
    insert into member_profile.request_counters values('upload:'||u,date_trunc('day',now()),1) on conflict(scope,window_start) do update set used=member_profile.request_counters.used+1 returning used into n;
    if n>b.uploads_per_member_day then raise exception 'RATE_LIMITED' using errcode='54000'; end if;
  end if;
end $$;

-- Reservation trigger also protects UNCHANGED onboarding RPC from retired-name reuse.
create function member_profile.reserve_username() returns trigger language plpgsql security definer set search_path='' as $$
declare name text; claimed uuid; begin
  if TG_OP='UPDATE' and new.username=old.username then return new; end if;
  if TG_OP='UPDATE' then
    insert into member_profile.username_reservations(username,owner_id) values(old.username,old.user_id) on conflict do nothing;
  end if;
  insert into member_profile.username_reservations(username,owner_id) values(new.username,new.user_id) on conflict do nothing;
  select owner_id into claimed from member_profile.username_reservations where username=new.username;
  if claimed<>new.user_id then raise exception 'USERNAME_RESERVED' using errcode='23505'; end if;
  return new;
end $$;
create trigger member_username_reservation before insert or update of username on public.account_profiles for each row execute function member_profile.reserve_username();

create function member_profile.valid_link(provider text, value text) returns boolean language plpgsql immutable set search_path='' as $$
declare host text; path text; rx text; address inet; begin
  if value is null or char_length(value)>512 or value ~ '[[:space:]\\[:cntrl:]]' or value !~ '^https://' then return false; end if;
  host := lower(substring(value from '^https://([^/\?#]+)')); path := substring(value from '^https://[^/\?#]+(.*)$');
  if host is null or host ~ '@' then return false; end if;
  if host like '[%' then
    host:=regexp_replace(host,':443$','');
    if host !~ '^\[[A-Fa-f0-9:]+\]$' then return false; end if;
    begin address:=trim(both '[]' from host)::inet; exception when invalid_text_representation then return false; end;
    return provider='website' and address<>'::1'::inet;
  end if;
  if host ~ ':' and host !~ ':443$' then return false; end if;
  host := regexp_replace(host,':443$','');
  if provider='website' then
    if host ~ '[\[\]%]' or host ~ '^\.' or host ~ '\.\.' or host ~ '[^[:alnum:]_.-]' then return false; end if;
    -- WHATWG numeric-IP shorthand is rejected at this SQL boundary; P3 must canonicalize URL first.
    if host ~ '^(0x[0-9a-f]+|[0-9]+)$' then return false; end if;
    return host<>'' and host not in ('localhost','127.0.0.1','[::1]');
  end if;
  if value ~ '[?#]' then return false; end if;
  if lower(split_part(path,'/',2))=any(array['login','signup','settings','accounts','explore','search','p','reel','reels','stories','direct','home','directory','downloads','videos','pricing','about','contact','orgs','apps','users','marketplace','features']) and provider<>'discord' then return false; end if;
  case provider
    when 'youtube' then if host not in ('youtube.com','www.youtube.com') then return false; end if; rx := '^/(@[A-Za-z0-9_.-]{3,30}|channel/UC[A-Za-z0-9_-]{22})/?$';
    when 'instagram' then if host not in ('instagram.com','www.instagram.com') then return false; end if; rx := '^/[A-Za-z0-9_.]{1,30}/?$';
    when 'x' then if host not in ('x.com','www.x.com') then return false; end if; rx := '^/[A-Za-z0-9_]{1,15}/?$';
    when 'github' then if host not in ('github.com','www.github.com') then return false; end if; rx := '^/[A-Za-z0-9-]{1,39}/?$';
    when 'discord' then if host not in ('discord.com','www.discord.com') then return false; end if; rx := '^/users/[0-9]{17,20}/?$';
    when 'linkedin' then if host not in ('linkedin.com','www.linkedin.com') then return false; end if; rx := '^/in/[A-Za-z0-9_-]{1,100}/?$';
    when 'twitch' then if host not in ('twitch.tv','www.twitch.tv') then return false; end if; rx := '^/[A-Za-z0-9_]{3,25}/?$';
    when 'kick' then if host not in ('kick.com','www.kick.com') then return false; end if; rx := '^/[A-Za-z0-9_-]{1,60}/?$';
    when 'steam' then if host not in ('steamcommunity.com','www.steamcommunity.com') then return false; end if; rx := '^/(profiles/[0-9]{17}|id/[A-Za-z0-9_-]{2,64})/?$';
    when 'riot' then if host<>'account.riotgames.com' then return false; end if; rx := '^/?$';
    when 'epic' then if host not in ('epicgames.com','www.epicgames.com') then return false; end if; rx := '^/id/account/?$';
    when 'xbox' then if host not in ('xbox.com','www.xbox.com') then return false; end if; rx := '^/[a-zA-Z]{2}-[a-zA-Z]{2}/play/user/[A-Za-z0-9%_-]+/?$';
    when 'playstation' then if host<>'profile.playstation.com' then return false; end if; rx := '^/[A-Za-z0-9_-]{1,60}/?$';
    else return false;
  end case;
  return path ~ rx;
end $$;
create function member_profile.normalize_links(v jsonb,gaming boolean) returns jsonb language plpgsql set search_path='' as $$
declare e jsonb; p text; label text; url text; seen text[] := '{}'; result jsonb := '[]'; begin
  if jsonb_typeof(v) is distinct from 'array' or jsonb_array_length(v)>(case when gaming then 5 else 9 end) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  for e in select value from jsonb_array_elements(v) loop
    perform member_profile.keys(e,case when gaming then array['provider','handle','url'] else array['provider','label','url'] end);
    p:=member_profile.text_value(e->'provider',1,20);
    if p=any(seen) or not(p=any(case when gaming then array['riot','steam','epic','xbox','playstation'] else array['youtube','instagram','x','github','discord','linkedin','website','twitch','kick'] end)) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    seen:=array_append(seen,p); label:=member_profile.text_value(e->(case when gaming then 'handle' else 'label' end),1,60); url:=member_profile.text_value(e->'url',case when gaming then 0 else 1 end,512);
    if url<>'' and not member_profile.valid_link(p,url) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    result:=result||jsonb_build_array(jsonb_build_object('provider',p,case when gaming then 'handle' else 'label' end,label,'url',url));
  end loop;
  return result;
end $$;
create function member_profile.normalize_profile(v jsonb,u uuid,check_refs boolean default true) returns jsonb language plpgsql set search_path='' as $$
declare r jsonb; d date; bio text; a jsonb; c jsonb; s jsonb; fav jsonb; fav_id uuid; seen uuid[] := '{}'; begin
  perform member_profile.keys(v,array['displayName','firstName','lastName','dob','bio','pronouns','location','avatarAssetId','avatarPreference','character','appearance','socialLinks','gamingLinks','favouriteGameIds','spotify']);
  bio:=member_profile.text_value(v->'bio',0,500,true);
  if bio<>'' and cardinality(regexp_split_to_array(bio,'[[:space:]]+'))>100 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  if v->>'dob' !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  d:=member_profile.text_value(v->'dob',10,10)::date;
  if d>(now() at time zone 'UTC')::date or to_char(d,'YYYY-MM-DD')<>v->>'dob' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  if not(v->>'pronouns'=any(array['none','he/him','she/her','they/them','he/they','she/they','any pronouns'])) or jsonb_typeof(v->'pronouns')<>'string' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  a:=v->'appearance'; perform member_profile.keys(a,array['mode','start','end']);
  if a->>'mode' not in ('light','dark') or a->>'start' !~ '^#[A-Fa-f0-9]{6}$' or a->>'end' !~ '^#[A-Fa-f0-9]{6}$' or exists(select 1 from jsonb_each(a) where jsonb_typeof(value)<>'string') then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  a:=jsonb_build_object('mode',a->>'mode','start',upper(a->>'start'),'end',upper(a->>'end'));
  c:=v->'character'; perform member_profile.keys(c,array['kind','galleryId','assetId']);
  if c->>'kind'='none' and c->'galleryId'='null'::jsonb and c->'assetId'='null'::jsonb then null;
  elsif c->>'kind'='gallery' and c->'assetId'='null'::jsonb and jsonb_typeof(c->'galleryId')='string' and (not check_refs or exists(select 1 from member_profile.gallery where id=c->>'galleryId')) then null;
  elsif c->>'kind'='custom' and c->'galleryId'='null'::jsonb and jsonb_typeof(c->'assetId')='string' and (not check_refs or exists(select 1 from member_profile.assets where id=(c->>'assetId')::uuid and owner_id=u and kind='character' and status='ready')) then c:=jsonb_set(c,'{assetId}',to_jsonb((c->>'assetId')::uuid::text));
  else raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  if v->>'avatarPreference'='initials' and v->'avatarAssetId'='null'::jsonb then null;
  elsif v->>'avatarPreference' in ('custom','provider') and jsonb_typeof(v->'avatarAssetId')='string' and (not check_refs or exists(select 1 from member_profile.assets where id=(v->>'avatarAssetId')::uuid and owner_id=u and kind='avatar' and status='ready')) then v:=jsonb_set(v,'{avatarAssetId}',to_jsonb((v->>'avatarAssetId')::uuid::text));
  else raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  s:=v->'spotify';
  if s<>'null'::jsonb then
    perform member_profile.keys(s,array['kind','id']);
    if s->>'kind' not in ('track','playlist') or s->>'id' !~ '^[A-Za-z0-9]{22}$' or exists(select 1 from jsonb_each(s) where jsonb_typeof(value)<>'string') then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  end if;
  fav:=v->'favouriteGameIds';
  if jsonb_typeof(fav) is distinct from 'array' or jsonb_array_length(fav)>6 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  for s in select value from jsonb_array_elements(fav) loop
    if jsonb_typeof(s)<>'string' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    fav_id:=(s#>>'{}')::uuid;
    if fav_id=any(seen) or (check_refs and not exists(select 1 from member_profile.library where owner_id=u and library.id=fav_id)) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    seen:=array_append(seen,fav_id);
  end loop;
  r:=jsonb_build_object('displayName',member_profile.text_value(v->'displayName',1,60),'firstName',member_profile.text_value(v->'firstName',0,60),'lastName',member_profile.text_value(v->'lastName',0,60),'dob',to_char(d,'YYYY-MM-DD'),'bio',bio,'pronouns',v->>'pronouns','location',member_profile.text_value(v->'location',0,80),
    'avatarAssetId',v->'avatarAssetId','avatarPreference',v->>'avatarPreference','character',c,'appearance',a,'socialLinks',member_profile.normalize_links(v->'socialLinks',false),'gamingLinks',member_profile.normalize_links(v->'gamingLinks',true),'favouriteGameIds',to_jsonb(seen),'spotify',v->'spotify');
  return r;
end $$;

create function member_profile.rebuild(u uuid) returns void language plpgsql set search_path='' as $$
declare p jsonb; dto jsonb; links jsonb; games jsonb; name text; rev bigint; begin
  select c.data,a.username,s.profile_revision into p,name,rev from member_profile.content c join public.account_profiles a on a.user_id=c.owner_id join member_profile.state s on s.owner_id=c.owner_id where c.owner_id=u;
  if not found then return; end if;
  select coalesce(jsonb_agg(jsonb_build_object('provider',e->>'provider','label',coalesce(e->>'label',e->>'handle'),'url',e->>'url','verified',exists(select 1 from member_profile.proofs pr where pr.owner_id=u and pr.provider=e->>'provider' and pr.identity_label=coalesce(e->>'label',e->>'handle') and pr.identity_url=e->>'url' and pr.revoked_at is null))), '[]') into links from jsonb_array_elements((p->'socialLinks')||(p->'gamingLinks')) e;
  select coalesce(jsonb_agg(jsonb_build_object('gameId',l.game_id,'title',c.title,'category',c.category,'hours',l.hours,'completion',l.completion,'rank',l.rank,'source','Self-reported') order by f.position),'[]') into games from member_profile.favourites f join member_profile.library l on l.id=f.game_record_id join member_profile.catalog c on c.game_id=l.game_id where f.owner_id=u;
  dto:=jsonb_build_object('username',name,'displayName',p->>'displayName','bio',p->>'bio','pronouns',p->>'pronouns','location',p->>'location','appearance',p->'appearance','connections',links,'favourites',games,'spotify',p->'spotify','xp','Coming soon',
    'stats',(select jsonb_build_object('games',count(*),'hours',coalesce(sum(hours),0),'source','Self-reported') from member_profile.library where owner_id=u),
    'gameActivities',jsonb_build_object('available',false));
  if p->>'avatarAssetId' is not null then dto:=dto||jsonb_build_object('avatarURL','/api/profile-media/'||(p->>'avatarAssetId')); end if;
  if p->'character'->>'kind'='custom' then dto:=dto||jsonb_build_object('characterURL','/api/profile-media/'||(p->'character'->>'assetId'));
  elsif p->'character'->>'kind'='gallery' then dto:=dto||jsonb_build_object('character',jsonb_build_object('galleryId',p->'character'->>'galleryId')); end if;
  insert into member_profile.overviews(owner_id,dto,revision) values(u,dto,rev) on conflict(owner_id) do update set dto=excluded.dto,revision=excluded.revision,updated_at=now();
end $$;
create function member_profile.save_profile(v jsonb,expected bigint,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); p jsonb; body jsonb; r jsonb; rev bigint; old_id uuid; begin
  perform member_profile.lock_member(u);
  p:=member_profile.normalize_profile(v,u,false); body:=jsonb_build_object('profile',p,'expectedRevision',expected);
  r:=member_profile.receipt(u,k,'profile',body); if r is not null then return r; end if;
  perform member_profile.normalize_profile(p,u,true);
  select profile_revision into rev from member_profile.state where owner_id=u;
  if expected is null or rev<>expected then raise exception 'REVISION_CONFLICT' using errcode='40001'; end if;
  if exists(select 1 from member_profile.content where owner_id=u and data->>'dob'<>p->>'dob') then raise exception 'DOB_IMMUTABLE' using errcode='22023'; end if;
  perform member_profile.consume(u);
  update member_profile.proofs pr set revoked_at=now() where pr.owner_id=u and revoked_at is null and not exists(select 1 from jsonb_array_elements((p->'socialLinks')||(p->'gamingLinks')) e where e->>'provider'=pr.provider and coalesce(e->>'label',e->>'handle')=pr.identity_label and e->>'url'=pr.identity_url);
  -- Serialize with reservations/cleanup via same account lock. Old objects survive failures.
  for old_id in select asset_id from member_profile.attachments where owner_id=u loop
    if old_id::text is distinct from p->>'avatarAssetId' and old_id::text is distinct from p->'character'->>'assetId' then
      update member_profile.assets set cleanup_after=now(),attached_at=null where id=old_id;
    end if;
  end loop;
  delete from member_profile.attachments where owner_id=u;
  insert into member_profile.attachments(owner_id,kind,asset_id)
    select u,a.kind,a.id from member_profile.assets a where a.owner_id=u and a.id::text in (p->>'avatarAssetId',p->'character'->>'assetId');
  update member_profile.assets set attached_at=now(),cleanup_after=null where id in(select asset_id from member_profile.attachments where owner_id=u);
  delete from member_profile.favourites where owner_id=u;
  insert into member_profile.favourites select u,value::uuid,ordinality::smallint from jsonb_array_elements_text(p->'favouriteGameIds') with ordinality;
  insert into member_profile.content(owner_id,data) values(u,p) on conflict(owner_id) do update set data=p,saved_at=now();
  update member_profile.state set profile_revision=profile_revision+1 where owner_id=u returning profile_revision into rev;
  perform member_profile.rebuild(u);
  return member_profile.finish(u,k,'profile',body,jsonb_build_object('profileRevision',rev));
end $$;
create function public.get_member_overview(username text) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid; result jsonb; begin
  if username is null or username !~ '^[a-z0-9][a-z0-9_]{2,23}$' then return null; end if;
  select a.user_id,o.dto into u,result from public.account_profiles a join member_profile.state s on s.owner_id=a.user_id join member_profile.overviews o on o.owner_id=a.user_id join auth.users au on au.id=a.user_id where a.username=get_member_overview.username and s.available and s.profile_revision>0 and au.deleted_at is null and (au.banned_until is null or au.banned_until<=now());
  if auth.uid() is not null and exists(select 1 from member_profile.blocks where (owner_id=u and target_id=auth.uid()) or (owner_id=auth.uid() and target_id=u)) then return null; end if;
  return result;
end $$;
revoke all on function public.get_member_overview(text) from public;
grant execute on function public.get_member_overview(text) to anon,authenticated,service_role;

create function member_profile.rename_username(chosen text,expected text,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb; r jsonb; current_name text; changed timestamptz; begin
  chosen:=lower(trim(chosen));
  if chosen is null or chosen !~ '^[a-z0-9][a-z0-9_]{2,23}$' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  perform member_profile.lock_member(u); body:=jsonb_build_object('username',chosen,'expectedUsername',expected);
  r:=member_profile.receipt(u,k,'rename',body); if r is not null then return r; end if;
  select username into current_name from public.account_profiles where user_id=u;
  if current_name is distinct from expected or chosen=current_name then raise exception 'REVISION_CONFLICT' using errcode='40001'; end if;
  select username_changed_at into changed from member_profile.state where owner_id=u;
  if changed is not null and now()<changed+interval '2160 hours' then raise exception 'RENAME_COOLDOWN' using errcode='54000'; end if;
  if exists(select 1 from public.account_profiles where username=chosen and user_id<>u) then raise exception 'USERNAME_TAKEN' using errcode='23505'; end if;
  perform member_profile.consume(u);
  update public.account_profiles set username=chosen where user_id=u;
  update member_profile.state set username_changed_at=now(),profile_revision=profile_revision+case when profile_revision>0 then 1 else 0 end where owner_id=u;
  perform member_profile.rebuild(u);
  return member_profile.finish(u,k,'rename',body,jsonb_build_object('username',chosen,'nextRenameAt',now()+interval '2160 hours'));
end $$;
create function member_profile.save_preferences(wishes boolean,expected bigint,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb:=jsonb_build_object('birthdayWishes',wishes,'expectedRevision',expected); r jsonb; rev bigint; begin
  perform member_profile.lock_member(u); r:=member_profile.receipt(u,k,'preferences',body); if r is not null then return r; end if;
  if wishes is null then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  insert into member_profile.preferences(owner_id) values(u) on conflict do nothing;
  select revision into rev from member_profile.preferences where owner_id=u;
  if expected is null or expected<>rev then raise exception 'REVISION_CONFLICT' using errcode='40001'; end if;
  perform member_profile.consume(u);
  update member_profile.preferences set birthday_wishes=wishes,revision=revision+1 where owner_id=u returning revision into rev;
  return member_profile.finish(u,k,'preferences',body,jsonb_build_object('revision',rev));
end $$;

create function member_profile.save_library(records jsonb,expected bigint,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb; r jsonb; e jsonb; c member_profile.catalog; rev bigint; rid uuid; ids uuid[]:='{}'; gids text[]:='{}'; normalized jsonb:='[]'; tag text; rank_name text; begin
  perform member_profile.lock_member(u);
  if jsonb_typeof(records) is distinct from 'array' or jsonb_array_length(records)>200 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  for e in select value from jsonb_array_elements(records) loop
    perform member_profile.keys(e,array['id','gameId','provider','gamertag','mode','status','hours','completion','rank','favorite']);
    if jsonb_typeof(e->'id')<>'string' or jsonb_typeof(e->'gameId')<>'string' or jsonb_typeof(e->'provider')<>'string' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    rid:=(e->>'id')::uuid;
    if rid=any(ids) or e->>'gameId'=any(gids) or exists(select 1 from member_profile.library where id=rid and owner_id<>u) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    ids:=array_append(ids,rid); gids:=array_append(gids,e->>'gameId');
    select * into c from member_profile.catalog where game_id=e->>'gameId' and provider=e->>'provider';
    if not found or e->>'mode' is distinct from 'manual' or e->>'status' is null or e->>'status' not in ('Playing','Played','Want to play') or jsonb_typeof(e->'favorite') is distinct from 'boolean' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    tag:=member_profile.text_value(e->'gamertag',0,60); rank_name:=member_profile.text_value(e->'rank',0,60);
    if rank_name<>'' and not(rank_name=any(c.ranks)) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    if e->'hours'<>'null'::jsonb and (jsonb_typeof(e->'hours')<>'number' or (e->>'hours')::numeric not between 0 and 100000) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    if e->'completion'<>'null'::jsonb and (jsonb_typeof(e->'completion')<>'number' or (e->>'completion')::numeric not between 0 and 100) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    if c.category='FPS' and e->'completion'<>'null'::jsonb or c.category<>'FPS' and rank_name<>'' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    normalized:=normalized||jsonb_build_array(e||jsonb_build_object('gamertag',tag,'rank',rank_name));
  end loop;
  body:=jsonb_build_object('records',normalized,'expectedRevision',expected); r:=member_profile.receipt(u,k,'library',body); if r is not null then return r; end if;
  select library_revision into rev from member_profile.state where owner_id=u;
  if expected is null or expected<>rev then raise exception 'REVISION_CONFLICT' using errcode='40001'; end if;
  perform member_profile.consume(u);
  delete from member_profile.library where owner_id=u and not(id=any(ids));
  for e in select value from jsonb_array_elements(normalized) loop
    insert into member_profile.library(id,owner_id,game_id,provider,gamertag,mode,status,hours,completion,rank,favorite)
      values((e->>'id')::uuid,u,e->>'gameId',e->>'provider',e->>'gamertag','manual',e->>'status',(e->>'hours')::numeric,(e->>'completion')::numeric,e->>'rank',(e->>'favorite')::boolean)
      on conflict(id) do update set game_id=excluded.game_id,provider=excluded.provider,gamertag=excluded.gamertag,status=excluded.status,hours=excluded.hours,completion=excluded.completion,rank=excluded.rank,favorite=excluded.favorite;
  end loop;
  update member_profile.state set library_revision=library_revision+1,profile_revision=profile_revision+case when profile_revision>0 then 1 else 0 end where owner_id=u returning library_revision into rev;
  -- Authoritative surviving ordered references, so stale owner drafts cannot resurrect deleted IDs.
  update member_profile.content set data=jsonb_set(data,'{favouriteGameIds}',coalesce((select jsonb_agg(game_record_id::text order by position) from member_profile.favourites where owner_id=u),'[]')) where owner_id=u;
  perform member_profile.rebuild(u);
  return member_profile.finish(u,k,'library',body,jsonb_build_object('libraryRevision',rev,'profileRevision',(select profile_revision from member_profile.state where owner_id=u)));
end $$;

create function member_profile.friend_action(action text,target uuid,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); lo uuid; hi uuid; body jsonb; result jsonb; rel member_profile.relationships; next_status text; begin
  if target is null or target=u or action not in ('send','accept','decline','cancel','remove','block','unblock') or action is null then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  lo:=least(u,target); hi:=greatest(u,target);
  -- Same ascending account lock order for groups, blocks and requests, avoiding cross-accept races.
  perform 1 from public.account_profiles where user_id in (lo,hi) order by user_id for update;
  if not exists(select 1 from public.account_profiles where user_id=target) then raise exception 'UNAVAILABLE' using errcode='22023'; end if;
  insert into member_profile.state(owner_id) values(u) on conflict do nothing;
  body:=jsonb_build_object('action',action,'target',target); result:=member_profile.receipt(u,k,'friend',body); if result is not null then return result; end if;
  perform member_profile.consume(u);
  select * into rel from member_profile.relationships where low_id=lo and high_id=hi;
  if action='block' then
    insert into member_profile.blocks values(u,target) on conflict do nothing;
    delete from member_profile.relationships where low_id=lo and high_id=hi;
    delete from member_profile.group_members where (owner_id=u and friend_id=target) or (owner_id=target and friend_id=u);
    update member_profile.state set groups_revision=groups_revision+1 where owner_id in (u,target);
    result:=jsonb_build_object('status','blocked');
  elsif action='unblock' then
    delete from member_profile.blocks where owner_id=u and target_id=target; result:=jsonb_build_object('status','none');
  else
    if exists(select 1 from member_profile.blocks where (owner_id=u and target_id=target) or (owner_id=target and target_id=u)) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
    if action='send' then
      if rel.status in ('pending','accepted') then raise exception 'REVISION_CONFLICT' using errcode='40001'; end if;
      if exists(select 1 from auth.users where id=target and (deleted_at is not null or banned_until>now())) or exists(select 1 from member_profile.state where owner_id=target and not available) then raise exception 'UNAVAILABLE' using errcode='22023'; end if;
      next_status:='pending';
    elsif action in ('accept','decline') then
      if rel.status is distinct from 'pending' or rel.requester_id=u then raise exception 'REVISION_CONFLICT' using errcode='40001'; end if;
      next_status:=case when action='accept' then 'accepted' else 'declined' end;
    elsif action='cancel' then
      if rel.status is distinct from 'pending' or rel.requester_id<>u then raise exception 'REVISION_CONFLICT' using errcode='40001'; end if;
      next_status:='cancelled';
    elsif action='remove' then
      if rel.status is distinct from 'accepted' then raise exception 'REVISION_CONFLICT' using errcode='40001'; end if;
      next_status:='removed';
    end if;
    insert into member_profile.relationships(low_id,high_id,requester_id,status) values(lo,hi,case when action='send' then u else rel.requester_id end,next_status)
      on conflict(low_id,high_id) do update set requester_id=excluded.requester_id,status=excluded.status,revision=member_profile.relationships.revision+1,updated_at=now();
    if next_status<>'accepted' then
      delete from member_profile.group_members where (owner_id=u and friend_id=target) or (owner_id=target and friend_id=u);
      update member_profile.state set groups_revision=groups_revision+1 where owner_id in (u,target);
    end if;
    result:=jsonb_build_object('status',next_status);
  end if;
  return member_profile.finish(u,k,'friend',body,result);
end $$;
create function member_profile.save_groups(v jsonb,expected bigint,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); e jsonb; f jsonb; gid uuid; fid uuid; gids uuid[]:='{}'; fids uuid[]; r jsonb; body jsonb; rev bigint; normalized jsonb:='[]'; begin
  if jsonb_typeof(v) is distinct from 'array' or jsonb_array_length(v)>20 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  for e in select value from jsonb_array_elements(v) loop
    perform member_profile.keys(e,array['id','name','friendIds']); gid:=(e->>'id')::uuid;
    if gid is null or gid=any(gids) or jsonb_typeof(e->'friendIds') is distinct from 'array' or jsonb_array_length(e->'friendIds')>200 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    gids:=array_append(gids,gid); fids:='{}';
    for f in select value from jsonb_array_elements(e->'friendIds') loop
      if jsonb_typeof(f)<>'string' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
      fid:=(f#>>'{}')::uuid;
      if fid=u or fid=any(fids) then raise exception 'FIELD_INVALID' using errcode='22023'; end if; fids:=array_append(fids,fid);
    end loop;
    normalized:=normalized||jsonb_build_array(jsonb_build_object('id',gid,'name',member_profile.text_value(e->'name',1,40),'friendIds',to_jsonb(fids)));
  end loop;
  -- Lock the owner AND all referenced peers in globally stable order before checking friendship.
  perform 1 from public.account_profiles where user_id=u or user_id in(select (fe.value#>>'{}')::uuid from jsonb_array_elements(normalized) ge cross join lateral jsonb_array_elements(ge.value->'friendIds') fe) order by user_id for update;
  insert into member_profile.state(owner_id) values(u) on conflict do nothing;
  body:=jsonb_build_object('groups',normalized,'expectedRevision',expected); r:=member_profile.receipt(u,k,'groups',body); if r is not null then return r; end if;
  select groups_revision into rev from member_profile.state where owner_id=u;
  if expected is null or rev<>expected then raise exception 'REVISION_CONFLICT' using errcode='40001'; end if;
  for e in select value from jsonb_array_elements(normalized) loop
    if exists(select 1 from member_profile.groups where id=(e->>'id')::uuid and owner_id<>u) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
    for f in select value from jsonb_array_elements(e->'friendIds') loop
      fid:=(f#>>'{}')::uuid;
      if not exists(select 1 from member_profile.relationships where low_id=least(u,fid) and high_id=greatest(u,fid) and status='accepted') then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    end loop;
  end loop;
  perform member_profile.consume(u);
  delete from member_profile.groups where owner_id=u;
  for e in select value from jsonb_array_elements(normalized) loop
    insert into member_profile.groups values((e->>'id')::uuid,u,e->>'name');
    insert into member_profile.group_members select u,(e->>'id')::uuid,(value#>>'{}')::uuid from jsonb_array_elements(e->'friendIds');
  end loop;
  update member_profile.state set groups_revision=groups_revision+1 where owner_id=u returning groups_revision into rev;
  return member_profile.finish(u,k,'groups',body,jsonb_build_object('revision',rev));
end $$;

create function member_profile.disconnect(provider text,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb:=jsonb_build_object('provider',provider); r jsonb; begin
  if provider is null or not(provider=any(array['youtube','instagram','x','github','discord','linkedin','website','twitch','kick','riot','steam','epic','xbox','playstation'])) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  perform member_profile.lock_member(u); r:=member_profile.receipt(u,k,'disconnect',body); if r is not null then return r; end if;
  perform member_profile.consume(u);
  update member_profile.proofs set revoked_at=now() where owner_id=u and proofs.provider=disconnect.provider and revoked_at is null;
  update member_profile.state set profile_revision=profile_revision+case when profile_revision>0 then 1 else 0 end where owner_id=u;
  perform member_profile.rebuild(u);
  return member_profile.finish(u,k,'disconnect',body,jsonb_build_object('status','unverified'));
end $$;
-- Privileged proof finalization requires propagated VERIFIED auth subject; accepts no owner argument.
-- Actual OAuth/state/token exchange is P3+ and MUST precede this database call.
create function member_profile.record_proof(provider text,external_id text,label text,url text,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb; r jsonb; begin
  label:=member_profile.text_value(to_jsonb(label),1,60); external_id:=member_profile.text_value(to_jsonb(external_id),1,256); url:=member_profile.text_value(to_jsonb(url),0,512);
  if not(provider=any(array['youtube','instagram','x','github','discord','linkedin','website','twitch','kick','riot','steam','epic','xbox','playstation'])) or provider is null or url<>'' and not member_profile.valid_link(provider,url) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  perform member_profile.lock_member(u); body:=jsonb_build_object('provider',provider,'externalId',external_id,'label',label,'url',url);
  r:=member_profile.receipt(u,k,'proof',body); if r is not null then return r; end if;
  if not exists(select 1 from member_profile.content c cross join lateral jsonb_array_elements((c.data->'socialLinks')||(c.data->'gamingLinks')) e where c.owner_id=u and e->>'provider'=record_proof.provider and coalesce(e->>'label',e->>'handle')=label and e->>'url'=url) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  perform member_profile.consume(u);
  update member_profile.proofs set revoked_at=now() where owner_id=u and proofs.provider=record_proof.provider and revoked_at is null;
  insert into member_profile.proofs(owner_id,provider,external_id,identity_label,identity_url) values(u,provider,external_id,label,url);
  update member_profile.state set profile_revision=profile_revision+1 where owner_id=u; perform member_profile.rebuild(u);
  return member_profile.finish(u,k,'proof',body,jsonb_build_object('status','verified'));
end $$;

create function member_profile.reserve_asset(kind text,mime text,input_size bigint,reservation bigint,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb; r jsonb; b member_profile.budgets; aid uuid:=gen_random_uuid(); begin
  if kind is null or kind not in ('avatar','character') or mime is null or input_size is null or reservation is null or reservation<=0
    or (kind='avatar' and (mime not in ('image/jpeg','image/png','image/webp') or input_size not between 1 and 10485760))
    or (kind='character' and (mime not in ('image/png','image/webp') or input_size not between 1 and 15728640)) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  perform member_profile.lock_member(u); body:=jsonb_build_object('kind',kind,'mime',mime,'inputBytes',input_size,'reservation',reservation);
  r:=member_profile.receipt(u,k,'asset',body); if r is not null then return r; end if;
  perform member_profile.consume(u,true); select * into b from member_profile.budgets where singleton for update;
  if b.storage_global_bytes is null or b.storage_per_member_bytes is null or b.staging_per_member is null or b.staging_ttl is null then raise exception 'LIMITS_UNCONFIGURED' using errcode='55000'; end if;
  if (select coalesce(sum(reserved_bytes),0) from member_profile.assets where status<>'deleted')+reservation>b.storage_global_bytes
    or (select coalesce(sum(reserved_bytes),0) from member_profile.assets where owner_id=u and status<>'deleted')+reservation>b.storage_per_member_bytes
    or (select count(*) from member_profile.assets where owner_id=u and status in ('staged','processing','ready') and attached_at is null)>=b.staging_per_member then raise exception 'RATE_LIMITED' using errcode='54000'; end if;
  insert into member_profile.assets(id,owner_id,kind,storage_key,reserved_bytes,input_mime,input_bytes,expires_at) values(aid,u,kind,u::text||'/'||aid::text||'.webp',reservation,mime,input_size,now()+b.staging_ttl);
  return member_profile.finish(u,k,'asset',body,jsonb_build_object('assetId',aid,'status','staged'));
end $$;
create function member_profile.finalize_asset(aid uuid,bytes bigint,w integer,h integer,input_width integer,input_height integer,frames integer,moderation_approved boolean,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb; r jsonb; a member_profile.assets; begin
  perform member_profile.lock_member(u); body:=jsonb_build_object('assetId',aid,'bytes',bytes,'width',w,'height',h,'inputWidth',input_width,'inputHeight',input_height,'frames',frames,'approved',moderation_approved);
  r:=member_profile.receipt(u,k,'finalize',body); if r is not null then return r; end if;
  select * into a from member_profile.assets where id=aid and owner_id=u for update;
  if not found then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if a.status not in ('staged','processing') or a.expires_at<=now() or moderation_approved is distinct from true or frames is distinct from 1 or input_width is null or input_height is null or input_width not between 1 and 10000 or input_height not between 1 and 10000 or input_width::bigint*input_height>40000000 or bytes is null or bytes<=0 or bytes>a.reserved_bytes or w is null or h is null or w<=0 or h<=0 or (a.kind='avatar' and (w<>512 or h<>512)) or (a.kind='character' and greatest(w,h)>1600) then raise exception 'IMAGE_INVALID' using errcode='22023'; end if;
  perform member_profile.consume(u);
  update member_profile.assets set status='ready',output_bytes=bytes,width=w,height=h where id=aid;
  return member_profile.finish(u,k,'finalize',body,jsonb_build_object('assetId',aid,'status','ready'));
end $$;
create function member_profile.authorize_media(aid uuid) returns text language plpgsql security definer set search_path='' as $$
declare a member_profile.assets; begin
  select * into a from member_profile.assets where id=aid and status='ready';
  if not found then return null; end if;
  if not exists(select 1 from member_profile.state s join auth.users u on u.id=s.owner_id where s.owner_id=a.owner_id and s.available and u.deleted_at is null and (u.banned_until is null or u.banned_until<=now())) then return null; end if;
  if auth.uid()=a.owner_id then return a.storage_key; end if;
  if exists(select 1 from member_profile.blocks where (owner_id=a.owner_id and target_id=auth.uid()) or (owner_id=auth.uid() and target_id=a.owner_id)) then return null; end if;
  if exists(select 1 from member_profile.attachments at join member_profile.overviews o on o.owner_id=at.owner_id where at.asset_id=aid and at.owner_id=a.owner_id) then return a.storage_key; end if;
  return null;
end $$;
-- Claim cleanup under SAME owner lock as Save; status changes prevent reattachment.
-- P3 worker must delete object, then acknowledge. Failed deletion retains quota and tracked retry.
create function member_profile.claim_cleanup(aid uuid,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); a member_profile.assets; body jsonb:=jsonb_build_object('assetId',aid); r jsonb; begin
  perform member_profile.lock_member(u); r:=member_profile.receipt(u,k,'cleanup',body); if r is not null then return r; end if;
  select * into a from member_profile.assets where id=aid and owner_id=u for update;
  if not found or a.status='deleted' or exists(select 1 from member_profile.attachments where asset_id=aid) or (a.cleanup_after is null and a.expires_at>now()) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  update member_profile.assets set status='delete_pending' where id=aid;
  return member_profile.finish(u,k,'cleanup',body,jsonb_build_object('assetId',aid,'status','delete_pending'));
end $$;
create function member_profile.acknowledge_cleanup(aid uuid,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb:=jsonb_build_object('assetId',aid); r jsonb; begin
  perform member_profile.lock_member(u); r:=member_profile.receipt(u,k,'cleanup_ack',body); if r is not null then return r; end if;
  if not exists(select 1 from member_profile.assets where id=aid and owner_id=u and status='delete_pending') or exists(select 1 from member_profile.attachments where asset_id=aid) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  update member_profile.assets set status='deleted' where id=aid;
  return member_profile.finish(u,k,'cleanup_ack',body,jsonb_build_object('status','deleted'));
end $$;

-- Separate committed admission for P3 requests BEFORE expensive decode/network work.
-- Calling this within the subsequent failing transaction would roll it back: forbidden in P3.
create function member_profile.admit_attempt(category text,k uuid) returns jsonb language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb:=jsonb_build_object('category',category); r jsonb; begin
  if category is null or category not in ('request','upload_processing') then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  perform member_profile.lock_member(u); r:=member_profile.receipt(u,k,'admission',body); if r is not null then return r; end if;
  perform member_profile.consume(u,category='upload_processing');
  return member_profile.finish(u,k,'admission',body,jsonb_build_object('admitted',true));
end $$;

-- Bucket creation is additive and conflicts abort, never silently alters an existing bucket.
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
values('profile-media','profile-media',false,15728640,array['image/webp']);
-- RESTRICTIVE policies deny this bucket even if a pre-existing permissive policy spans all buckets.
create policy member_media_client_deny on storage.objects as restrictive for all to anon,authenticated
  using(bucket_id<>'profile-media') with check(bucket_id<>'profile-media');
create policy member_media_bucket_deny on storage.buckets as restrictive for all to anon,authenticated
  using(id<>'profile-media') with check(id<>'profile-media');

revoke all on all functions in schema member_profile from public,anon,authenticated,service_role;
grant execute on function member_profile.save_profile(jsonb,bigint,uuid),member_profile.rename_username(text,text,uuid),member_profile.save_preferences(boolean,bigint,uuid),member_profile.save_library(jsonb,bigint,uuid),member_profile.friend_action(text,uuid,uuid),member_profile.save_groups(jsonb,bigint,uuid),member_profile.disconnect(text,uuid) to authenticated;
grant execute on function member_profile.record_proof(text,text,text,text,uuid),member_profile.reserve_asset(text,text,bigint,bigint,uuid),member_profile.finalize_asset(uuid,bigint,integer,integer,integer,integer,integer,boolean,uuid),member_profile.authorize_media(uuid),member_profile.claim_cleanup(uuid,uuid),member_profile.acknowledge_cleanup(uuid,uuid),member_profile.admit_attempt(text,uuid) to service_role;
-- BEGIN APPROVED METADATA SNAPSHOT
-- Generated from approved P1 gallery/catalog and rank lists; no member/sample records.
insert into member_profile.gallery(id,asset_path) values
('minecraft-alex','/assets/profile-design/characters/minecraft-alex.webp'),
('minecraft-alex-cheering','/assets/profile-design/characters/minecraft-alex-cheering.webp'),
('minecraft-alex-pointing','/assets/profile-design/characters/minecraft-alex-pointing.webp'),
('minecraft-alex-running','/assets/profile-design/characters/minecraft-alex-running.webp'),
('minecraft-herobrine','/assets/profile-design/characters/minecraft-herobrine.webp'),
('minecraft-jeb_','/assets/profile-design/characters/minecraft-jeb_.webp'),
('minecraft-notch','/assets/profile-design/characters/minecraft-notch.webp'),
('minecraft-steve','/assets/profile-design/characters/minecraft-steve.webp'),
('minecraft-steve-running','/assets/profile-design/characters/minecraft-steve-running.webp'),
('minecraft-steve-walking','/assets/profile-design/characters/minecraft-steve-walking.webp'),
('minecraft-steve-waving','/assets/profile-design/characters/minecraft-steve-waving.webp'),
('cs2-agent-4619','/assets/profile-design/characters/cs2-agent-4619.webp'),
('cs2-agent-4680','/assets/profile-design/characters/cs2-agent-4680.webp'),
('others-CID_A_062_Athena_Commando_F_Alchemy_XD6GP','/assets/profile-design/characters/others-CID_A_062_Athena_Commando_F_Alchemy_XD6GP.webp'),
('souls-artorias','/assets/profile-design/characters/souls-artorias.webp'),
('cs2-agent-4613','/assets/profile-design/characters/cs2-agent-4613.webp'),
('others-CID_A_221_Athena_Commando_M_Relish_8364H','/assets/profile-design/characters/others-CID_A_221_Athena_Commando_M_Relish_8364H.webp'),
('others-CID_A_024_Athena_Commando_F_Skirmish_QW2BQ','/assets/profile-design/characters/others-CID_A_024_Athena_Commando_F_Skirmish_QW2BQ.webp'),
('others-Character_HighBeam','/assets/profile-design/characters/others-Character_HighBeam.webp'),
('others-Character_FallValleyCharge','/assets/profile-design/characters/others-Character_FallValleyCharge.webp'),
('cs2-agent-4711','/assets/profile-design/characters/cs2-agent-4711.webp'),
('others-Character_RedPepper','/assets/profile-design/characters/others-Character_RedPepper.webp'),
('others-CID_A_376_Athena_Commando_F_JourneyMentor_66VFP','/assets/profile-design/characters/others-CID_A_376_Athena_Commando_F_JourneyMentor_66VFP.webp'),
('others-CID_A_363_Athena_Commando_M_Journey','/assets/profile-design/characters/others-CID_A_363_Athena_Commando_M_Journey.webp'),
('others-Character_MagicMeadow','/assets/profile-design/characters/others-Character_MagicMeadow.webp'),
('others-Character_CrimsonPeak','/assets/profile-design/characters/others-Character_CrimsonPeak.webp'),
('others-CID_A_222_Athena_Commando_F_Relish_G6S5T','/assets/profile-design/characters/others-CID_A_222_Athena_Commando_F_Relish_G6S5T.webp'),
('others-CID_964_Athena_Commando_M_Historian_869BC','/assets/profile-design/characters/others-CID_964_Athena_Commando_M_Historian_869BC.webp'),
('others-CID_A_040_Athena_Commando_F_Temple','/assets/profile-design/characters/others-CID_A_040_Athena_Commando_F_Temple.webp'),
('others-Character_FallValleyBlink','/assets/profile-design/characters/others-Character_FallValleyBlink.webp'),
('others-CID_971_Athena_Commando_M_Jupiter_S0Z6M','/assets/profile-design/characters/others-CID_971_Athena_Commando_M_Jupiter_S0Z6M.webp'),
('others-Character_FalseVulture','/assets/profile-design/characters/others-Character_FalseVulture.webp'),
('cs2-agent-4718','/assets/profile-design/characters/cs2-agent-4718.webp'),
('others-CID_A_023_Athena_Commando_M_Skirmish_W1N7H','/assets/profile-design/characters/others-CID_A_023_Athena_Commando_M_Skirmish_W1N7H.webp'),
('cs2-agent-4726','/assets/profile-design/characters/cs2-agent-4726.webp'),
('souls-solaire','/assets/profile-design/characters/souls-solaire.webp'),
('others-Character_AbstractMirror_Rogue','/assets/profile-design/characters/others-Character_AbstractMirror_Rogue.webp'),
('others-Character_FishBowl','/assets/profile-design/characters/others-Character_FishBowl.webp'),
('valorant-41fb69c1-4189-7b37-f117-bcaf1e96f1bf','/assets/profile-design/characters/valorant-41fb69c1-4189-7b37-f117-bcaf1e96f1bf.webp'),
('valorant-5f8d3a7f-467b-97f3-062c-13acf203c006','/assets/profile-design/characters/valorant-5f8d3a7f-467b-97f3-062c-13acf203c006.webp'),
('valorant-9f0d8ba9-4140-b941-57d3-a7ad57c6b417','/assets/profile-design/characters/valorant-9f0d8ba9-4140-b941-57d3-a7ad57c6b417.webp'),
('valorant-22697a3d-45bf-8dd7-4fec-84a9e28c69d7','/assets/profile-design/characters/valorant-22697a3d-45bf-8dd7-4fec-84a9e28c69d7.webp'),
('valorant-1dbf2edd-4729-0984-3115-daa5eed44993','/assets/profile-design/characters/valorant-1dbf2edd-4729-0984-3115-daa5eed44993.webp'),
('valorant-117ed9e3-49f3-6512-3ccf-0cada7e3823b','/assets/profile-design/characters/valorant-117ed9e3-49f3-6512-3ccf-0cada7e3823b.webp'),
('valorant-cc8b64c8-4b25-4ff9-6e7f-37b4da43d235','/assets/profile-design/characters/valorant-cc8b64c8-4b25-4ff9-6e7f-37b4da43d235.webp'),
('valorant-dade69b4-4f5a-8528-247b-219e5a1facd6','/assets/profile-design/characters/valorant-dade69b4-4f5a-8528-247b-219e5a1facd6.webp'),
('valorant-e370fa57-4757-3604-3648-499e1f642d3f','/assets/profile-design/characters/valorant-e370fa57-4757-3604-3648-499e1f642d3f.webp'),
('valorant-95b78ed7-4637-86d9-7e41-71ba8c293152','/assets/profile-design/characters/valorant-95b78ed7-4637-86d9-7e41-71ba8c293152.webp'),
('valorant-0e38b510-41a8-5780-5e8f-568b2a4f2d6c','/assets/profile-design/characters/valorant-0e38b510-41a8-5780-5e8f-568b2a4f2d6c.webp'),
('valorant-add6443a-41bd-e414-f6ad-e58d267f4e95','/assets/profile-design/characters/valorant-add6443a-41bd-e414-f6ad-e58d267f4e95.webp'),
('valorant-601dbbe7-43ce-be57-2a40-4abd24953621','/assets/profile-design/characters/valorant-601dbbe7-43ce-be57-2a40-4abd24953621.webp'),
('valorant-1e58de9c-4950-5125-93e9-a0aee9f98746','/assets/profile-design/characters/valorant-1e58de9c-4950-5125-93e9-a0aee9f98746.webp'),
('valorant-7c8a4701-4de6-9355-b254-e09bc2a34b72','/assets/profile-design/characters/valorant-7c8a4701-4de6-9355-b254-e09bc2a34b72.webp'),
('valorant-bb2a4828-46eb-8cd1-e765-15848195d751','/assets/profile-design/characters/valorant-bb2a4828-46eb-8cd1-e765-15848195d751.webp'),
('valorant-8e253930-4c05-31dd-1b6c-968525494517','/assets/profile-design/characters/valorant-8e253930-4c05-31dd-1b6c-968525494517.webp'),
('valorant-eb93336a-449b-9c1b-0a54-a891f7921d69','/assets/profile-design/characters/valorant-eb93336a-449b-9c1b-0a54-a891f7921d69.webp'),
('valorant-f94c3b30-42be-e959-889c-5aa313dba261','/assets/profile-design/characters/valorant-f94c3b30-42be-e959-889c-5aa313dba261.webp'),
('valorant-a3bfb853-43b2-7238-a4f1-ad90e9e46bcc','/assets/profile-design/characters/valorant-a3bfb853-43b2-7238-a4f1-ad90e9e46bcc.webp'),
('valorant-569fdd95-4d10-43ab-ca70-79becc718b46','/assets/profile-design/characters/valorant-569fdd95-4d10-43ab-ca70-79becc718b46.webp'),
('valorant-6f2a04ca-43e0-be17-7f36-b3908627744d','/assets/profile-design/characters/valorant-6f2a04ca-43e0-be17-7f36-b3908627744d.webp'),
('valorant-320b2a48-4d9b-a075-30f1-1f93a9b638fa','/assets/profile-design/characters/valorant-320b2a48-4d9b-a075-30f1-1f93a9b638fa.webp'),
('valorant-b444168c-4e35-8076-db47-ef9bf368f384','/assets/profile-design/characters/valorant-b444168c-4e35-8076-db47-ef9bf368f384.webp'),
('valorant-92eeef5d-43b5-1d4a-8d03-b3927a09034b','/assets/profile-design/characters/valorant-92eeef5d-43b5-1d4a-8d03-b3927a09034b.webp'),
('valorant-707eab51-4836-f488-046a-cda6bf494859','/assets/profile-design/characters/valorant-707eab51-4836-f488-046a-cda6bf494859.webp'),
('valorant-efba5359-4016-a1e5-7626-b1ae76895940','/assets/profile-design/characters/valorant-efba5359-4016-a1e5-7626-b1ae76895940.webp'),
('valorant-df1cb487-4902-002e-5c17-d28e83e78588','/assets/profile-design/characters/valorant-df1cb487-4902-002e-5c17-d28e83e78588.webp'),
('valorant-7f94d92c-4234-0a36-9646-3a87eb8b5c89','/assets/profile-design/characters/valorant-7f94d92c-4234-0a36-9646-3a87eb8b5c89.webp');
insert into member_profile.catalog(game_id,provider,title,category,ranks) values
('valorant','riot','VALORANT','FPS',array['Unranked','Iron 1','Iron 2','Iron 3','Bronze 1','Bronze 2','Bronze 3','Silver 1','Silver 2','Silver 3','Gold 1','Gold 2','Gold 3','Platinum 1','Platinum 2','Platinum 3','Diamond 1','Diamond 2','Diamond 3','Ascendant 1','Ascendant 2','Ascendant 3','Immortal 1','Immortal 2','Immortal 3','Radiant']::text[]),
('cyberpunk','steam','Cyberpunk 2077','AAA',array[]::text[]),
('elden','steam','Elden Ring','Souls',array[]::text[]),
('rdr','steam','Red Dead Redemption 2','AAA',array[]::text[]),
('hades','steam','Hades','Arcade',array[]::text[]),
('cs2','steam','Counter-Strike 2','FPS',array['Unranked','Silver I','Silver II','Silver III','Silver IV','Silver Elite','Silver Elite Master','Gold Nova I','Gold Nova II','Gold Nova III','Gold Nova Master','Master Guardian I','Master Guardian II','Master Guardian Elite','Distinguished Master Guardian','Legendary Eagle','Legendary Eagle Master','Supreme Master First Class','Global Elite']::text[]),
('apex','steam','Apex Legends™','FPS',array['Unranked','Rookie','Bronze','Silver','Gold','Platinum','Diamond','Master','Apex Predator']::text[]),
('overwatch','steam','Overwatch®','FPS',array['Unranked','Bronze','Silver','Gold','Platinum','Diamond','Master','Grandmaster','Champion']::text[]),
('destiny','steam','Destiny 2','FPS',array['Unranked','Copper','Bronze','Silver','Gold','Platinum','Adept','Ascendant']::text[]),
('rainbow-six','steam','Tom Clancy''s Rainbow Six Siege','FPS',array['Unranked','Copper','Bronze','Silver','Gold','Platinum','Emerald','Diamond','Champion']::text[]),
('halo','steam','Halo Infinite','FPS',array['Unranked','Bronze','Silver','Gold','Platinum','Diamond','Onyx']::text[]),
('the-finals','steam','THE FINALS','FPS',array['Unranked','Bronze','Silver','Gold','Platinum','Diamond','Ruby']::text[]),
('warframe','steam','Warframe','AAA',array[]::text[]),
('stardew','steam','Stardew Valley','Arcade',array[]::text[]),
('dead-cells','steam','Dead Cells','Arcade',array[]::text[]),
('sekiro','steam','Sekiro™: Shadows Die Twice - GOTY Edition','Souls',array[]::text[]),
('dark-souls-3','steam','DARK SOULS™ III','Souls',array[]::text[]),
('skyrim','steam','The Elder Scrolls V: Skyrim Special Edition','AAA',array[]::text[]),
('witcher-3','steam','The Witcher 3: Wild Hunt — Remastered','AAA',array[]::text[]),
('god-of-war','steam','God of War','AAA',array[]::text[]),
('terraria','steam','Terraria','Arcade',array[]::text[]),
('hollow-knight','steam','Hollow Knight','Arcade',array[]::text[]),
('no-mans-sky','steam','No Man''s Sky','AAA',array[]::text[]);
-- END APPROVED METADATA SNAPSHOT
commit;
