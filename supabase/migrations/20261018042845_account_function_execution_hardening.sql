-- Hosted migration version: 20261018042845. Explicitly approved 18 October 2026.
-- Internal event/helper functions must not be callable through public RPC.
-- The four-argument onboarding function remains the authenticated entrypoint.
-- Its definer can still invoke the three-argument helper internally.
revoke execute on function public.rls_auto_enable() from public, anon, authenticated;
revoke execute on function public.complete_account_profile(text, boolean, boolean) from public, anon, authenticated;

-- Preserve the event trigger, DOB-aware onboarding, and sanitized public profile
-- projection. No table policies or public-profile permissions are broadened.
