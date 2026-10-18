-- Support server-catalogued mobile peak ranks without changing game genres or saved progress.
-- Replace only the stat-kind guard in the installed function; retain later safety amendments.
DO $migration$
DECLARE definition text; previous_guard text := 'if c.category=''FPS'' and e->''completion''<>''null''::jsonb or c.category<>''FPS'' and rank_name<>'''' then'; next_guard text := 'if (c.category=''FPS'' or coalesce(c.metadata->>''rankSystem'','''') in (''pubg-mobile'',''cod-mobile'',''free-fire'')) and e->''completion''<>''null''::jsonb or not(c.category=''FPS'' or coalesce(c.metadata->>''rankSystem'','''') in (''pubg-mobile'',''cod-mobile'',''free-fire'')) and rank_name<>'''' then';
BEGIN
  SELECT pg_get_functiondef('member_profile.save_library(jsonb,bigint,uuid)'::regprocedure) INTO definition;
  IF position(previous_guard in definition)>0 THEN
    EXECUTE replace(definition,previous_guard,next_guard);
  ELSIF position(next_guard in definition)=0 THEN
    RAISE EXCEPTION 'Unexpected save_library stat guard';
  END IF;
END $migration$;
