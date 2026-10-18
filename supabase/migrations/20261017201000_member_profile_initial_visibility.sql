begin;
-- The visitor projection requires profile_revision > 0. Automatic initialization
-- must satisfy that existing gate, including accounts backfilled before this fix.
create or replace function member_profile.initialize_account_profile() returns trigger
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
  update member_profile.state set profile_revision=1 where owner_id=new.user_id and profile_revision=0;
  perform member_profile.rebuild(new.user_id);
  return new;
end $$;
revoke all on function member_profile.initialize_account_profile() from public,anon,authenticated,service_role;
do $$ declare u uuid; begin
  for u in update member_profile.state s set profile_revision=1
    where profile_revision=0 and exists(select 1 from member_profile.content c where c.owner_id=s.owner_id)
    returning owner_id loop perform member_profile.rebuild(u); end loop;
end $$;
commit;
