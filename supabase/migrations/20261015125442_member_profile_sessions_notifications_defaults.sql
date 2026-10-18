begin;
-- Free custom session controls. Never return refresh tokens, JWTs or raw IPs.
create table if not exists member_profile.session_devices (
 session_id uuid primary key references auth.sessions(id) on delete cascade,
 owner_id uuid not null references auth.users(id) on delete cascade,
 user_agent text not null check(length(user_agent)<=512),seen_at timestamptz not null default now()
);
alter table member_profile.session_devices enable row level security;
revoke all on member_profile.session_devices from public,anon,authenticated,service_role;
create or replace function member_profile.member_sessions(current_id uuid,agent text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.verify_member(); result jsonb; begin
 if not member_profile.verify_session(current_id) then raise exception 'SESSION_EXPIRED' using errcode='42501'; end if;
 if agent is null or length(agent)>512 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
 insert into member_profile.session_devices(session_id,owner_id,user_agent) values(current_id,u,agent)
 on conflict(session_id) do update set user_agent=excluded.user_agent,seen_at=now() where session_devices.owner_id=u;
 select coalesce(jsonb_agg(jsonb_build_object('id',s.id,'current',s.id=current_id,'agent',coalesce(nullif(d.user_agent,''),to_jsonb(s)->>'user_agent',''),'createdAt',to_jsonb(s)->>'created_at','lastSeenAt',coalesce(to_jsonb(d)->>'seen_at',to_jsonb(s)->>'refreshed_at',to_jsonb(s)->>'updated_at',to_jsonb(s)->>'created_at')) order by (s.id=current_id) desc,coalesce(d.seen_at,(to_jsonb(s)->>'created_at')::timestamptz) desc),'[]') into result
 from auth.sessions s left join member_profile.session_devices d on d.session_id=s.id and d.owner_id=u
 where s.user_id=u and (s.not_after is null or s.not_after>now());
 return result;
end $$;
create or replace function member_profile.revoke_member_session(current_id uuid,target_id uuid,others boolean) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.verify_member(); n integer; begin
 if not member_profile.verify_session(current_id) then raise exception 'SESSION_EXPIRED' using errcode='42501'; end if;
 if others is null or (not others and target_id is null) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
 if others then delete from auth.sessions where user_id=u and id<>current_id;
 else
  if not exists(select 1 from auth.sessions where id=target_id and user_id=u) then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  delete from auth.sessions where user_id=u and id=target_id;
 end if;
 get diagnostics n=row_count;
 return jsonb_build_object('removed',n,'currentRemoved',not others and target_id=current_id);
end $$;
revoke all on function member_profile.member_sessions(uuid,text),member_profile.revoke_member_session(uuid,uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function member_profile.member_sessions(uuid,text),member_profile.revoke_member_session(uuid,uuid,boolean) to service_role;

-- New opt-outs remain opt-outs. A newly linked Discord identity starts visible.
create or replace function member_profile.default_discord_visibility(u uuid) returns void
language plpgsql security definer set search_path='' as $$
declare i jsonb; external text; begin
 if to_regclass('member_profile.discord_visibility') is null then return; end if;
 select to_jsonb(a) into i from auth.identities a where a.user_id=u and a.provider='discord' limit 1;
 external:=coalesce(i->>'provider_id',i->'identity_data'->>'provider_id',i->'identity_data'->>'sub');
 if i is null or external is null or external !~ '^[0-9]{17,20}$' then return; end if;
 insert into member_profile.discord_visibility(owner_id,discord_id,identity_key,visible) values(u,external,coalesce(i->>'id',i->>'identity_id'),true)
 on conflict(owner_id) do update set discord_id=excluded.discord_id,identity_key=excluded.identity_key,visible=true,updated_at=now()
 where discord_visibility.identity_key is distinct from excluded.identity_key;
end $$;
create or replace function member_profile.ensure_discord_visibility_default() returns void
language sql security definer set search_path='' as $$ select member_profile.default_discord_visibility(member_profile.verify_member()) $$;
create or replace function member_profile.discord_identity_default() returns trigger
language plpgsql security definer set search_path='' as $$ begin
 if new.provider='discord' then perform member_profile.default_discord_visibility(new.user_id); end if;return new;
end $$;
drop trigger if exists member_discord_identity_default on auth.identities;
create trigger member_discord_identity_default after insert on auth.identities for each row execute function member_profile.discord_identity_default();
revoke all on function member_profile.default_discord_visibility(uuid),member_profile.ensure_discord_visibility_default(),member_profile.discord_identity_default() from public,anon,authenticated,service_role;
grant execute on function member_profile.ensure_discord_visibility_default() to service_role;
do $$ declare u uuid; begin
 if to_regclass('member_profile.discord_visibility') is not null then
  for u in select distinct user_id from auth.identities where provider='discord' loop perform member_profile.default_discord_visibility(u); end loop;
 end if;
end $$;

alter table member_profile.preferences alter column birthday_wishes set default true;
update member_profile.preferences set birthday_wishes=true where revision=0;
alter table member_profile.preferences drop constraint if exists preferences_notifications_check;
alter table member_profile.preferences add constraint preferences_notifications_check check(
 jsonb_typeof(notifications)='object' and notifications ?& array['community','games'] and notifications-array['community','games','requests','mentions','system']='{}'::jsonb
 and jsonb_typeof(notifications->'community')='boolean' and jsonb_typeof(notifications->'games')='boolean'
 and (not notifications?'requests' or jsonb_typeof(notifications->'requests')='boolean')
 and (not notifications?'mentions' or jsonb_typeof(notifications->'mentions')='boolean')
 and (not notifications?'system' or jsonb_typeof(notifications->'system')='boolean'));
alter table member_profile.preferences alter column notifications set default '{"community":true,"games":true,"requests":true,"mentions":true,"system":true}'::jsonb;
create or replace function member_profile.save_preferences(wishes boolean,expected bigint,k uuid,notices jsonb) returns jsonb
language plpgsql security definer set search_path='' as $$
declare u uuid:=member_profile.require_member(); body jsonb:=jsonb_build_object('birthdayWishes',wishes,'expectedRevision',expected,'notifications',notices); r jsonb; rev bigint; normalized jsonb; begin
 perform member_profile.lock_member(u);r:=member_profile.receipt(u,k,'preferences',body);if r is not null then return r;end if;
 if wishes is null or notices is null or jsonb_typeof(notices)<>'object' then raise exception 'FIELD_INVALID' using errcode='22023';end if;
 if notices ?| array['requests','mentions','system'] then perform member_profile.keys(notices,array['community','games','requests','mentions','system']);
 else perform member_profile.keys(notices,array['community','games']);end if;
 if exists(select 1 from jsonb_each(notices) e where jsonb_typeof(e.value)<>'boolean') then raise exception 'FIELD_INVALID' using errcode='22023';end if;
 normalized:=notices||jsonb_build_object('requests',coalesce(notices->'requests',notices->'community'),'mentions',coalesce(notices->'mentions',notices->'community'),'system',coalesce(notices->'system','true'::jsonb));
 insert into member_profile.preferences(owner_id) values(u) on conflict do nothing;
 select revision into rev from member_profile.preferences where owner_id=u;
 if expected is null or expected<>rev then raise exception 'REVISION_CONFLICT' using errcode='40001';end if;
 perform member_profile.consume(u);
 update member_profile.preferences set birthday_wishes=wishes,notifications=normalized,revision=revision+1 where owner_id=u returning revision into rev;
 return member_profile.finish(u,k,'preferences',body,jsonb_build_object('revision',rev));
end $$;
revoke all on function member_profile.save_preferences(boolean,bigint,uuid,jsonb) from public,anon;
grant execute on function member_profile.save_preferences(boolean,bigint,uuid,jsonb) to authenticated;

create table if not exists member_profile.notification_history (
 id uuid primary key default gen_random_uuid(),owner_id uuid not null references public.account_profiles(user_id) on delete cascade,
 event_key text not null,category text not null check(category in ('requests','mentions','system')),
 title text not null check(length(title)<=200),section text not null check(section in ('account','public-profile','socials','favourites','notifications')),
 created_at timestamptz not null default now(),unique(owner_id,event_key)
);
alter table member_profile.notification_history enable row level security;
revoke all on member_profile.notification_history from public,anon,authenticated,service_role;
grant select on member_profile.notification_history to service_role;
create index if not exists notification_history_owner_at on member_profile.notification_history(owner_id,created_at desc,id desc);
create index if not exists notification_history_category on member_profile.notification_history(owner_id,category,created_at desc);
create or replace function member_profile.add_notification(u uuid,event text,kind text,heading text,destination text,at timestamptz) returns void
language plpgsql security definer set search_path='' as $$
declare pref jsonb; begin
 if at<now()-interval '28 days' then return;end if;
 select notifications into pref from member_profile.preferences where owner_id=u;
 if kind='requests' and not coalesce((pref->>'requests')::boolean,(pref->>'community')::boolean,true) then return;end if;
 if kind='mentions' and not coalesce((pref->>'mentions')::boolean,true) then return;end if;
 if kind='system' and not coalesce((pref->>'system')::boolean,true) then return;end if;
 insert into member_profile.notification_history(owner_id,event_key,category,title,section,created_at) values(u,event,kind,heading,destination,at) on conflict(owner_id,event_key) do nothing;
 delete from member_profile.notification_history where owner_id=u and created_at<now()-interval '28 days';
end $$;
create or replace function member_profile.notification_from_operation() returns trigger
language plpgsql security definer set search_path='' as $$
declare heading text; destination text; pref jsonb; begin
 heading:=case new.operation when 'profile' then 'Public profile updated' when 'rename' then 'Username changed' when 'disconnect' then 'Connection removed' when 'preferences' then 'Notification preferences updated' when 'groups' then 'Private groups updated' when 'friend' then 'Friend settings updated' when 'library' then 'My Games saved' end;
 if heading is null then return new;end if;
 select notifications into pref from member_profile.preferences where owner_id=new.owner_id;
 if new.operation='library' and not coalesce((pref->>'games')::boolean,true) then return new;end if;
 if new.operation in ('groups','friend') and not coalesce((pref->>'community')::boolean,true) then return new;end if;
 destination:=case new.operation when 'library' then 'favourites' when 'groups' then 'socials' when 'friend' then 'socials' when 'preferences' then 'notifications' when 'rename' then 'account' else 'public-profile' end;
 perform member_profile.add_notification(new.owner_id,new.request_key::text,'system',heading,destination,new.created_at);return new;
end $$;
create or replace function member_profile.notification_from_request() returns trigger
language plpgsql security definer set search_path='' as $$
declare recipient uuid; name text; begin
 if new.status<>'pending' then return new;end if;
 if tg_op='UPDATE' and old.status='pending' and old.requester_id=new.requester_id then return new;end if;
 recipient:=case when new.requester_id=new.low_id then new.high_id else new.low_id end;
 if exists(select 1 from member_profile.blocks where (owner_id=recipient and target_id=new.requester_id) or (target_id=recipient and owner_id=new.requester_id)) then return new;end if;
 select username into name from public.account_profiles where user_id=new.requester_id;
 perform member_profile.add_notification(recipient,'request:'||new.requester_id::text||':'||new.updated_at::text,'requests','@'||name||' sent a friend request','socials',new.updated_at);return new;
end $$;
drop trigger if exists member_notification_operation on member_profile.operations;
create trigger member_notification_operation after insert on member_profile.operations for each row execute function member_profile.notification_from_operation();
drop trigger if exists member_notification_request on member_profile.relationships;
create trigger member_notification_request after insert or update on member_profile.relationships for each row execute function member_profile.notification_from_request();
create or replace function member_profile.prune_notification_history() returns integer
language plpgsql security definer set search_path='' as $$ declare n integer;begin
 with expired as(select id from member_profile.notification_history where created_at<now()-interval '28 days' limit 1000) delete from member_profile.notification_history h using expired e where h.id=e.id;
 get diagnostics n=row_count;return n;
end $$;
revoke all on function member_profile.add_notification(uuid,text,text,text,text,timestamptz),member_profile.notification_from_operation(),member_profile.notification_from_request(),member_profile.prune_notification_history() from public,anon,authenticated,service_role;
grant execute on function member_profile.prune_notification_history() to service_role;
-- Backfill factual confirmed account actions, never fabricate provider activity.
insert into member_profile.notification_history(owner_id,event_key,category,title,section,created_at)
select owner_id,request_key::text,'system',case operation when 'profile' then 'Public profile updated' when 'rename' then 'Username changed' when 'disconnect' then 'Connection removed' when 'preferences' then 'Notification preferences updated' when 'groups' then 'Private groups updated' when 'friend' then 'Friend settings updated' when 'library' then 'My Games saved' end,
case operation when 'library' then 'favourites' when 'groups' then 'socials' when 'friend' then 'socials' when 'preferences' then 'notifications' when 'rename' then 'account' else 'public-profile' end,created_at
from member_profile.operations where created_at>=now()-interval '28 days' and operation in ('profile','rename','disconnect','preferences','groups','friend','library') on conflict(owner_id,event_key) do nothing;
commit;
