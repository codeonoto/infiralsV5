begin;
-- Short-lived authorization handshakes. No access/refresh tokens are stored.
create table if not exists member_profile.connection_flows (
  id uuid primary key,
  owner_id uuid not null references auth.users(id) on delete cascade,
  provider text not null check (provider in ('youtube','discord','github','twitch','x','kick','steam')),
  state_hash text not null unique,
  browser_hash text not null,
  verifier text,
  status text not null default 'pending' check(status in ('pending','exchanging','authorized','failed','saved')),
  identity jsonb,
  error_code text,
  expires_at timestamptz not null default now()+interval '10 minutes',
  created_at timestamptz not null default now()
);
create index if not exists connection_flows_owner on member_profile.connection_flows(owner_id,created_at);
alter table member_profile.connection_flows enable row level security;
revoke all on member_profile.connection_flows from public,anon,authenticated;
grant select,insert,update,delete on member_profile.connection_flows to service_role;
commit;
