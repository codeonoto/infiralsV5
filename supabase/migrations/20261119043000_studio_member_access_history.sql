begin;

create table esports_studio.member_access_history (
  id bigint generated always as identity primary key,
  actor_id uuid,
  target_id uuid not null,
  before_role text,
  after_role text,
  before_games text[] not null,
  after_games text[] not null,
  before_events text[] not null,
  after_events text[] not null,
  changed_at timestamptz not null default clock_timestamp()
);

alter table esports_studio.member_access_history enable row level security;
revoke all on esports_studio.member_access_history from public, anon, authenticated, esports_studio_adapter;
grant select on esports_studio.member_access_history to esports_studio_adapter;
create policy read_access_history on esports_studio.member_access_history
  for select to esports_studio_adapter using (true);

create function esports_studio.record_member_access() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  if tg_op='UPDATE' and
    (old.role, old.game_ids, old.event_ids) is not distinct from (new.role, new.game_ids, new.event_ids)
  then
    return null;
  end if;

  insert into esports_studio.member_access_history (
    actor_id, target_id, before_role, after_role, before_games, after_games, before_events, after_events
  ) values (
    coalesce(
      nullif(current_setting('esports_studio.access_actor', true), ''),
      nullif(current_setting('article_room.actor', true), '')
    )::uuid,
    coalesce(new.user_id, old.user_id),
    old.role,
    new.role,
    coalesce(old.game_ids, '{}'),
    coalesce(new.game_ids, '{}'),
    coalesce(old.event_ids, '{}'),
    coalesce(new.event_ids, '{}')
  );
  return null;
end $$;

revoke all on function esports_studio.record_member_access() from public, anon, authenticated, esports_studio_adapter;
create trigger record_member_access after insert or update or delete on esports_studio.members
  for each row execute function esports_studio.record_member_access();

commit;
