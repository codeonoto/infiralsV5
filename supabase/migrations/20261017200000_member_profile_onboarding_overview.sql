begin;

-- Provision the same sanitized Overview that later profile saves rebuild.
-- Account DOB is copied only into private content, never into the public DTO.
create function member_profile.initialize_account_profile() returns trigger
language plpgsql security definer set search_path='' as $$
begin
  insert into member_profile.state(owner_id) values(new.user_id) on conflict do nothing;
  insert into member_profile.content(owner_id,data) values(new.user_id,jsonb_build_object(
    'displayName',new.username,'firstName','','lastName','','dob',coalesce(to_char(new.date_of_birth,'YYYY-MM-DD'),''),
    'bio','','pronouns','none','location','','avatarAssetId',null,'avatarPreference','initials',
    'character',jsonb_build_object('kind','none','galleryId',null,'assetId',null),
    'appearance',jsonb_build_object('mode','light','start','#AABBCC','end','#112233'),
    'socialLinks','[]'::jsonb,'gamingLinks','[]'::jsonb,'favouriteGameIds','[]'::jsonb,'spotify',null
  )) on conflict do nothing;
  -- The four-argument signup RPC sets DOB after inserting the account.
  -- Fill an empty date only; retries cannot overwrite a corrected saved date.
  if new.date_of_birth is not null then
    update member_profile.content set data=jsonb_set(data,'{dob}',to_jsonb(to_char(new.date_of_birth,'YYYY-MM-DD')))
      where owner_id=new.user_id and coalesce(data->>'dob','')='';
    if found then
      update member_profile.state set profile_revision=profile_revision+1 where owner_id=new.user_id;
    end if;
  end if;
  perform member_profile.rebuild(new.user_id);
  return new;
end $$;
revoke all on function member_profile.initialize_account_profile() from public,anon,authenticated,service_role;
create trigger member_initialize_account_profile after insert or update of date_of_birth on public.account_profiles
  for each row execute function member_profile.initialize_account_profile();

-- Existing registered members also receive their visitor page without a Save.
insert into member_profile.state(owner_id) select user_id from public.account_profiles on conflict do nothing;
insert into member_profile.content(owner_id,data)
select a.user_id,jsonb_build_object(
  'displayName',a.username,'firstName','','lastName','','dob',coalesce(to_char(a.date_of_birth,'YYYY-MM-DD'),''),
  'bio','','pronouns','none','location','','avatarAssetId',null,'avatarPreference','initials',
  'character',jsonb_build_object('kind','none','galleryId',null,'assetId',null),
  'appearance',jsonb_build_object('mode','light','start','#AABBCC','end','#112233'),
  'socialLinks','[]'::jsonb,'gamingLinks','[]'::jsonb,'favouriteGameIds','[]'::jsonb,'spotify',null
) from public.account_profiles a on conflict do nothing;
with repaired as (
  update member_profile.content c set data=jsonb_set(c.data,'{dob}',to_jsonb(to_char(a.date_of_birth,'YYYY-MM-DD')))
  from public.account_profiles a where a.user_id=c.owner_id and a.date_of_birth is not null and coalesce(c.data->>'dob','')=''
  returning c.owner_id
) update member_profile.state s set profile_revision=profile_revision+1 from repaired r where s.owner_id=r.owner_id;
do $$ declare u uuid; begin
  for u in select s.owner_id from member_profile.state s left join member_profile.overviews o on o.owner_id=s.owner_id
    where o.owner_id is null or o.revision<>s.profile_revision loop perform member_profile.rebuild(u); end loop;
end $$;

commit;
