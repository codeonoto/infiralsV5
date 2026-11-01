begin;
-- Identity links are maintained by the operator, never by a draft or author form.
create table article_room.author_accounts(
  author_id text primary key,
  user_id uuid not null unique references auth.users(id) on delete cascade,
  username text not null unique check(username ~ '^[a-zA-Z0-9_][a-zA-Z0-9_.-]{0,99}$')
);
alter table article_room.author_accounts enable row level security;
revoke all on article_room.author_accounts from public,anon,authenticated,esports_studio_adapter;
grant select on article_room.author_accounts to esports_studio_adapter;
create policy read_backend on article_room.author_accounts for select to esports_studio_adapter using(true);
-- Retain historical ownership without blocking the existing Auth account-deletion flow.
alter table article_room.articles add column created_by uuid;
create index article_room_articles_creator on article_room.articles(created_by);

create function article_room.guard_contributor_write() returns trigger
language plpgsql set search_path='' as $$
declare actor uuid := nullif(current_setting('article_room.actor',true),'')::uuid;
  actor_role text; expected_author text;
begin
  select role into actor_role from esports_studio.members where user_id=actor;
  if actor_role in ('owner','coowner','admin') then
    if tg_op='DELETE' then return old; end if;
    -- Ownership survives privileged edits and republication.
    if tg_table_name='articles' and tg_op='UPDATE' and current_user='esports_studio_adapter' then new.created_by:=old.created_by; end if;
    return new;
  end if;
  if actor_role is distinct from 'article_editor' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if tg_op='DELETE' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if tg_table_name='settings' then
    if tg_op<>'UPDATE' or new.topics is distinct from old.topics or new.authors is distinct from old.authors or new.migration_fingerprint is distinct from old.migration_fingerprint or new.id is distinct from old.id then
      raise exception 'FORBIDDEN' using errcode='42501';
    end if;
    return new;
  end if;
  if tg_table_name='audit' then
    if tg_op<>'INSERT' or new.actor is distinct from actor or new.action<>'article' or not exists(select 1 from article_room.articles a where a.id=new.article_id and a.created_by=actor) then
      raise exception 'FORBIDDEN' using errcode='42501';
    end if;
    return new;
  end if;
  select a->>'name'||case when coalesce(a->>'gamertag','')<>'' then ' ('||(a->>'gamertag')||')' else '' end into expected_author
    from article_room.settings s cross join lateral jsonb_array_elements(s.authors) a
    join article_room.author_accounts b on b.author_id=a->>'id' where b.user_id=actor and s.id=1;
  if expected_author is null or new.draft->>'author' is distinct from expected_author then
    raise exception 'AUTHOR_FORBIDDEN' using errcode='42501';
  end if;
  if tg_op='INSERT' then
    if new.created_by is distinct from actor or new.published is not null or new.id !~* '^local:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$' then
      raise exception 'FORBIDDEN' using errcode='42501';
    end if;
  elsif old.created_by is distinct from actor or new.created_by is distinct from old.created_by or new.published is distinct from old.published then
    raise exception 'FORBIDDEN' using errcode='42501';
  end if;
  return new;
end $$;
revoke all on function article_room.guard_contributor_write() from public,anon,authenticated;
create trigger contributor_guard before insert or update or delete on article_room.articles for each row execute function article_room.guard_contributor_write();
create trigger contributor_guard before insert or update or delete on article_room.settings for each row execute function article_room.guard_contributor_write();
create trigger contributor_guard before insert or update or delete on article_room.audit for each row execute function article_room.guard_contributor_write();
commit;
