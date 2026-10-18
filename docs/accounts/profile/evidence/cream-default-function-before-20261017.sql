CREATE OR REPLACE FUNCTION member_profile.initialize_account_profile()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
end $function$
