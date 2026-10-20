-- Owner-arranged download posters use the existing profile revision/save gates.
-- Optional for older clients and records. No new table, grant or data rewrite.
begin;
create function member_profile.normalize_poster_layout(v jsonb) returns jsonb
language plpgsql immutable set search_path='' as $$
declare e jsonb; seen text[]:='{}'; w numeric; h numeric; x numeric; y numeric; rotation numeric; result jsonb:='[]';
begin
 if v is null or v='null'::jsonb then return 'null'::jsonb; end if;
 perform member_profile.keys(v,array['version','layers']);
 if v->'version' is distinct from '1'::jsonb or jsonb_typeof(v->'layers') is distinct from 'array' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
 if jsonb_array_length(v->'layers')<>8 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
 for e in select value from jsonb_array_elements(v->'layers') loop
  perform member_profile.keys(e,array['id','x','y','rotation']);
  if jsonb_typeof(e->'id') is distinct from 'string' or e->>'id'=any(seen) or jsonb_typeof(e->'x') is distinct from 'number' or jsonb_typeof(e->'y') is distinct from 'number' or jsonb_typeof(e->'rotation') is distinct from 'number' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  case e->>'id'
   when 'favourites' then w:=300; h:=576;
   when 'music' then w:=402; h:=174;
   when 'character' then w:=642; h:=1160;
   when 'stats' then w:=274; h:=144;
   when 'activities' then w:=299; h:=286;
   when 'levels' then w:=176; h:=229;
   when 'identity' then w:=320; h:=174;
   when 'socials' then w:=253; h:=229;
   else raise exception 'FIELD_INVALID' using errcode='22023';
  end case;
  x:=(e->>'x')::numeric; y:=(e->>'y')::numeric; rotation:=(e->>'rotation')::numeric;
  if x < -w*.75 or x > 900-w/4 or y < 80 or y > 1200-h/4 or rotation < -45 or rotation > 45 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  x:=least(floor((900-w/4)*10)/10,greatest(ceil(-w*.75*10)/10,round(x,1)));
  y:=least(floor((1200-h/4)*10)/10,greatest(80,round(y,1)));
  seen:=array_append(seen,e->>'id');
  result:=result||jsonb_build_array(jsonb_build_object('id',e->>'id','x',round(x,1),'y',round(y,1),'rotation',round(rotation,1)));
 end loop;
 return jsonb_build_object('version',1,'layers',result);
end $$;
alter function member_profile.normalize_profile(jsonb,uuid,boolean) rename to normalize_profile_before_poster_layout;
alter function member_profile.project_profile(uuid,jsonb) rename to project_profile_before_poster_layout;
create function member_profile.normalize_profile(v jsonb,u uuid,check_refs boolean default true) returns jsonb
language plpgsql set search_path='' as $$
declare layout jsonb; result jsonb;
begin
 if v ? 'posterLayout' then layout:=member_profile.normalize_poster_layout(v->'posterLayout');
 else select coalesce(data->'posterLayout','null'::jsonb) into layout from member_profile.content where owner_id=u; end if;
 result:=member_profile.normalize_profile_before_poster_layout(v-'posterLayout',u,check_refs);
 if v ? 'posterLayout' or layout is not null and layout<>'null'::jsonb then
  return result||jsonb_build_object('posterLayout',coalesce(layout,'null'::jsonb));
 end if;
 return result;
end $$;
create function member_profile.project_profile(u uuid,p jsonb) returns jsonb
language plpgsql set search_path='' as $$
begin
 return member_profile.project_profile_before_poster_layout(u,p-'posterLayout')||jsonb_build_object('posterLayout',member_profile.normalize_poster_layout(p->'posterLayout'));
end $$;
revoke all on function member_profile.normalize_poster_layout(jsonb),member_profile.normalize_profile(jsonb,uuid,boolean),member_profile.normalize_profile_before_poster_layout(jsonb,uuid,boolean),member_profile.project_profile(uuid,jsonb),member_profile.project_profile_before_poster_layout(uuid,jsonb) from public,anon,authenticated,service_role;
commit;
