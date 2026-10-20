-- Anonymous article feedback is server-only; no public counts or row access.
begin;
do $$ begin
  if not exists (select 1 from pg_roles where rolname = 'content_feedback_writer') then
    create role content_feedback_writer nologin;
  end if;
end $$;
create schema if not exists content_feedback;
revoke all on schema content_feedback from public, anon, authenticated;
grant usage on schema content_feedback to content_feedback_writer;
create table if not exists content_feedback.votes (
  article_id text not null check (article_id ~ '^[A-Za-z0-9_-]{1,100}$'),
  voter_hash text not null check (voter_hash ~ '^[a-f0-9]{64}$'),
  answer smallint not null check (answer in (0,1)),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  primary key (article_id, voter_hash)
);
create table if not exists content_feedback.write_limits (
  voter_hash text primary key check (voter_hash ~ '^[a-f0-9]{64}$'),
  minute bigint not null,
  writes integer not null check (writes between 1 and 30)
);
alter table content_feedback.votes enable row level security;
alter table content_feedback.votes force row level security;
alter table content_feedback.write_limits enable row level security;
alter table content_feedback.write_limits force row level security;
revoke all on all tables in schema content_feedback from public, anon, authenticated, content_feedback_writer;
create or replace function content_feedback.read_vote(p_article text, p_voter text)
returns smallint language sql stable security definer set search_path = pg_catalog as $$
  select answer from content_feedback.votes where article_id=p_article and voter_hash=p_voter
$$;
create or replace function content_feedback.save_vote(p_article text, p_voter text, p_answer smallint)
returns smallint language plpgsql security definer set search_path = pg_catalog as $$
declare current_answer smallint; bucket bigint; used integer;
begin
  if p_article !~ '^[A-Za-z0-9_-]{1,100}$' or p_voter !~ '^[a-f0-9]{64}$'
    or p_article is null or p_voter is null or (p_answer is not null and p_answer not in (0,1)) then
    raise exception 'invalid_feedback' using errcode='22023';
  end if;
  -- Serialize all writes from this browser, including concurrent requests.
  perform pg_advisory_xact_lock(hashtextextended(p_voter, 0));
  select answer into current_answer from content_feedback.votes where article_id=p_article and voter_hash=p_voter;
  if current_answer is not distinct from p_answer then return p_answer; end if;
  bucket := floor(extract(epoch from clock_timestamp())/60)::bigint;
  insert into content_feedback.write_limits as limits(voter_hash,minute,writes) values(p_voter,bucket,1)
    on conflict(voter_hash) do update set
      minute=excluded.minute,
      writes=case when limits.minute=excluded.minute then limits.writes+1 else 1 end
    where limits.minute<>excluded.minute or limits.writes<30
    returning writes into used;
  if used is null then raise exception 'feedback_rate_limited' using errcode='P0001'; end if;
  if p_answer is null then
    delete from content_feedback.votes where article_id=p_article and voter_hash=p_voter;
  else
    insert into content_feedback.votes(article_id,voter_hash,answer) values(p_article,p_voter,p_answer)
      on conflict(article_id,voter_hash) do update set answer=excluded.answer,updated_at=clock_timestamp();
  end if;
  return p_answer;
end $$;
revoke all on function content_feedback.read_vote(text,text) from public, anon, authenticated;
revoke all on function content_feedback.save_vote(text,text,smallint) from public, anon, authenticated;
grant execute on function content_feedback.read_vote(text,text) to content_feedback_writer;
grant execute on function content_feedback.save_vote(text,text,smallint) to content_feedback_writer;
commit;
