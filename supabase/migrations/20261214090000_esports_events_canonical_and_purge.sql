begin;

grant update (canonical) on esports_events.event_paths to esports_studio_adapter;

grant delete on
  esports_events.events,
  esports_events.event_paths,
  esports_events.event_revisions,
  esports_events.event_updates,
  esports_events.revision_history
to esports_studio_adapter;

create or replace function esports_studio.purge_legacy_event_mirror(target text)
returns void
language plpgsql
security definer
set search_path = pg_catalog, esports_studio
as $$
declare
  current_doc jsonb;
  next_doc jsonb;
  next_posts jsonb;
  current_revision integer;
  system_actor uuid;
begin
  if to_regclass('esports_studio.events') is null then
    return;
  end if;

  perform pg_advisory_xact_lock(hashtext('esports-studio-event:' || target));
  delete from esports_studio.event_trash where id = target;
  delete from esports_studio.history where event_id = target;
  delete from esports_studio.catalog where id = target;
  delete from esports_studio.events where id = target;
  update esports_studio.members set event_ids = array_remove(event_ids, target) where target = any(event_ids);
  if to_regclass('esports_studio.event_purges') is not null then
    insert into esports_studio.event_purges(id) values (target) on conflict do nothing;
  end if;

  select revision, document into current_revision, current_doc
  from esports_studio.newsroom
  where id = 'main'
  for update;

  if found and current_doc ? 'posts' then
    select coalesce(jsonb_agg(
      case when fixed #>> '{published,eventId}' = target
        then jsonb_set(fixed, '{published,eventId}', '""'::jsonb, false) else fixed end
      order by ordinal
    ), '[]'::jsonb) into next_posts
    from (
      select ordinal,
        case when post #>> '{draft,eventId}' = target
          then jsonb_set(post, '{draft,eventId}', '""'::jsonb, false) else post end fixed
      from jsonb_array_elements(current_doc -> 'posts') with ordinality p(post, ordinal)
    ) q;

    next_doc := jsonb_set(current_doc, '{posts}', next_posts, false);
    if next_doc is distinct from current_doc then
      select user_id into system_actor from esports_studio.owner_accounts order by user_id limit 1;
      update esports_studio.newsroom
      set document = next_doc, revision = revision + 1, updated_at = clock_timestamp(), updated_by = coalesce(system_actor, updated_by)
      where id = 'main';
      if system_actor is not null then
        insert into esports_studio.newsroom_history(revision, document, actor_id)
        values (current_revision + 1, next_doc, system_actor);
      end if;
    end if;
  end if;
end;
$$;

revoke all on function esports_studio.purge_legacy_event_mirror(text) from public;
grant execute on function esports_studio.purge_legacy_event_mirror(text) to esports_studio_adapter;

commit;
