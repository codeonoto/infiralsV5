-- Record the current notice for new signups without rewriting historical consent.
do $$
declare definition text;
begin
  definition:=pg_get_functiondef('public.complete_account_profile(text,boolean,boolean)'::regprocedure);
  if position('2026-10-18' in definition)=0 then
    if position('2026-10-11' in definition)=0 then raise exception 'Unexpected onboarding terms version'; end if;
    execute replace(definition,'2026-10-11','2026-10-18');
  end if;
end $$;
-- CREATE OR REPLACE preserves grants; explicitly retain the hardened boundary.
revoke execute on function public.complete_account_profile(text,boolean,boolean) from public,anon,authenticated;
