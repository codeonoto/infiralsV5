-- Owner-requested visitor parity: expose only the game metrics used by Overview.
-- No library row IDs, owner IDs, gamertags, provider identities or private fields.
begin;
do $migration$
declare definition text; old_fragment text := '''gameActivities'',jsonb_build_object(''available'',false)';
begin
  definition := pg_get_functiondef('member_profile.project_profile(uuid,jsonb)'::regprocedure);
  if position(old_fragment in definition) = 0 then
    if position('''records''' in definition) > 0 then return; end if;
    raise exception 'UNEXPECTED_PROFILE_PROJECTION';
  end if;
  definition := replace(definition,old_fragment,$fragment$
    'gameActivities',jsonb_build_object('available',true,'records',(
      select coalesce(jsonb_agg(jsonb_build_object(
        'gameId',l.game_id,'title',c.title,'category',c.category,
        'hours',l.hours,'completion',l.completion) order by l.id),'[]'::jsonb)
      from member_profile.library l join member_profile.catalog c on c.game_id=l.game_id
      where l.owner_id=u))$fragment$);
  execute definition;
end $migration$;
-- Refresh saved public projections, keeping member content and revisions intact.
select member_profile.rebuild(owner_id) from member_profile.content;
commit;
