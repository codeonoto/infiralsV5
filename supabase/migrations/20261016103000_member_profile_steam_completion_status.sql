begin;
alter table member_profile.steam_imports add column if not exists completion_status text not null default 'unavailable'
  check(completion_status in ('available','private','unsupported','unavailable'));
commit;
