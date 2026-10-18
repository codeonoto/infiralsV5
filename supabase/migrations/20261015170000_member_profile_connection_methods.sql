begin;
CREATE OR REPLACE FUNCTION member_profile.valid_link(provider text, value text)
 RETURNS boolean
 LANGUAGE plpgsql
 IMMUTABLE
 SET search_path TO ''
AS $function$
declare host text; path text; rx text; address inet; begin
  if value is null or char_length(value)>512 or value ~ '[[:space:]\\[:cntrl:]]' or value !~ '^https://' then return false; end if;
  host := lower(substring(value from '^https://([^/\?#]+)')); path := substring(value from '^https://[^/\?#]+(.*)$');
  if host is null or host ~ '@' then return false; end if;
  if host like '[%' then
    host:=regexp_replace(host,':443$','');
    if host !~ '^\[[A-Fa-f0-9:]+\]$' then return false; end if;
    begin address:=trim(both '[]' from host)::inet; exception when invalid_text_representation then return false; end;
    return provider='website' and address<>'::1'::inet;
  end if;
  if host ~ ':' and host !~ ':443$' then return false; end if;
  host := regexp_replace(host,':443$','');
  if provider='website' then
    if host ~ '[\[\]%]' or host ~ '^\.' or host ~ '\.\.' or host ~ '[^[:alnum:]_.-]' then return false; end if;
    -- WHATWG numeric-IP shorthand is rejected at this SQL boundary; P3 must canonicalize URL first.
    if host ~ '^(0x[0-9a-f]+|[0-9]+)$' then return false; end if;
    return host<>'' and host not in ('localhost','127.0.0.1','[::1]');
  end if;
  if value ~ '[?#]' then return false; end if;
  if lower(split_part(path,'/',2))=any(array['login','signup','settings','accounts','explore','search','p','reel','reels','stories','direct','home','directory','downloads','videos','pricing','about','contact','orgs','apps','users','marketplace','features']) and provider<>'discord' then return false; end if;
  case provider
    when 'youtube' then if host not in ('youtube.com','www.youtube.com') then return false; end if; rx := '^/(@[A-Za-z0-9_.-]{3,30}|channel/UC[A-Za-z0-9_-]{22})/?$';
    when 'instagram' then if host not in ('instagram.com','www.instagram.com') then return false; end if; rx := '^/[A-Za-z0-9_.]{1,30}/?$';
    when 'x' then if host not in ('x.com','www.x.com') then return false; end if; rx := '^/[A-Za-z0-9_]{1,15}/?$';
    when 'github' then if host not in ('github.com','www.github.com') then return false; end if; rx := '^/[A-Za-z0-9-]{1,39}/?$';
    when 'discord' then if host not in ('discord.com','www.discord.com') then return false; end if; rx := '^/users/[0-9]{17,20}/?$';
    when 'linkedin' then if host not in ('linkedin.com','www.linkedin.com') then return false; end if; rx := '^/in/[A-Za-z0-9_-]{1,100}/?$';
    when 'twitch' then if host not in ('twitch.tv','www.twitch.tv') then return false; end if; rx := '^/[A-Za-z0-9_]{3,25}/?$';
    when 'kick' then if host not in ('kick.com','www.kick.com') then return false; end if; rx := '^/[A-Za-z0-9_-]{1,60}/?$';
    when 'spotify' then if host<>'open.spotify.com' then return false; end if; rx := '^/user/[A-Za-z0-9._-]{1,128}/?$';
    when 'steam' then if host not in ('steamcommunity.com','www.steamcommunity.com') then return false; end if; rx := '^/(profiles/[0-9]{17}|id/[A-Za-z0-9_-]{2,64})/?$';
    when 'riot' then if host<>'account.riotgames.com' then return false; end if; rx := '^/?$';
    when 'epic' then if host not in ('epicgames.com','www.epicgames.com') then return false; end if; rx := '^/id/account/?$';
    when 'xbox' then if host not in ('xbox.com','www.xbox.com') then return false; end if; rx := '^/[a-zA-Z]{2}-[a-zA-Z]{2}/play/user/[A-Za-z0-9%_-]+/?$';
    when 'playstation' then if host<>'profile.playstation.com' then return false; end if; rx := '^/[A-Za-z0-9_-]{1,60}/?$';
    else return false;
  end case;
  return path ~ rx;
end $function$;
CREATE OR REPLACE FUNCTION member_profile.normalize_links(v jsonb, gaming boolean)
 RETURNS jsonb
 LANGUAGE plpgsql
 SET search_path TO ''
AS $function$
declare e jsonb; p text; label text; url text; seen text[] := '{}'; result jsonb := '[]'; begin
  if jsonb_typeof(v) is distinct from 'array' or jsonb_array_length(v)>(case when gaming then 5 else 10 end) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  for e in select value from jsonb_array_elements(v) loop
    perform member_profile.keys(e,case when gaming then array['provider','handle','url'] else array['provider','label','url'] end);
    p:=member_profile.text_value(e->'provider',1,20);
    if p=any(seen) or not(p=any(case when gaming then array['riot','steam','epic','xbox','playstation'] else array['youtube','instagram','x','github','discord','linkedin','website','twitch','kick','spotify'] end)) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    seen:=array_append(seen,p); label:=member_profile.text_value(e->(case when gaming then 'handle' else 'label' end),1,60); url:=member_profile.text_value(e->'url',case when gaming then 0 else 1 end,512);
    if url<>'' and not member_profile.valid_link(p,url) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
    result:=result||jsonb_build_array(jsonb_build_object('provider',p,case when gaming then 'handle' else 'label' end,label,'url',url));
  end loop;
  return result;
end $function$;
CREATE OR REPLACE FUNCTION member_profile.record_proof(provider text, external_id text, label text, url text, k uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=member_profile.require_member(); body jsonb; r jsonb; begin
  label:=member_profile.text_value(to_jsonb(label),1,60); external_id:=member_profile.text_value(to_jsonb(external_id),1,256); url:=member_profile.text_value(to_jsonb(url),0,512);
  if not(provider=any(array['youtube','instagram','x','github','discord','linkedin','website','twitch','kick','riot','steam','epic','xbox','playstation','spotify'])) or provider is null or url<>'' and not member_profile.valid_link(provider,url) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  perform member_profile.lock_member(u); body:=jsonb_build_object('provider',provider,'externalId',external_id,'label',label,'url',url);
  r:=member_profile.receipt(u,k,'proof',body); if r is not null then return r; end if;
  if not exists(select 1 from member_profile.content c cross join lateral jsonb_array_elements((c.data->'socialLinks')||(c.data->'gamingLinks')) e where c.owner_id=u and e->>'provider'=record_proof.provider and coalesce(e->>'label',e->>'handle')=label and e->>'url'=url) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  perform member_profile.consume(u);
  update member_profile.proofs set revoked_at=now() where owner_id=u and proofs.provider=record_proof.provider and revoked_at is null;
  insert into member_profile.proofs(owner_id,provider,external_id,identity_label,identity_url) values(u,provider,external_id,label,url);
  update member_profile.state set profile_revision=profile_revision+1 where owner_id=u; perform member_profile.rebuild(u);
  return member_profile.finish(u,k,'proof',body,jsonb_build_object('status','verified'));
end $function$;
CREATE OR REPLACE FUNCTION member_profile.disconnect(provider text, k uuid)
 RETURNS jsonb
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
declare u uuid:=member_profile.require_member(); body jsonb:=jsonb_build_object('provider',provider); r jsonb; begin
  if provider is null or not(provider=any(array['youtube','instagram','x','github','discord','linkedin','website','twitch','kick','riot','steam','epic','xbox','playstation','spotify'])) then raise exception 'FIELD_INVALID' using errcode='22023'; end if;
  perform member_profile.lock_member(u); r:=member_profile.receipt(u,k,'disconnect',body); if r is not null then return r; end if;
  perform member_profile.consume(u);
  update member_profile.proofs set revoked_at=now() where owner_id=u and proofs.provider=disconnect.provider and revoked_at is null;
  update member_profile.state set profile_revision=profile_revision+case when profile_revision>0 then 1 else 0 end where owner_id=u;
  perform member_profile.rebuild(u);
  return member_profile.finish(u,k,'disconnect',body,jsonb_build_object('status','unverified'));
end $function$;
alter table member_profile.proofs drop constraint proofs_provider_check;
alter table member_profile.proofs add constraint proofs_provider_check CHECK ((provider = ANY (ARRAY['spotify'::text, 'youtube'::text, 'instagram'::text, 'x'::text, 'github'::text, 'discord'::text, 'linkedin'::text, 'website'::text, 'twitch'::text, 'kick'::text, 'riot'::text, 'steam'::text, 'epic'::text, 'xbox'::text, 'playstation'::text])));
alter table member_profile.connection_flows drop constraint connection_flows_provider_check;
alter table member_profile.connection_flows add constraint connection_flows_provider_check CHECK ((provider = ANY (ARRAY['spotify'::text, 'youtube'::text, 'discord'::text, 'github'::text, 'twitch'::text, 'x'::text, 'kick'::text, 'steam'::text, 'instagram'::text])));
commit;
