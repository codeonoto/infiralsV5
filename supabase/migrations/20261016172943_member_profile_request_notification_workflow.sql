create or replace function member_profile.notification_from_request() returns trigger
language plpgsql security definer set search_path='' as $$
declare recipient uuid; name text; begin
 recipient:=case when new.requester_id=new.low_id then new.high_id else new.low_id end;
 if new.status<>'pending' then
  delete from member_profile.notification_history where owner_id=recipient and category='requests' and event_key like 'request:'||new.requester_id::text||':%';
  if tg_op='UPDATE' and old.status='pending' and new.status='accepted' then
   select username into name from public.account_profiles where user_id=recipient;
   perform member_profile.add_notification(new.requester_id,'accepted:'||recipient::text||':'||new.updated_at::text,'system','@'||name||' accepted your friend request','socials',new.updated_at);
  end if;
  return new;
 end if;
 if tg_op='UPDATE' and old.status='pending' and old.requester_id=new.requester_id then return new;end if;
 if exists(select 1 from member_profile.blocks where (owner_id=recipient and target_id=new.requester_id) or (target_id=recipient and owner_id=new.requester_id)) then return new;end if;
 select username into name from public.account_profiles where user_id=new.requester_id;
 delete from member_profile.notification_history where owner_id=recipient and category='requests' and event_key like 'request:'||new.requester_id::text||':%';
 perform member_profile.add_notification(recipient,'request:'||new.requester_id::text||':'||new.updated_at::text,'requests','@'||name||' sent a friend request','socials',new.updated_at);return new;
end $$;
revoke all on function member_profile.notification_from_request() from public,anon,authenticated,service_role;
-- Old cancelled requests are not actionable notifications.
delete from member_profile.notification_history n where n.category='requests' and n.event_key like 'request:%'
 and not exists(select 1 from member_profile.relationships r where r.status='pending' and r.requester_id::text=split_part(n.event_key,':',2) and n.owner_id in(r.low_id,r.high_id) and n.owner_id<>r.requester_id);
