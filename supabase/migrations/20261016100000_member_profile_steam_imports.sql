begin;
create table if not exists member_profile.steam_imports (
  owner_id uuid not null, game_id text not null, steam_id text not null check(steam_id ~ '^\d{17}$'),
  hours numeric not null check(hours between 0 and 100000), completion numeric check(completion between 0 and 100),
  unlocked integer, total integer, imported_at timestamptz not null default now(),
  primary key(owner_id,game_id),
  foreign key(owner_id,game_id) references member_profile.library(owner_id,game_id) on delete cascade on update cascade,
  check((unlocked is null and total is null) or (unlocked between 0 and total and total>0))
);
alter table member_profile.steam_imports enable row level security;
revoke all on member_profile.steam_imports from public,anon,authenticated;
grant select,insert,update,delete on member_profile.steam_imports to service_role;
commit;
