begin;

alter table esports_studio.members add column if not exists game_ids text[] not null default '{}';
alter table esports_studio.members drop constraint members_role_check;
alter table esports_studio.members add constraint members_role_check
  check (role in ('owner','coowner','admin','game_editor','article_editor','editor'));
alter table esports_studio.members add constraint members_game_ids_check
  check (game_ids <@ array['bgmi','pubgm','ffmax','codm','valorant','cs2','pubg']::text[]);

-- Only the two owner accounts can hold the owner role. The adapter cannot
-- change this list; account IDs remain pinned even if an email later changes.
create table esports_studio.owner_accounts (user_id uuid primary key);
insert into esports_studio.owner_accounts(user_id)
  select id from auth.users where lower(email) in ('onoto0409@gmail.com','sblockgamer1@gmail.com');
do $$ begin
  if (select count(*) from esports_studio.owner_accounts) <> 2 then
    raise exception 'Both designated owner accounts must exist';
  end if;
  if not exists(select 1 from auth.users where lower(email)='sahupriyanshu368@gmail.com') then
    raise exception 'Designated coowner account must exist';
  end if;
end $$;
revoke all on esports_studio.owner_accounts from public, anon, authenticated, esports_studio_adapter;
grant select on esports_studio.owner_accounts to esports_studio_adapter;

create function esports_studio.protect_owner_membership() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if tg_op='DELETE' then
    if exists(select 1 from esports_studio.owner_accounts where user_id=old.user_id) then
      raise exception 'Designated owner access cannot be removed';
    end if;
    return old;
  end if;
  if tg_op='UPDATE' and new.user_id<>old.user_id then
    raise exception 'Membership identity cannot be changed';
  end if;
  if (new.role='owner') <> exists(select 1 from esports_studio.owner_accounts where user_id=new.user_id) then
    raise exception 'Owner role is reserved for the designated owner accounts';
  end if;
  return new;
end $$;
revoke all on function esports_studio.protect_owner_membership() from public, anon, authenticated;

-- Remove any previous owner outside the explicitly approved two accounts.
delete from esports_studio.members where role='owner' and user_id not in(select user_id from esports_studio.owner_accounts);
insert into esports_studio.members(user_id,role,event_ids,game_ids)
  select user_id,'owner','{}','{}' from esports_studio.owner_accounts
  on conflict(user_id) do update set role='owner',event_ids='{}',game_ids='{}';
insert into esports_studio.members(user_id,role,event_ids,game_ids)
  select id,'coowner','{}','{}' from auth.users where lower(email)='sahupriyanshu368@gmail.com'
  on conflict(user_id) do update set role='coowner',event_ids='{}',game_ids='{}';

create trigger protect_owner_membership before insert or update or delete on esports_studio.members
  for each row execute function esports_studio.protect_owner_membership();
commit;
