begin;
create table member_profile.manual_connection_counts (
 owner_id uuid not null references auth.users(id) on delete cascade,
 provider text not null check(provider in ('youtube','instagram','x','linkedin','twitch','kick')),
 label text not null,
 url text not null,
 count bigint not null check(count between 0 and 1000000000000),
 primary key(owner_id,provider)
);
alter table member_profile.manual_connection_counts enable row level security;
revoke all on member_profile.manual_connection_counts from public,anon,authenticated;
grant select,insert,update,delete on member_profile.manual_connection_counts to service_role;
commit;
