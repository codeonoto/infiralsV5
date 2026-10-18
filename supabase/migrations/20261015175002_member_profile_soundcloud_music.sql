-- Add validated public SoundCloud permalinks to the existing music slot.
do $music$
declare candidate record; definition text; patched integer:=0;
  previous text:=$old$when s->>'kind' = 'youtube_video'$old$;
  replacement text:=$new$when s->>'kind' = 'soundcloud_track' then s->>'id' ~ '^[A-Za-z0-9_-]{1,100}/[A-Za-z0-9_-]{1,200}$'
    when s->>'kind' = 'soundcloud_playlist' then s->>'id' ~ '^[A-Za-z0-9_-]{1,100}/sets/[A-Za-z0-9_-]{1,200}$'
    when s->>'kind' = 'youtube_video'$new$;
begin
  for candidate in select p.oid from pg_proc p join pg_namespace n on n.oid=p.pronamespace
    where n.nspname='member_profile' and p.proname like 'normalize_profile%'
  loop
    select pg_get_functiondef(candidate.oid) into definition;
    if position(replacement in definition)>0 then patched:=patched+1;
    elsif position(previous in definition)>0 then
      execute replace(definition,previous,replacement); patched:=patched+1;
    end if;
  end loop;
  if patched<>1 then raise exception 'MUSIC_VALIDATION_PATCH_MISMATCH'; end if;
end;
$music$;
