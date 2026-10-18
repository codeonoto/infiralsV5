begin;

-- Private onboarding data, covered by the existing owner-only SELECT policy.
alter table public.account_profiles add column date_of_birth date;
alter table public.account_profiles add constraint account_birthdate_valid
  check (date_of_birth is null or date_of_birth between date '0001-01-01' and (now() at time zone 'UTC')::date);

-- Keep the existing three-argument function for older clients. New onboarding
-- saves the username, consents and DOB in a single transaction.
create function public.complete_account_profile(p_username text, p_marketing_opt_in boolean, p_terms_accepted boolean, p_date_of_birth date)
returns void language plpgsql security definer set search_path = '' as $$
declare
  member_id uuid := auth.uid();
begin
  if member_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_date_of_birth is null or not isfinite(p_date_of_birth) or p_date_of_birth < date '0001-01-01' or p_date_of_birth > (now() at time zone 'UTC')::date then
    raise exception 'Invalid date of birth' using errcode = '22023';
  end if;
  -- A retry must never overwrite an existing member's private date.
  perform pg_advisory_xact_lock(hashtextextended(member_id::text, 0));
  if exists (select 1 from public.account_profiles where user_id = member_id) then return; end if;
  perform public.complete_account_profile(p_username, p_marketing_opt_in, p_terms_accepted);
  update public.account_profiles set date_of_birth = p_date_of_birth where user_id = member_id;
end;
$$;
revoke all on function public.complete_account_profile(text, boolean, boolean, date) from public, anon;
grant execute on function public.complete_account_profile(text, boolean, boolean, date) to authenticated;

commit;
