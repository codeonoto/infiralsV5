-- Keep the chosen built-in avatar in the existing profile preference slot.
-- No new tables, grants, stored media, or account data rewrites.
do $rename$
begin
 if to_regprocedure('member_profile.normalize_profile_before_block_avatars(jsonb,uuid,boolean)') is null then
  alter function member_profile.normalize_profile(jsonb,uuid,boolean) rename to normalize_profile_before_block_avatars;
 end if;
 if to_regprocedure('member_profile.project_profile_before_block_avatars(uuid,jsonb)') is null then
  alter function member_profile.project_profile(uuid,jsonb) rename to project_profile_before_block_avatars;
 end if;
end $rename$;

create or replace function member_profile.normalize_profile(v jsonb,u uuid,check_refs boolean default true)
returns jsonb language plpgsql set search_path='' as $normalize$
declare preference text:=v->>'avatarPreference'; block_id text; result jsonb;
begin
 if preference like 'block:%' or preference like 'custom:%' then
  block_id:=split_part(preference,':',2);
  if preference !~ '^(block|custom):[a-z_]+$' or not(block_id=any(array['grass_block','bricks','tnt','sponge','crafting_table','dirt','bookshelf','stone','cobblestone','oak_log','sand','diamond_block','emerald_block','pumpkin'])) then
   raise exception 'FIELD_INVALID' using errcode='22023';
  end if;
  v:=jsonb_set(v,'{avatarPreference}',to_jsonb(case when preference like 'block:%' then 'initials'::text else 'custom'::text end));
 end if;
 result:=member_profile.normalize_profile_before_block_avatars(v,u,check_refs);
 return jsonb_set(result,'{avatarPreference}',to_jsonb(preference));
end $normalize$;

create or replace function member_profile.project_profile(u uuid,p jsonb)
returns jsonb language plpgsql set search_path='' as $project$
declare result jsonb; block_id text;
begin
 result:=member_profile.project_profile_before_block_avatars(u,p);
 block_id:=split_part(p->>'avatarPreference',':',2);
 if p->>'avatarAssetId' is null and p->>'avatarPreference' like 'block:%'
  and block_id=any(array['grass_block','bricks','tnt','sponge','crafting_table','dirt','bookshelf','stone','cobblestone','oak_log','sand','diamond_block','emerald_block','pumpkin']) then
  result:=result||jsonb_build_object('avatarURL','/assets/accounts/block-avatars/'||block_id||'.png');
 end if;
 return result;
end $project$;

revoke all on function member_profile.normalize_profile(jsonb,uuid,boolean),member_profile.normalize_profile_before_block_avatars(jsonb,uuid,boolean),member_profile.project_profile(uuid,jsonb),member_profile.project_profile_before_block_avatars(uuid,jsonb) from public,anon,authenticated,service_role;
