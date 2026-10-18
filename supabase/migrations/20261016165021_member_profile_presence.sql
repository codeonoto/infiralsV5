create table if not exists member_profile.presence (
 owner_id uuid primary key references public.account_profiles(user_id) on delete cascade,
 last_seen timestamptz not null default now()
);
alter table member_profile.presence enable row level security;
revoke all on member_profile.presence from public,anon,authenticated;
grant select,insert,update on member_profile.presence to service_role;
