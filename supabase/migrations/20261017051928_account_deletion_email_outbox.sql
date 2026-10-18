begin;
create table member_profile.account_email_outbox (
 id uuid primary key default gen_random_uuid(),
 owner_id uuid not null,
 recipient text,
 kind text not null check(kind in ('scheduled','cancelled','deleted')),
 due_at timestamptz,
 created_at timestamptz not null default now(),
 next_attempt_at timestamptz not null default now(),
 attempts integer not null default 0,
 lease_token uuid,
 lease_until timestamptz,
 sent_at timestamptz,
 check(recipient is null or length(recipient)<=254)
);
alter table member_profile.account_email_outbox enable row level security;
revoke all on member_profile.account_email_outbox from public,anon,authenticated,service_role;
create index account_email_outbox_ready on member_profile.account_email_outbox(next_attempt_at) where sent_at is null;

create function member_profile.queue_account_deletion_email() returns trigger
language plpgsql security definer set search_path='' as $$
declare address text; begin
 if tg_op='INSERT' then
  select email into address from auth.users where id=new.owner_id and email_confirmed_at is not null;
  if address is not null then insert into member_profile.account_email_outbox(owner_id,recipient,kind,due_at) values(new.owner_id,address,'scheduled',new.due_at); end if;
  return new;
 end if;
 -- Cascading deletion of a processing job is not cancellation.
 if old.status='scheduled' and old.due_at>now() then
  select email into address from auth.users where id=old.owner_id and email_confirmed_at is not null;
  if address is not null then insert into member_profile.account_email_outbox(owner_id,recipient,kind) values(old.owner_id,address,'cancelled'); end if;
 end if;
 return old;
end $$;
create trigger account_deletion_email_events after insert or delete on member_profile.account_deletions for each row execute function member_profile.queue_account_deletion_email();

create function member_profile.queue_deleted_account_email() returns trigger
language plpgsql security definer set search_path='' as $$
begin
 if old.email is not null and old.email_confirmed_at is not null and exists(select 1 from member_profile.account_deletions d where d.owner_id=old.id and d.status='processing' and d.due_at<=now()) then
  insert into member_profile.account_email_outbox(owner_id,recipient,kind) values(old.id,old.email,'deleted');
 end if;
 return old;
end $$;
-- BEFORE captures the verified address before Auth's cascading row deletion.
-- The queued event commits only if the Auth deletion transaction succeeds.
create trigger infirals_deleted_account_email before delete on auth.users for each row execute function member_profile.queue_deleted_account_email();

create function member_profile.claim_account_emails() returns table(id uuid,recipient text,kind text,due_at timestamptz,lease_token uuid)
language plpgsql security definer set search_path='' as $$
begin
 -- Stop retaining recipient addresses after the bounded retry period.
 update member_profile.account_email_outbox o set recipient=null where o.recipient is not null and o.created_at<now()-interval '24 hours';
 -- A notice about deactivation is stale once the account is restored or deleted.
 update member_profile.account_email_outbox o set recipient=null where o.kind='scheduled' and o.sent_at is null and o.recipient is not null and not exists(select 1 from member_profile.account_deletions d where d.owner_id=o.owner_id and d.status='scheduled' and d.due_at=o.due_at);
 -- A delayed restoration notice must not describe a deleted/deactivated account as active.
 update member_profile.account_email_outbox o set recipient=null where o.kind='cancelled' and o.sent_at is null and o.recipient is not null and (not exists(select 1 from auth.users u where u.id=o.owner_id) or exists(select 1 from member_profile.account_deletions d where d.owner_id=o.owner_id));
 return query with ready as (
  select o.id from member_profile.account_email_outbox o where o.recipient is not null and o.sent_at is null and o.attempts<20 and o.next_attempt_at<=now() and (o.lease_until is null or o.lease_until<now()) order by o.created_at for update skip locked limit 5
 ) update member_profile.account_email_outbox o set lease_token=gen_random_uuid(),lease_until=now()+interval '5 minutes',attempts=o.attempts+1 from ready where o.id=ready.id returning o.id,o.recipient,o.kind,o.due_at,o.lease_token;
end $$;
create function member_profile.finish_account_email(event_id uuid,token uuid,accepted boolean) returns void
language sql security definer set search_path='' as $$
 update member_profile.account_email_outbox o set sent_at=case when accepted then now() else null end,recipient=case when accepted then null else o.recipient end,next_attempt_at=now()+interval '5 minutes',lease_until=null,lease_token=null where o.id=event_id and o.lease_token=token and o.lease_until>now()
$$;
revoke all on function member_profile.queue_account_deletion_email(),member_profile.queue_deleted_account_email(),member_profile.claim_account_emails(),member_profile.finish_account_email(uuid,uuid,boolean) from public,anon,authenticated,service_role;
grant execute on function member_profile.claim_account_emails(),member_profile.finish_account_email(uuid,uuid,boolean) to service_role;
commit;
