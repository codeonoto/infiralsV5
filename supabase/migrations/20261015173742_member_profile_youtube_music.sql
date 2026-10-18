-- Extend the existing profile music slot without changing member data or grants.
do $music$
declare
  definition text;
  candidate record;
  patched integer := 0;
  previous text := $old$s->>'kind' not in ('track','playlist') or s->>'id' !~ '^[A-Za-z0-9]{22}$'$old$;
  replacement text := $new$not coalesce(case
    when s->>'kind' in ('track','playlist') then s->>'id' ~ '^[A-Za-z0-9]{22}$'
    when s->>'kind' = 'youtube_video' then s->>'id' ~ '^[A-Za-z0-9_-]{11}$'
    when s->>'kind' = 'youtube_playlist' then s->>'id' ~ '^(PL|OLAK5uy_|UU|LL|FL)[A-Za-z0-9_-]{8,126}$'
    else false end,false)$new$;
begin
  -- Later migrations wrap/rename normalize_profile. Patch only the original
  -- validation clause, retaining all wrappers, permissions and privacy checks.
  for candidate in select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='member_profile' and p.proname like 'normalize_profile%'
  loop
    select pg_get_functiondef(candidate.oid) into definition;
    if position(previous in definition)>0 then
      execute replace(definition,previous,replacement);
      patched := patched+1;
    elsif position(replacement in definition)>0 then
      patched := patched+1;
    end if;
  end loop;
  if patched<>1 then raise exception 'MUSIC_VALIDATION_PATCH_MISMATCH'; end if;
end;
$music$;
