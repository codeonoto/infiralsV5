begin;

create table public.account_profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  username text not null unique check (username ~ '^[a-z0-9][a-z0-9_]{2,23}$'),
  marketing_opt_in boolean not null default false,
  marketing_preference_at timestamptz not null default now(),
  terms_version text not null,
  terms_accepted_at timestamptz not null default now(),
  discord_username text,
  created_at timestamptz not null default now()
);
alter table public.account_profiles enable row level security;
revoke all on public.account_profiles from public, anon, authenticated;
grant select on public.account_profiles to authenticated;
grant select on public.account_profiles to service_role;
create policy "Members read only their own profile" on public.account_profiles
  for select to authenticated using ((select auth.uid()) = user_id);

-- No caller-supplied user ID, no provider handle used as the INFIRALS username.
create function public.complete_account_profile(p_username text, p_marketing_opt_in boolean, p_terms_accepted boolean)
returns void language plpgsql security definer set search_path = '' as $$
declare
  member_id uuid := auth.uid();
  chosen_username text := lower(trim(p_username));
  discord_handle text;
begin
  if member_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_terms_accepted is distinct from true then raise exception 'Terms acceptance required' using errcode = '22023'; end if;
  if chosen_username is null or chosen_username !~ '^[a-z0-9][a-z0-9_]{2,23}$' then raise exception 'Invalid username' using errcode = '22023'; end if;
  if exists (select 1 from public.account_profiles where user_id = member_id) then return; end if;
  select coalesce(identity_data->>'preferred_username', identity_data->>'user_name', identity_data->>'username') into discord_handle
    from auth.identities where user_id = member_id and provider = 'discord' limit 1;
  insert into public.account_profiles(user_id, username, marketing_opt_in, terms_version, discord_username)
    values (member_id, chosen_username, coalesce(p_marketing_opt_in, false), '2026-10-11', discord_handle)
    on conflict (user_id) do nothing;
end;
$$;
revoke all on function public.complete_account_profile(text, boolean, boolean) from public, anon;
grant execute on function public.complete_account_profile(text, boolean, boolean) to authenticated;

commit;
