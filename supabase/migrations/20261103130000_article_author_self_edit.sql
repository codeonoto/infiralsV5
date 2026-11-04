begin;
-- Keep account links immutable; contributors may edit only their own public identity.
create or replace function article_room.guard_contributor_write() returns trigger
language plpgsql set search_path='' as $$
declare actor uuid := nullif(current_setting('article_room.actor',true),'')::uuid;
  actor_role text; expected_author text; bound_id text; before_author jsonb; after_author jsonb; expected_aliases jsonb;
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
    if tg_op<>'UPDATE' or new.topics is distinct from old.topics or new.migration_fingerprint is distinct from old.migration_fingerprint or new.id is distinct from old.id then
      raise exception 'FORBIDDEN' using errcode='42501';
    end if;
    if new.authors is distinct from old.authors then
      select author_id into bound_id from article_room.author_accounts where user_id=actor;
      if bound_id is null or jsonb_array_length(new.authors)<>jsonb_array_length(old.authors)
        or (select count(*) from jsonb_array_elements(old.authors) a where a->>'id'=bound_id)<>1
        or (select count(*) from jsonb_array_elements(new.authors) a where a->>'id'=bound_id)<>1 then
        raise exception 'FORBIDDEN' using errcode='42501';
      end if;
      select a into before_author from jsonb_array_elements(old.authors) a where a->>'id'=bound_id;
      select a into after_author from jsonb_array_elements(new.authors) a where a->>'id'=bound_id;
      if (select coalesce(jsonb_agg(a order by a->>'id'),'[]'::jsonb) from jsonb_array_elements(old.authors) a where a->>'id'<>bound_id)
        is distinct from (select coalesce(jsonb_agg(a order by a->>'id'),'[]'::jsonb) from jsonb_array_elements(new.authors) a where a->>'id'<>bound_id)
        or (before_author - array['name','gamertag','photo','aliases']) is distinct from (after_author - array['name','gamertag','photo','aliases'])
        or length(btrim(coalesce(after_author->>'name','')))=0 or length(after_author->>'name')>150
        or length(coalesce(after_author->>'gamertag',''))>100 then
        raise exception 'FORBIDDEN' using errcode='42501';
      end if;
      expected_author := before_author->>'name'||case when coalesce(before_author->>'gamertag','')<>'' then ' ('||(before_author->>'gamertag')||')' else '' end;
      select coalesce(jsonb_agg(v order by v),'[]'::jsonb) into expected_aliases from
        (select distinct value v from jsonb_array_elements_text(coalesce(before_author->'aliases','[]'::jsonb)||jsonb_build_array(expected_author))) aliases;
      if (select coalesce(jsonb_agg(value order by value),'[]'::jsonb) from jsonb_array_elements_text(coalesce(after_author->'aliases','[]'::jsonb))) is distinct from expected_aliases then
        raise exception 'FORBIDDEN' using errcode='42501';
      end if;
    end if;
    return new;
  end if;
  if tg_table_name='audit' then
    if tg_op<>'INSERT' or new.actor is distinct from actor or not ((new.action='article' and exists(select 1 from article_room.articles a where a.id=new.article_id and a.created_by=actor)) or (new.action='author' and new.article_id is null and exists(select 1 from article_room.author_accounts b where b.user_id=actor))) then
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
commit;
