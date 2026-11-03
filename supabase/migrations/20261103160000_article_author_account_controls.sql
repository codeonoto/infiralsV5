begin;
-- Backend-only operation. Account bindings and contributor grants commit together.
create function article_room.link_author_account(actor uuid,target uuid,requested_author text,access_action text default 'keep') returns text
language plpgsql security definer set search_path='' as $$
declare actor_role text; target_role text; profile_username text; bound_author text; existing_user uuid; selected_author text; author_rows jsonb;
begin
  perform pg_advisory_xact_lock(hashtext('esports-studio-members'));
  select role into actor_role from esports_studio.members where user_id=actor for share;
  if actor_role is distinct from 'owner' then raise exception 'FORBIDDEN' using errcode='42501'; end if;
  if access_action not in ('keep','grant','revoke') or access_action is null then raise exception 'INVALID_ACCESS'; end if;
  select p.username into profile_username from public.account_profiles p join auth.users u on u.id=p.user_id where p.user_id=target and u.email_confirmed_at is not null;
  if profile_username is null then raise exception 'ACCOUNT_NOT_CONFIRMED'; end if;
  select role into target_role from esports_studio.members where user_id=target for update;
  if access_action<>'keep' and (actor=target or exists(select 1 from esports_studio.owner_accounts where user_id=target)) then raise exception 'PROTECTED_OWNER'; end if;
  if access_action<>'keep' and target_role is not null and target_role<>'article_editor' then raise exception 'ROLE_CONFLICT'; end if;
  select authors into author_rows from article_room.settings where id=1 for update;
  perform set_config('article_room.actor',actor::text,true);
  select author_id into bound_author from article_room.author_accounts where user_id=target;
  selected_author:=coalesce(requested_author,bound_author,'account:'||target::text);
  if bound_author is not null and bound_author<>selected_author then raise exception 'ACCOUNT_ALREADY_LINKED'; end if;
  select user_id into existing_user from article_room.author_accounts where author_id=selected_author;
  if existing_user is not null and existing_user<>target then raise exception 'AUTHOR_ALREADY_LINKED'; end if;
  if not exists(select 1 from jsonb_array_elements(author_rows) a where a->>'id'=selected_author) then
    if requested_author is not null then raise exception 'AUTHOR_NOT_FOUND'; end if;
    if jsonb_array_length(author_rows)>=200 then raise exception 'WORKSPACE_FULL'; end if;
    if exists(select 1 from jsonb_array_elements(author_rows) a where lower(a->>'name')=lower(profile_username) or lower(a->>'gamertag')=lower(profile_username) or lower(a->>'sourceName')=lower(profile_username)) then raise exception 'AUTHOR_CONFLICT'; end if;
    author_rows:=author_rows||jsonb_build_array(jsonb_build_object('id',selected_author,'sourceName',profile_username,'name',profile_username,'gamertag','','title','','bio','','photo',null));
  end if;
  insert into article_room.author_accounts(author_id,user_id,username) values(selected_author,target,profile_username)
    on conflict(author_id) do update set username=excluded.username;
  if access_action='grant' then
    insert into esports_studio.members(user_id,role) values(target,'article_editor') on conflict(user_id) do nothing;
  elsif access_action='revoke' then
    delete from esports_studio.members where user_id=target and role='article_editor';
  end if;
  -- Creator Room already increments the revision when saving the author.
  update article_room.settings set authors=author_rows,revision=revision+case when requested_author is null then 1 else 0 end where id=1;
  if requested_author is null then
    insert into article_room.audit(revision,actor,action,article_id) select revision,actor,'author-access',selected_author from article_room.settings where id=1;
  end if;
  return selected_author;
end $$;
revoke all on function article_room.link_author_account(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function article_room.link_author_account(uuid,uuid,text,text) to esports_studio_adapter;
commit;
