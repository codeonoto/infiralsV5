begin;
-- Capability only. Password hashes never leave the database or enter profile DTOs.
create or replace function member_profile.has_email_password() returns boolean
language sql security definer set search_path='' as $$
 select coalesce((select nullif(to_jsonb(u)->>'encrypted_password','') is not null
   and nullif(to_jsonb(u)->>'email_confirmed_at','') is not null
   from auth.users u where u.id=member_profile.verify_member()),false)
$$;
revoke all on function member_profile.has_email_password() from public,anon,authenticated,service_role;
grant execute on function member_profile.has_email_password() to service_role;
commit;
