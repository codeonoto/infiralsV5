begin;

create schema account_registration;
revoke all on schema account_registration from public, anon, authenticated, service_role;

create table account_registration.policy (
  singleton boolean primary key default true check (singleton),
  enabled boolean not null default false,
  teen_signup_enabled boolean not null default false,
  adult_assurance_required boolean not null default false
);
insert into account_registration.policy default values;

create table account_registration.guardians (
  id uuid primary key default gen_random_uuid(),
  teen_hash text not null unique check (teen_hash ~ '^[a-f0-9]{64}$'),
  invite_hash text not null unique check (invite_hash ~ '^[a-f0-9]{64}$'),
  review_kind text not null default 'guardian' check (review_kind in ('guardian', 'adult')),
  verified_email_digest text check (verified_email_digest ~ '^[a-f0-9]{64}$'),
  parent_hash text unique check (parent_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null default now() + interval '48 hours',
  notice_version text,
  consented_at timestamptz,
  verified_at timestamptz,
  reviewer_id uuid references auth.users(id) on delete set null,
  verification_reference text check (verification_reference ~ '^[A-Za-z0-9_-]{8,80}$'),
  kai_proof_hash text unique check (kai_proof_hash ~ '^[a-f0-9]{64}$'),
  kai_approver_hash text check (kai_approver_hash ~ '^[a-f0-9]{64}$'),
  kai_confirmation_sent_at timestamptz,
  revoked_at timestamptz,
  legacy_user_id uuid references auth.users(id) on delete cascade,
  user_id uuid unique references auth.users(id) on delete cascade deferrable initially deferred
);
create unique index guardian_one_legacy_request on account_registration.guardians(legacy_user_id)
  where legacy_user_id is not null and revoked_at is null;
create unique index registration_evidence_once on account_registration.guardians(verification_reference)
  where verified_at is not null;

create table account_registration.age_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  opened_by uuid references auth.users(id) on delete set null,
  opened_at timestamptz not null default now(),
  report_reference text not null check (report_reference ~ '^AR-[A-Za-z0-9_-]{8,60}$'),
  closed_by uuid references auth.users(id) on delete set null,
  closed_at timestamptz,
  verification_reference text unique check (verification_reference ~ '^AR-[A-Za-z0-9_-]{8,60}$'),
  check ((closed_at is null) = (verification_reference is null))
);
create unique index age_review_one_open on account_registration.age_reviews(user_id) where closed_at is null;

create table account_registration.onboarding_minors (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create table account_registration.permits (
  token_hash text primary key check (token_hash ~ '^[a-f0-9]{64}$'),
  email_hash text not null check (email_hash ~ '^[a-f0-9]{64}$'),
  guardian_id uuid references account_registration.guardians(id) on delete cascade,
  declared_dob date,
  adult_evidence text check (adult_evidence ~ '^[a-f0-9]{64}$'),
  oauth_provider text check (oauth_provider in ('google', 'discord')),
  unique (email_hash, oauth_provider),
  check (guardian_id is null or declared_dob is null),
  expires_at timestamptz not null default now() + interval '2 minutes'
);

create table account_registration.oauth_signup_intents (
  flow_id uuid primary key,
  provider text not null check (provider in ('google', 'discord')),
  signup_kind text not null check (signup_kind in ('adult', 'reviewed_adult', 'guardian')),
  declared_dob date,
  guardian_path text,
  adult_evidence text check (adult_evidence ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null default now() + interval '10 minutes'
);

create table account_registration.oauth_signup_checks (
  user_id uuid primary key references auth.users(id) on delete cascade deferrable initially deferred
);

create table account_registration.signup_birthdates (
  user_id uuid primary key references auth.users(id) on delete cascade deferrable initially deferred,
  dob date not null
);

create table account_registration.used_adult_assurance (
  evidence_hash text primary key check (evidence_hash ~ '^[a-f0-9]{64}$'),
  expires_at timestamptz not null default now() + interval '2 hours'
);

alter table account_registration.policy enable row level security;
alter table account_registration.guardians enable row level security;
alter table account_registration.permits enable row level security;
alter table account_registration.age_reviews enable row level security;
alter table account_registration.onboarding_minors enable row level security;
alter table account_registration.oauth_signup_intents enable row level security;
alter table account_registration.oauth_signup_checks enable row level security;
alter table account_registration.signup_birthdates enable row level security;
alter table account_registration.used_adult_assurance enable row level security;

create function account_registration.active() returns boolean
language sql stable security definer set search_path = '' as $$
  select enabled from account_registration.policy where singleton
$$;

create function account_registration.teen_signup_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select enabled and teen_signup_enabled from account_registration.policy where singleton
$$;

create function account_registration.adult_evidence_available(evidence text) returns boolean
language sql stable security definer set search_path = '' as $$
  select case when evidence is null then not (
      select adult_assurance_required from account_registration.policy where singleton)
    else evidence ~ '^[a-f0-9]{64}$' and not exists (
      select 1 from account_registration.used_adult_assurance where evidence_hash = evidence and expires_at > now()) end
$$;

create function account_registration.consume_adult_evidence(evidence text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not account_registration.adult_evidence_available(evidence) then return false; end if;
  if evidence is null then return true; end if;
  delete from account_registration.used_adult_assurance where expires_at <= now();
  insert into account_registration.used_adult_assurance(evidence_hash) values (evidence) on conflict do nothing;
  return found;
end $$;

create function account_registration.underage(dob date) returns boolean
language sql stable set search_path = '' as $$
  select dob > ((now() at time zone 'Asia/Kolkata')::date - interval '18 years')::date
$$;

create function account_registration.age_review_open(member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from account_registration.age_reviews where user_id = member and closed_at is null)
$$;

create function account_registration.community_restricted(member uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select account_registration.age_review_open(member)
    or exists (select 1 from account_registration.onboarding_minors where user_id = member)
    or exists (select 1 from account_registration.guardians where user_id = member and review_kind = 'guardian')
    or (account_registration.active() and exists (
      select 1 from public.account_profiles where user_id = member and (date_of_birth is null or account_registration.underage(date_of_birth))
    ))
$$;

create function public.guardian_start(teen text, invite text, legacy_user uuid default null, case_kind text default 'guardian') returns uuid
language plpgsql security definer set search_path = '' as $$
declare result uuid;
begin
  if not account_registration.active() or case_kind is null or case_kind not in ('guardian', 'adult') then return null; end if;
  if case_kind = 'guardian' and not account_registration.teen_signup_active() then return null; end if;
  if case_kind = 'adult' and legacy_user is not null then return null; end if;
  perform pg_advisory_xact_lock(50181222);
  if legacy_user is not null and (
      account_registration.age_review_open(legacy_user)
      or not exists (select 1 from auth.users where id = legacy_user and email_confirmed_at is not null
        and (banned_until is null or banned_until <= now()))
      or exists (select 1 from public.account_profiles where user_id = legacy_user
        and date_of_birth is not null and not account_registration.underage(date_of_birth)))
    then return null;
  end if;
  delete from account_registration.guardians where user_id is null and expires_at <= now();
  if (select count(*) from account_registration.guardians where user_id is null) >= 2000 then return null; end if;
  insert into account_registration.guardians(teen_hash, invite_hash, legacy_user_id, review_kind, notice_version, consented_at)
    values (teen, invite, legacy_user, case_kind, case when case_kind = 'adult' then '2026-11-22' end,
      case when case_kind = 'adult' then now() end) on conflict do nothing returning id into result;
  return result;
end $$;

create function public.guardian_consent(invite text, parent text) returns uuid
language sql security definer set search_path = '' as $$
  update account_registration.guardians
  set parent_hash = parent, consented_at = now(), notice_version = '2026-11-22'
  where account_registration.teen_signup_active() and review_kind = 'guardian' and invite_hash = invite and expires_at > now()
    and kai_proof_hash is null and consented_at is null and revoked_at is null
  returning id
$$;

create function public.guardian_rotate_invite(teen text, invite text) returns uuid
language sql security definer set search_path = '' as $$
  update account_registration.guardians set invite_hash = invite
  where account_registration.teen_signup_active() and review_kind = 'guardian' and teen_hash = teen and expires_at > now()
    and kai_proof_hash is null and consented_at is null and revoked_at is null
  returning id
$$;

create function public.guardian_cancel(teen text, case_kind text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  update account_registration.guardians set revoked_at = now()
  where account_registration.active() and teen_hash = teen and expires_at > now()
    and review_kind = case when case_kind = 'unsubmitted_guardian' then 'guardian' else case_kind end
    and verified_at is null and user_id is null and revoked_at is null
    and (case_kind <> 'unsubmitted_guardian' or (consented_at is null and legacy_user_id is null));
  return found;
end $$;

create function public.guardian_review(review_id uuid, reviewer uuid, evidence text, approve boolean,
  case_kind text default 'guardian', email_digest text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not account_registration.active() or reviewer is null or evidence is null or approve is null then return false; end if;
  if approve and case_kind = 'guardian' and not account_registration.teen_signup_active() then return false; end if;
  if approve and (email_digest is null or email_digest !~ '^[a-f0-9]{64}$') then return false; end if;
  update account_registration.guardians
  set reviewer_id = reviewer, verification_reference = evidence,
    verified_email_digest = case when approve then email_digest end,
    verified_at = case when approve then now() end,
    user_id = case when approve then legacy_user_id end,
    revoked_at = case when not approve then now() end,
    expires_at = case when approve then now() + interval '48 hours' else expires_at end
  where id = review_id and review_kind = case_kind and expires_at > now() and consented_at is not null
    and revoked_at is null and verified_at is null and user_id is null
    and (not approve or legacy_user_id is null or exists (
      select 1 from auth.users u where u.id = legacy_user_id
        and encode(sha256(convert_to(lower(trim(u.email)), 'UTF8')), 'hex') = email_digest
    ));
  return found;
end $$;

create function public.guardian_status(teen text, case_kind text default 'guardian', legacy_user uuid default null) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('status', case when revoked_at is not null then 'closed' when user_id is not null then 'used'
    when verified_at is not null then 'approved' when consented_at is not null then 'review' else 'pending' end,
    'reference', case when review_kind = 'adult' and revoked_at is null then id end)
  from account_registration.guardians
  where account_registration.active() and teen_hash = teen and review_kind = case_kind
    and legacy_user_id is not distinct from legacy_user and (expires_at > now() or user_id is not null)
$$;

create function account_registration.store_permit(token text, email_digest text, approval uuid, dob date, provider text, evidence text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  delete from account_registration.permits where expires_at <= now();
  insert into account_registration.permits(token_hash, email_hash, guardian_id, declared_dob, oauth_provider, adult_evidence, expires_at)
  values (token, email_digest, approval, dob, provider, evidence, now() + case when provider is null then interval '2 minutes' else interval '10 minutes' end)
  on conflict (email_hash, oauth_provider) do update set expires_at = excluded.expires_at
  where permits.guardian_id is not distinct from excluded.guardian_id
    and permits.declared_dob is not distinct from excluded.declared_dob
    and permits.adult_evidence is not distinct from excluded.adult_evidence;
  return found;
end $$;

create function public.guardian_issue_permit(token text, email_digest text, teen text, case_kind text, oauth_provider text default null, evidence text default null) returns boolean
language plpgsql security definer set search_path = '' as $$
declare approved uuid;
begin
  if not account_registration.active() or teen is null then return false; end if;
  if case_kind = 'guardian' and not account_registration.teen_signup_active() then return false; end if;
  if case_kind = 'adult' and not account_registration.adult_evidence_available(evidence) then return false; end if;
  select g.id into approved from account_registration.guardians g where g.teen_hash = teen and g.review_kind = case_kind
    and g.verified_at is not null and g.consented_at is not null and g.revoked_at is null and g.expires_at > now()
    and g.verified_email_digest = email_digest
    and g.legacy_user_id is null and (g.user_id is null or exists (
      select 1 from auth.users u where u.id = g.user_id and u.email_confirmed_at is null
        and encode(sha256(convert_to(lower(trim(u.email)), 'UTF8')), 'hex') = email_digest
    ));
  if approved is null then return false; end if;
  return account_registration.store_permit(token, email_digest, approved, null, oauth_provider, evidence);
end $$;

create function account_registration.adult_signup_status(email_digest text, dob date, guardian_path text) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if not account_registration.active() then return 'unavailable'; end if;
  if dob is not null and (dob < date '0001-01-01' or dob > (now() at time zone 'Asia/Kolkata')::date) then return 'invalid'; end if;
  if account_registration.underage(dob) then return 'underage'; end if;
  if exists (select 1 from account_registration.guardians g
    where g.review_kind = 'guardian' and (g.expires_at > now() or g.user_id is not null)
      and (g.verified_email_digest = email_digest
        or (g.teen_hash = guardian_path and
          (g.consented_at is not null or g.verified_at is not null or g.user_id is not null or g.legacy_user_id is not null))))
    then return 'review_required'; end if;
  if exists (select 1 from account_registration.guardians g
    where g.review_kind = 'guardian' and g.teen_hash = guardian_path and g.expires_at > now()
      and g.revoked_at is null) then return 'guardian_request_pending'; end if;
  return 'eligible';
end $$;

create function public.adult_declare_permit(token text, email_digest text, dob date, guardian_path text, oauth_provider text default null, evidence text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare eligibility text := account_registration.adult_signup_status(email_digest, dob, guardian_path);
begin
  if eligibility <> 'eligible' then return eligibility; end if;
  if not account_registration.adult_evidence_available(evidence) then return 'verification_required'; end if;
  if account_registration.store_permit(token, email_digest, null, dob, oauth_provider, evidence) then return 'issued'; end if;
  return 'pending';
end $$;

create function public.register_signup_oauth_intent(flow uuid, oauth_provider text, dob date, guardian_path text, callback text, signup_kind text, evidence text default null) returns text
language plpgsql security definer set search_path = '' as $$
declare eligibility text; target_kind text;
begin
  if not account_registration.active() or signup_kind is null or signup_kind not in ('adult', 'reviewed_adult', 'guardian')
    or oauth_provider is null or oauth_provider not in ('google', 'discord')
    or to_regclass('auth.flow_state') is null then return 'unavailable'; end if;
  if signup_kind = 'adult' then
    if dob is null then return 'invalid'; end if;
    eligibility := account_registration.adult_signup_status(null, dob, guardian_path);
    if eligibility <> 'eligible' then return eligibility; end if;
    if not account_registration.adult_evidence_available(evidence) then return 'verification_required'; end if;
  else
    target_kind := case when signup_kind = 'guardian' then 'guardian' else 'adult' end;
    if target_kind = 'guardian' and not account_registration.teen_signup_active() then return 'approval_required'; end if;
    if target_kind = 'adult' and not account_registration.adult_evidence_available(evidence) then return 'verification_required'; end if;
    if not exists (select 1 from account_registration.guardians g where g.teen_hash = guardian_path and g.review_kind = target_kind
      and g.verified_at is not null and g.consented_at is not null and g.revoked_at is null and g.expires_at > now()
      and g.legacy_user_id is null and g.user_id is null) then return 'approval_required'; end if;
  end if;
  -- GoTrue v2.197 uses the flow UUID as OAuth state and updates the flow in
  -- the same transaction that inserts a newly verified provider account.
  if not exists (select 1 from auth.flow_state f where f.id = flow and f.user_id is null
    and f.referrer = callback and f.provider_type = oauth_provider and f.authentication_method = 'oauth'
    and f.code_challenge_method = 's256' and f.code_challenge is not null and f.auth_code_issued_at is null
    and f.created_at > now() - interval '2 minutes') then return 'unavailable'; end if;
  delete from account_registration.oauth_signup_intents i where i.expires_at <= now()
    and not exists (select 1 from auth.flow_state f where f.id = i.flow_id);
  insert into account_registration.oauth_signup_intents(flow_id, provider, signup_kind, declared_dob, guardian_path, adult_evidence)
    values (flow, oauth_provider, signup_kind, case when signup_kind = 'adult' then dob end, guardian_path, evidence) on conflict do nothing;
  if found then return 'issued'; end if;
  return 'pending';
end $$;

create function public.guardian_parent_case(review_id uuid, parent text) returns jsonb
language sql stable security definer set search_path = '' as $$
  select jsonb_build_object('status', case when verified_at is not null then 'approved' else 'review' end)
  from account_registration.guardians
  where account_registration.active() and id = review_id and parent_hash = parent and review_kind = 'guardian'
    and kai_proof_hash is null and consented_at is not null and revoked_at is null and (expires_at > now() or user_id is not null)
$$;

create function public.guardian_verify_parent(review_id uuid, parent text, evidence text, email_digest text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not account_registration.teen_signup_active() or evidence is null or evidence !~ '^PV-[0-9a-f]{64}$'
     or email_digest is null or email_digest !~ '^[0-9a-f]{64}$' then return false; end if;
  update account_registration.guardians set verification_reference = evidence, verified_email_digest = email_digest,
    verified_at = now(), user_id = legacy_user_id, expires_at = now() + interval '48 hours'
  where id = review_id and parent_hash = parent and review_kind = 'guardian' and expires_at > now()
    and kai_proof_hash is null and consented_at is not null and revoked_at is null and verified_at is null and user_id is null
    and (legacy_user_id is null or exists (
      select 1 from auth.users u where u.id = legacy_user_id
        and encode(sha256(convert_to(lower(trim(u.email)), 'UTF8')), 'hex') = email_digest
    ));
  return found or exists (select 1 from account_registration.guardians where id = review_id
    and parent_hash = parent and verification_reference = evidence and verified_email_digest = email_digest
    and verified_at is not null and revoked_at is null and (expires_at > now() or user_id is not null));
end $$;

create function public.guardian_prepare_kai_confirmation(teen text, invite text, proof text, approver text) returns text
language plpgsql security definer set search_path = '' as $$
declare current_state text;
begin
  if not account_registration.teen_signup_active() or not coalesce(
    teen ~ '^[a-f0-9]{64}$' and invite ~ '^[a-f0-9]{64}$' and proof ~ '^[a-f0-9]{64}$' and approver ~ '^[a-f0-9]{64}$', false)
    then return 'closed'; end if;
  if not exists (select 1 from account_registration.guardians where kai_proof_hash = proof) then
    perform pg_advisory_xact_lock(50181222);
    delete from account_registration.guardians where user_id is null and expires_at <= now();
    if (select count(*) from account_registration.guardians where user_id is null) >= 2000 then return 'closed'; end if;
    insert into account_registration.guardians (teen_hash, invite_hash, kai_proof_hash, kai_approver_hash)
      values (teen, invite, proof, approver) on conflict (kai_proof_hash) do nothing;
  end if;
  select case when g.user_id is not null then 'used' when g.verified_at is not null then 'approved'
    when g.kai_confirmation_sent_at is not null then 'sent' else 'pending' end into current_state
  from account_registration.guardians g where g.kai_proof_hash = proof and g.teen_hash = teen and g.invite_hash = invite
    and (g.kai_approver_hash = approver or g.verified_at is not null)
    and g.revoked_at is null and (g.expires_at > now() or g.user_id is not null);
  return coalesce(current_state, 'closed');
end $$;

create function public.guardian_kai_confirmation_sent(teen text, proof text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not account_registration.teen_signup_active() then return false; end if;
  update account_registration.guardians set kai_confirmation_sent_at = coalesce(kai_confirmation_sent_at, now())
    where teen_hash = teen and kai_proof_hash = proof and expires_at > now() and revoked_at is null;
  return found;
end $$;

create function public.guardian_kai_confirmation_status(invite text) returns text
language sql stable security definer set search_path = '' as $$
  select case when verified_at is null then 'pending' else 'approved' end
  from account_registration.guardians
  where account_registration.teen_signup_active() and invite_hash = invite
    and kai_proof_hash is not null and revoked_at is null and expires_at > now()
$$;

create function public.guardian_confirm_kai_email(invite text, parent text, child_email text) returns boolean
language plpgsql security definer set search_path = '' as $$
begin
  if not account_registration.teen_signup_active() or not coalesce(
    invite ~ '^[a-f0-9]{64}$' and parent ~ '^[a-f0-9]{64}$' and child_email ~ '^[a-f0-9]{64}$', false)
    then return false; end if;
  update account_registration.guardians
  set parent_hash = parent, consented_at = now(), verified_at = now(), notice_version = '2026-11-22',
    verification_reference = 'PV-' || kai_proof_hash, verified_email_digest = child_email,
    kai_approver_hash = null, expires_at = now() + interval '48 hours'
  where invite_hash = invite and kai_proof_hash is not null and kai_approver_hash <> child_email
    and verified_at is null and user_id is null and revoked_at is null and expires_at > now();
  return found or exists (select 1 from account_registration.guardians
    where invite_hash = invite and kai_proof_hash is not null and parent_hash = parent and verified_email_digest = child_email
      and verified_at is not null and revoked_at is null and expires_at > now());
end $$;

create function account_registration.consume_permit() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  permit text := new.raw_user_meta_data ->> 'infirals_signup_permit';
  provider text := new.raw_app_meta_data ->> 'provider';
  target_email text := lower(trim(new.email));
  email_digest text := encode(sha256(convert_to(target_email, 'UTF8')), 'hex');
  approved uuid;
  declared date;
  evidence text;
begin
  new.raw_user_meta_data := new.raw_user_meta_data - 'infirals_signup_permit' - 'infirals_signup_birthdate';
  if not account_registration.active() then return new; end if;
  if provider in ('google', 'discord') then
    if new.raw_user_meta_data -> 'email_verified' is distinct from 'true'::jsonb
        or lower(trim(new.raw_user_meta_data ->> 'email')) is distinct from target_email then
      raise exception 'The provider must verify the signup email' using errcode = '42501';
    end if;
    insert into account_registration.oauth_signup_checks(user_id) values (new.id);
    return new;
  else
    delete from account_registration.permits
      where token_hash = encode(sha256(convert_to(permit, 'UTF8')), 'hex')
        and email_hash = email_digest and oauth_provider is null and expires_at > now()
      returning guardian_id, declared_dob, adult_evidence into approved, declared, evidence;
  end if;
  if not found then raise exception 'Complete INFIRALS signup before creating an account' using errcode = '42501'; end if;
  if (approved is null or exists (select 1 from account_registration.guardians where id = approved and review_kind = 'adult'))
      and not account_registration.consume_adult_evidence(evidence) then
    raise exception 'Verify your age before creating an account' using errcode = '42501';
  end if;
  if declared is not null then
    insert into account_registration.signup_birthdates(user_id, dob) values (new.id, declared);
    new.raw_user_meta_data := jsonb_set(new.raw_user_meta_data, '{infirals_signup_birthdate}', to_jsonb(declared));
  end if;
  if approved is null then return new; end if;
  update account_registration.guardians set user_id = new.id where id = approved and user_id is null
    and (review_kind = 'adult' or account_registration.teen_signup_active())
    and verified_at is not null and revoked_at is null and expires_at > now();
  if not found then raise exception 'Signup approval is unavailable' using errcode = '42501'; end if;
  return new;
end $$;

create trigger infirals_registration_guard before insert on auth.users
  for each row execute function account_registration.consume_permit();

create function account_registration.complete_signup_oauth() returns trigger
language plpgsql security definer set search_path = '' as $$
declare intent account_registration.oauth_signup_intents%rowtype; member_email text; member_provider text; digest text; target_kind text;
begin
  if old.user_id is not null or new.user_id is null or new.auth_code_issued_at is null then return new; end if;
  if not exists (select 1 from account_registration.oauth_signup_checks where user_id = new.user_id) then
    delete from account_registration.oauth_signup_intents i where i.flow_id = new.id;
    return new;
  end if;
  select lower(trim(u.email)), u.raw_app_meta_data ->> 'provider' into member_email, member_provider
    from auth.users u where u.id = new.user_id;
  if new.referrer ~ '[?&]intent=login(&|$)' then
    raise exception 'INFIRALS_OAUTH_SIGNUP_REQUIRED' using errcode = '42501';
  end if;
  delete from account_registration.oauth_signup_intents i where i.flow_id = new.id returning * into intent;
  if not found then return new; end if; -- The legacy email-bound permit is checked at commit.
  if member_email is null or intent.expires_at <= now() or intent.provider is distinct from new.provider_type
    or intent.provider is distinct from member_provider
    then raise exception 'Complete INFIRALS signup before creating an account' using errcode = '42501'; end if;
  digest := encode(sha256(convert_to(member_email, 'UTF8')), 'hex');
  if intent.signup_kind = 'adult' then
    if account_registration.adult_signup_status(digest, intent.declared_dob, intent.guardian_path) <> 'eligible'
      then raise exception 'Complete INFIRALS signup before creating an account' using errcode = '42501'; end if;
    if not account_registration.consume_adult_evidence(intent.adult_evidence) then
      raise exception 'Verify your age before creating an account' using errcode = '42501';
    end if;
    insert into account_registration.signup_birthdates(user_id, dob) values (new.user_id, intent.declared_dob);
  else
    target_kind := case when intent.signup_kind = 'guardian' then 'guardian' else 'adult' end;
    if target_kind = 'adult' and not account_registration.consume_adult_evidence(intent.adult_evidence) then
      raise exception 'Verify your age before creating an account' using errcode = '42501';
    end if;
    update account_registration.guardians set user_id = new.user_id
    where teen_hash = intent.guardian_path and review_kind = target_kind and verified_email_digest = digest
      and (review_kind = 'adult' or account_registration.teen_signup_active())
      and consented_at is not null and verified_at is not null and revoked_at is null and expires_at > now()
      and user_id is null and legacy_user_id is null;
    if not found then raise exception 'Signup approval is unavailable' using errcode = '42501'; end if;
  end if;
  delete from account_registration.oauth_signup_checks where user_id = new.user_id;
  return new;
end $$;

do $$ begin
  if to_regclass('auth.flow_state') is not null then
    create trigger infirals_complete_signup_oauth after update of user_id on auth.flow_state
      for each row execute function account_registration.complete_signup_oauth();
  end if;
end $$;

create function account_registration.require_oauth_signup_check() returns trigger
language plpgsql security definer set search_path = '' as $$
declare approval uuid; declared date; evidence text;
begin
  if not exists (select 1 from account_registration.oauth_signup_checks where user_id = new.id) then return null; end if;
  delete from account_registration.permits where oauth_provider = new.raw_app_meta_data ->> 'provider'
    and email_hash = encode(sha256(convert_to(lower(trim(new.email)), 'UTF8')), 'hex') and expires_at > now()
    returning guardian_id, declared_dob, adult_evidence into approval, declared, evidence;
  if not found then raise exception 'INFIRALS_OAUTH_SIGNUP_REQUIRED' using errcode = '42501'; end if;
  if (approval is null or exists (select 1 from account_registration.guardians where id = approval and review_kind = 'adult'))
      and not account_registration.consume_adult_evidence(evidence) then
    raise exception 'Verify your age before creating an account' using errcode = '42501';
  end if;
  if approval is not null then
    update account_registration.guardians set user_id = new.id where id = approval and user_id is null
      and (review_kind = 'adult' or account_registration.teen_signup_active())
      and verified_at is not null and revoked_at is null and expires_at > now();
    if not found then raise exception 'Signup approval is unavailable' using errcode = '42501'; end if;
  elsif declared is not null then
    insert into account_registration.signup_birthdates(user_id, dob) values (new.id, declared);
    update auth.users set raw_user_meta_data = jsonb_set(raw_user_meta_data, '{infirals_signup_birthdate}', to_jsonb(declared))
    where id = new.id;
  end if;
  delete from account_registration.oauth_signup_checks where user_id = new.id;
  return null;
end $$;

create constraint trigger infirals_require_oauth_signup after insert on auth.users
  deferrable initially deferred for each row execute function account_registration.require_oauth_signup_check();

create function public.account_oauth_guard_ready() returns boolean
language sql stable security definer set search_path = '' as $$
  select account_registration.active() and to_regclass('auth.flow_state') is not null;
$$;
revoke all on function public.account_oauth_guard_ready() from public, anon, authenticated;
grant execute on function public.account_oauth_guard_ready() to service_role;

create function public.account_signup_birthdate() returns text
language sql stable security definer set search_path = '' as $$
  select to_char(dob, 'YYYY-MM-DD') from account_registration.signup_birthdates where user_id = auth.uid()
$$;
revoke all on function public.register_signup_oauth_intent(uuid,text,date,text,text,text,text), public.account_signup_birthdate()
  from public, anon, authenticated, service_role;
grant execute on function public.register_signup_oauth_intent(uuid,text,date,text,text,text,text) to service_role;
grant execute on function public.account_signup_birthdate() to authenticated;

create function account_registration.check_profile() returns trigger
language plpgsql security definer set search_path = '' as $$
declare guardian account_registration.guardians%rowtype; policy_active boolean := account_registration.active(); declared date;
begin
  select * into guardian from account_registration.guardians where user_id = new.user_id;
  if auth.uid() = new.user_id and account_registration.age_review_open(new.user_id) then
    raise exception 'Account age review is pending' using errcode = '42501';
  end if;
  if guardian.revoked_at is not null then raise exception 'Guardian approval was withdrawn' using errcode = '42501'; end if;
  if policy_active and guardian.review_kind is distinct from 'guardian'
    and exists (select 1 from account_registration.onboarding_minors where user_id = new.user_id) then
    raise exception 'Verified guardian approval is required' using errcode = '42501';
  end if;
  if policy_active and account_registration.underage(new.date_of_birth)
    and (guardian.review_kind is distinct from 'guardian' or guardian.verified_at is null)
    and (tg_op = 'INSERT' or new.date_of_birth is distinct from old.date_of_birth) then
    raise exception 'Verified guardian approval is required' using errcode = '42501';
  end if;
  if guardian.review_kind = 'guardian' or (policy_active and account_registration.underage(new.date_of_birth)) then
    new.marketing_opt_in := false;
  end if;
  if policy_active and tg_op = 'INSERT' then new.terms_version := '2026-11-22'; end if;
  if tg_op = 'INSERT' then
    select dob into declared from account_registration.signup_birthdates where user_id = new.user_id;
    if declared is not null and new.date_of_birth is not null and declared <> new.date_of_birth then
      raise exception 'Use the date of birth from signup' using errcode = '42501';
    end if;
    new.date_of_birth := coalesce(new.date_of_birth, declared);
    delete from account_registration.signup_birthdates where user_id = new.user_id;
    update auth.users set raw_user_meta_data = raw_user_meta_data - 'infirals_signup_birthdate'
    where id = new.user_id and raw_user_meta_data ? 'infirals_signup_birthdate';
  end if;
  return new;
end $$;

create trigger infirals_guardian_profile_check before insert or update of date_of_birth, marketing_opt_in on public.account_profiles
  for each row execute function account_registration.check_profile();

create or replace function public.complete_account_profile(p_username text, p_marketing_opt_in boolean, p_terms_accepted boolean, p_date_of_birth date)
returns void language plpgsql security definer set search_path = '' as $$
declare member_id uuid := auth.uid();
begin
  if member_id is null then raise exception 'Authentication required' using errcode = '42501'; end if;
  if p_date_of_birth is null or not isfinite(p_date_of_birth) or p_date_of_birth < date '0001-01-01'
    or p_date_of_birth > (now() at time zone 'UTC')::date then raise exception 'Invalid date of birth' using errcode = '22023'; end if;
  perform pg_advisory_xact_lock(hashtextextended(member_id::text, 0));
  if exists (select 1 from public.account_profiles where user_id = member_id) then return; end if;
  if exists (select 1 from account_registration.signup_birthdates d where d.user_id = member_id and d.dob <> p_date_of_birth)
    then raise exception 'Use the date of birth from signup' using errcode = '42501'; end if;
  perform public.complete_account_profile(p_username, p_marketing_opt_in, p_terms_accepted);
  update public.account_profiles set date_of_birth = p_date_of_birth where user_id = member_id and date_of_birth is distinct from p_date_of_birth;
end $$;

create function account_registration.hide_minor_overview() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if account_registration.community_restricted(new.owner_id) then return null; end if;
  return new;
end $$;

create trigger infirals_guardian_overview_check before insert or update on member_profile.overviews
  for each row execute function account_registration.hide_minor_overview();

create function account_registration.clear_minor_overview() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if account_registration.community_restricted(new.user_id) then
    delete from member_profile.overviews where owner_id = new.user_id;
  end if;
  return new;
end $$;

create trigger infirals_guardian_clear_overview after update of date_of_birth on public.account_profiles
  for each row execute function account_registration.clear_minor_overview();

alter function public.get_member_overview(text) rename to guardian_overview_base;
do $$ begin
  execute replace(pg_get_functiondef('public.guardian_overview_base(text)'::regprocedure),
    'get_member_overview.username', 'guardian_overview_base.username');
end $$;
create function public.get_member_overview(username text) returns jsonb
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from public.account_profiles a where a.username = get_member_overview.username
      and account_registration.community_restricted(a.user_id)) then return null; end if;
  return public.guardian_overview_base(username);
end $$;
revoke all on function public.guardian_overview_base(text), public.get_member_overview(text) from public, anon, authenticated, service_role;
grant execute on function public.get_member_overview(text) to anon, authenticated, service_role;

alter function member_profile.authorize_media(uuid) rename to guardian_authorize_media_base;
do $$ begin
  execute replace(pg_get_functiondef('member_profile.guardian_authorize_media_base(uuid)'::regprocedure),
    'authorize_media.aid', 'guardian_authorize_media_base.aid');
end $$;
create function member_profile.authorize_media(aid uuid) returns text
language plpgsql security definer set search_path = '' as $$
begin
  if exists (select 1 from member_profile.assets a where a.id = aid
      and account_registration.community_restricted(a.owner_id)) then return null; end if;
  return member_profile.guardian_authorize_media_base(aid);
end $$;
revoke all on function member_profile.authorize_media(uuid), member_profile.guardian_authorize_media_base(uuid) from public, anon, authenticated, service_role;
grant execute on function member_profile.authorize_media(uuid) to service_role;

create or replace function member_profile.verify_session(sid uuid) returns boolean
language sql security definer set search_path = '' as $$
  select not account_registration.community_restricted(auth.uid()) and exists (
    select 1 from auth.sessions where id = sid and user_id = auth.uid() and (not_after is null or not_after > now())
  )
  and (not account_registration.active() or exists (
    select 1 from public.account_profiles where user_id = auth.uid() and date_of_birth is not null
  ))
$$;

create function account_registration.apply_visibility_policy() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.enabled and not old.enabled then
    delete from member_profile.overviews o using public.account_profiles a
      where a.user_id = o.owner_id and account_registration.underage(a.date_of_birth);
    update public.account_profiles set marketing_opt_in = false
      where marketing_opt_in and (date_of_birth is null or account_registration.underage(date_of_birth));
  end if;
  return new;
end $$;

create trigger infirals_guardian_visibility_policy after update of enabled on account_registration.policy
  for each row execute function account_registration.apply_visibility_policy();

create function public.guardian_withdraw(parent text) returns boolean
language plpgsql security definer set search_path = '' as $$
declare member uuid;
begin
  update account_registration.guardians set revoked_at = coalesce(revoked_at, now())
    where parent_hash = parent and (user_id is not null or expires_at > now()) returning user_id into member;
  if not found then return false; end if;
  if member is not null then
    update auth.users set banned_until = now() + interval '100 years' where id = member;
    delete from auth.sessions where user_id = member;
    delete from member_profile.overviews where owner_id = member;
  end if;
  return true;
end $$;

create function public.guardian_account_state() returns text
language sql stable security definer set search_path = '' as $$
  select case
    when g.revoked_at is not null then 'closed'
    when account_registration.age_review_open(actor.id) then 'age_review'
    when g.review_kind = 'guardian' then 'private'
    when not account_registration.active() then 'ordinary'
    when exists (select 1 from account_registration.onboarding_minors where user_id = actor.id) then 'held'
    when a.user_id is not null and a.date_of_birth is null then 'age_missing'
    when account_registration.underage(a.date_of_birth) and g.id is null then 'held'
    when account_registration.community_restricted(auth.uid()) then 'private'
    else 'ordinary' end
  from (select auth.uid() as id) actor
  left join account_registration.guardians g on g.user_id = actor.id
  left join public.account_profiles a on a.user_id = actor.id
$$;

create function public.guardian_confirm_existing_age(dob date) returns text
language plpgsql security definer set search_path = '' as $$
declare member uuid := auth.uid();
begin
  if member is null or not account_registration.active() or account_registration.age_review_open(member)
    or exists (select 1 from account_registration.onboarding_minors where user_id = member) then return 'unavailable'; end if;
  if dob is null or dob < date '0001-01-01' or dob > (now() at time zone 'UTC')::date then return 'invalid'; end if;
  perform pg_advisory_xact_lock(50181222);
  if not exists (select 1 from public.account_profiles where user_id = member and date_of_birth is null)
    or exists (select 1 from account_registration.guardians where user_id = member or
      (legacy_user_id = member and revoked_at is null and expires_at > now())) then return 'unavailable'; end if;
  if account_registration.underage(dob) then return 'guardian_required'; end if;
  update public.account_profiles set date_of_birth = dob
    where user_id = member and date_of_birth is null;
  return case when found then 'confirmed' else 'unavailable' end;
end $$;

create function public.guardian_note_onboarding_age(dob date) returns boolean
language plpgsql security definer set search_path = '' as $$
declare member uuid := auth.uid();
begin
  if member is null or not account_registration.active() or account_registration.underage(dob) is not true then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(member::text, 0));
  if exists (select 1 from public.account_profiles where user_id = member)
    or exists (select 1 from account_registration.guardians where user_id = member and review_kind = 'guardian'
      and verified_at is not null and revoked_at is null) then return false; end if;
  insert into account_registration.onboarding_minors(user_id) values (member) on conflict do nothing;
  return true;
end $$;

create function public.guardian_registration_enabled() returns boolean
language sql stable security definer set search_path = '' as $$ select account_registration.active() $$;

create function public.guardian_identity_active() returns boolean
language sql stable security definer set search_path = '' as $$
  select not account_registration.age_review_open(auth.uid())
    and not exists (select 1 from account_registration.guardians where user_id = auth.uid() and revoked_at is not null)
    and (not account_registration.active() or exists (
      select 1 from public.account_profiles where user_id = auth.uid() and date_of_birth is not null
    ))
$$;
create policy guardian_active_account_read on public.account_profiles as restrictive for select to authenticated
  using ((select public.guardian_identity_active()));

create function public.account_age_review_open(member uuid, reviewer uuid, report text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare review_id uuid;
begin
  if not account_registration.active() or reviewer is null or reviewer = member then return null; end if;
  perform pg_advisory_xact_lock(50181222);
  perform 1 from public.account_profiles where user_id = member for update;
  if (not found and not exists (select 1 from account_registration.onboarding_minors where user_id = member))
    or exists (select 1 from account_registration.guardians where user_id = member
    or (legacy_user_id = member and revoked_at is null and expires_at > now())) then return null; end if;
  insert into account_registration.age_reviews(user_id, opened_by, report_reference)
    values (member, reviewer, report) on conflict (user_id) where closed_at is null do nothing returning id into review_id;
  if review_id is null then
    select id into review_id from account_registration.age_reviews
      where user_id = member and closed_at is null and report_reference = report;
    return review_id;
  end if;
  update public.account_profiles set marketing_opt_in = false where user_id = member and marketing_opt_in;
  delete from auth.sessions where user_id = member;
  return review_id;
end $$;

create function public.account_age_review_restore(review_id uuid, reviewer uuid, evidence text, dob date) returns boolean
language plpgsql security definer set search_path = '' as $$
declare member uuid;
begin
  if not account_registration.active() or reviewer is null or dob is null
    or dob < date '0001-01-01' or account_registration.underage(dob) then return false; end if;
  select user_id into member from account_registration.age_reviews where id = review_id and closed_at is null;
  if member is null or member = reviewer then return false; end if;
  perform pg_advisory_xact_lock(hashtextextended(member::text, 0));
  perform 1 from public.account_profiles where user_id = member for update;
  if exists (select 1 from account_registration.guardians where user_id = member) then return false; end if;
  update account_registration.age_reviews set closed_at = now(), closed_by = reviewer, verification_reference = evidence
    where id = review_id and closed_at is null;
  if not found then return false; end if;
  delete from account_registration.onboarding_minors where user_id = member;
  update public.account_profiles set date_of_birth = dob where user_id = member;
  if not found then
    update auth.users set raw_user_meta_data = jsonb_set(coalesce(raw_user_meta_data, '{}'::jsonb), '{infirals_signup_birthdate}', to_jsonb(dob))
      where id = member;
  end if;
  return true;
end $$;

revoke all on all functions in schema account_registration from public, anon, authenticated, service_role;
revoke all on function public.guardian_start(text,text,uuid,text), public.guardian_consent(text,text),
  public.guardian_rotate_invite(text,text),
  public.guardian_cancel(text,text), public.guardian_review(uuid,uuid,text,boolean,text,text), public.guardian_status(text,text,uuid),
  public.guardian_issue_permit(text,text,text,text,text,text), public.guardian_withdraw(text),
  public.adult_declare_permit(text,text,date,text,text,text), public.guardian_parent_case(uuid,text), public.guardian_verify_parent(uuid,text,text,text),
  public.guardian_registration_enabled(), public.guardian_account_state(), public.guardian_identity_active(),
  public.guardian_confirm_existing_age(date) from public, anon, authenticated, service_role;
grant execute on function public.guardian_start(text,text,uuid,text), public.guardian_consent(text,text),
  public.guardian_rotate_invite(text,text),
  public.guardian_cancel(text,text), public.guardian_review(uuid,uuid,text,boolean,text,text), public.guardian_status(text,text,uuid),
  public.guardian_issue_permit(text,text,text,text,text,text), public.guardian_withdraw(text),
  public.adult_declare_permit(text,text,date,text,text,text), public.guardian_parent_case(uuid,text), public.guardian_verify_parent(uuid,text,text,text),
  public.guardian_registration_enabled() to service_role;
grant execute on function public.guardian_account_state(), public.guardian_identity_active(), public.guardian_confirm_existing_age(date) to authenticated;
revoke all on function public.guardian_prepare_kai_confirmation(text,text,text,text), public.guardian_kai_confirmation_sent(text,text),
  public.guardian_kai_confirmation_status(text), public.guardian_confirm_kai_email(text,text,text) from public, anon, authenticated, service_role;
grant execute on function public.guardian_prepare_kai_confirmation(text,text,text,text), public.guardian_kai_confirmation_sent(text,text),
  public.guardian_kai_confirmation_status(text), public.guardian_confirm_kai_email(text,text,text) to service_role;
revoke all on function public.guardian_note_onboarding_age(date) from public, anon, authenticated, service_role;
grant execute on function public.guardian_note_onboarding_age(date) to authenticated;
revoke all on function public.account_age_review_open(uuid,uuid,text), public.account_age_review_restore(uuid,uuid,text,date) from public, anon, authenticated, service_role;
grant execute on function public.account_age_review_open(uuid,uuid,text), public.account_age_review_restore(uuid,uuid,text,date) to service_role;

commit;
