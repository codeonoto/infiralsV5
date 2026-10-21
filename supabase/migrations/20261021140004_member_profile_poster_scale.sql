-- CLI-created migration sequenced after the already-applied poster migrations.
-- Optional 60–140% layer scale; old layouts retain their exact positions and sizes.
-- No member data rewrite, grants, table or release-setting changes.
begin;
create or replace function member_profile.normalize_poster_layout(v jsonb) returns jsonb
language plpgsql immutable set search_path='' as $$
declare e jsonb; seen text[]:='{}'; w numeric; h numeric; nw numeric; nh numeric; x numeric; y numeric; rotation numeric; legacy boolean; previous boolean; newest boolean; gradient jsonb:='null'; result jsonb:='[]';
begin
 if v is null or v='null'::jsonb then return 'null'::jsonb; end if;
 legacy:=v->'version'='1'::jsonb; previous:=v->'version'='2'::jsonb; newest:=v->'version' in ('4'::jsonb,'5'::jsonb);
 if legacy then perform member_profile.keys(v,array['version','layers']);
 else
  if previous then perform member_profile.keys(v,array['version','theme','layers']);
  else
   if newest then perform member_profile.keys(v,array['version','theme','patternOpacity','gradient','layers']);
    if v->'gradient' is distinct from 'null'::jsonb then
     perform member_profile.keys(v->'gradient',array['start','end']);
     if jsonb_typeof(v->'gradient'->'start') is distinct from 'string' or jsonb_typeof(v->'gradient'->'end') is distinct from 'string' or (v->'gradient'->>'start') !~ '^#[0-9a-fA-F]{6}$' or (v->'gradient'->>'end') !~ '^#[0-9a-fA-F]{6}$' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
     gradient:=jsonb_build_object('start',lower(v->'gradient'->>'start'),'end',lower(v->'gradient'->>'end'));
    end if;
   else perform member_profile.keys(v,array['version','theme','patternOpacity','layers']);
    if v->'version' is distinct from '3'::jsonb then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
   end if;
   if jsonb_typeof(v->'patternOpacity') is distinct from 'number' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
   if (v->>'patternOpacity')::numeric<0 or (v->>'patternOpacity')::numeric>100 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  end if;
  if jsonb_typeof(v->'theme') is distinct from 'string' or v->>'theme' not in ('inherit','light','dark') then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
 end if;
 if jsonb_typeof(v->'layers') is distinct from 'array' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
 if jsonb_array_length(v->'layers')<>(case when v->'version'='5'::jsonb then 9 else 8 end) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
 for e in select value from jsonb_array_elements(v->'layers') loop
  if legacy then perform member_profile.keys(e,array['id','x','y','rotation']);
  else
   if newest then perform member_profile.keys(e,array['id','x','y','rotation','locked','opacity','hidden'] || case when v->'version'='5'::jsonb and e ? 'scale' then array['scale'] else array[]::text[] end);
    if e ? 'scale' then
     if jsonb_typeof(e->'scale') is distinct from 'number' or (e->>'scale')::numeric < .6 or (e->>'scale')::numeric > 1.4 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    end if;
    if jsonb_typeof(e->'hidden') is distinct from 'boolean' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
   else perform member_profile.keys(e,array['id','x','y','rotation','locked','opacity']); end if;
   if jsonb_typeof(e->'locked') is distinct from 'boolean' or jsonb_typeof(e->'opacity') is distinct from 'number' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
   if (e->>'opacity')::numeric<0 or (e->>'opacity')::numeric>100 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  end if;
  if jsonb_typeof(e->'id') is distinct from 'string' or e->>'id'=any(seen) or jsonb_typeof(e->'x') is distinct from 'number' or jsonb_typeof(e->'y') is distinct from 'number' or jsonb_typeof(e->'rotation') is distinct from 'number' then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  case e->>'id'
   when 'favourites' then w:=300; h:=576; nw:=342; nh:=576;
   when 'music' then w:=402; h:=174; nw:=440; nh:=192;
   when 'character' then w:=642; h:=1160; nw:=642; nh:=1160;
   when 'stats' then w:=274; h:=144; nw:=310; nh:=156;
   when 'activities' then w:=299; h:=286; nw:=326; nh:=294;
   when 'levels' then w:=176; h:=229; nw:=188; nh:=246;
   when 'identity' then w:=320; h:=174; nw:=354; nh:=180;
   when 'socials' then w:=253; h:=229; nw:=326; nh:=302;
   when 'connections' then
    if v->'version' is distinct from '5'::jsonb then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    w:=62; h:=654; nw:=62; nh:=654;
   else raise exception 'FIELD_INVALID' using errcode='22023';
  end case;
  if not legacy then w:=nw; h:=case when previous and e->>'id'='socials' then 264 else nh end; end if;
  x:=(e->>'x')::numeric; y:=(e->>'y')::numeric; rotation:=(e->>'rotation')::numeric;
  if x < -w*.75 or x > 900-w/4 or y < 80 or y > 1200-h/4 or rotation < -45 or rotation > 45 then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  if legacy and x>=0 and x+w<=900 then x:=least(x,875-nw); end if;
  if (legacy or previous) and e->>'id'='socials' and y+h<=1200 then y:=least(y,860); end if;
  x:=least(floor((900-nw/4)*10)/10,greatest(ceil(-nw*.75*10)/10,round(x,1)));
  y:=least(floor((1200-nh/4)*10)/10,greatest(80,round(y,1)));
  seen:=array_append(seen,e->>'id');
  result:=result||jsonb_build_array(jsonb_build_object('id',e->>'id','x',x,'y',y,'rotation',round(rotation,1),'locked',case when legacy then false else (e->>'locked')::boolean end,'opacity',case when legacy then 92 else round((e->>'opacity')::numeric) end,'hidden',case when newest then (e->>'hidden')::boolean else false end) || case when e ? 'scale' then jsonb_build_object('scale',round((e->>'scale')::numeric,2)) else '{}'::jsonb end);
 end loop;
 if v->'version' is distinct from '5'::jsonb then result:=result||jsonb_build_array(jsonb_build_object('id','connections','x',822,'y',166,'rotation',0,'locked',false,'opacity',92,'hidden',false)); end if;
 return jsonb_build_object('version',5,'gradient',gradient,'theme',case when legacy then 'inherit' else v->>'theme' end,'patternOpacity',case when legacy or previous then 4 else round((v->>'patternOpacity')::numeric) end,'layers',result);
end $$;
commit;
