begin;

create schema esports_events;
revoke all on schema esports_events from public;
grant usage on schema esports_events to esports_studio_adapter;

create table esports_events.events (
  id text primary key check (id ~ '^[a-z0-9-]{3,96}$'),
  game text not null check (game ~ '^[a-z0-9-]{2,32}$'),
  draft_revision integer,
  published_revision integer,
  published_at timestamptz,
  published_by text,
  deleted_at timestamptz,
  unique (id, game),
  check ((published_revision is null) = (published_at is null)),
  check (published_revision is null or (draft_revision is not null and published_revision <= draft_revision))
);

-- One path namespace makes canonical URLs and aliases mutually exclusive.
create table esports_events.event_paths (
  path text primary key check (path ~ '^/esports(/[a-z0-9-]+){2,3}$'),
  event_id text not null references esports_events.events (id),
  canonical boolean not null,
  check (not canonical or path ~ '^/esports/[a-z0-9-]+/(events|ongoing)/[a-z0-9-]+$')
);
create unique index event_paths_one_canonical on esports_events.event_paths (event_id) where canonical;

create table esports_events.event_revisions (
  event_id text not null,
  game text not null,
  revision integer not null check (revision > 0),
  document jsonb not null,
  origin text not null check (origin in ('legacy', 'editor')),
  created_at timestamptz not null default now(),
  created_by text,
  primary key (event_id, revision),
  foreign key (event_id, game) references esports_events.events (id, game),
  check ((jsonb_typeof(document) = 'object' and document->>'id' = event_id and document->>'game' = game
    and document->'version' = '1'::jsonb and jsonb_typeof(document->'name') = 'string') is true),
  check (origin = 'legacy' or (created_by is not null and length(btrim(created_by)) > 0))
);

alter table esports_events.events
  add foreign key (id, draft_revision) references esports_events.event_revisions (event_id, revision),
  add foreign key (id, published_revision) references esports_events.event_revisions (event_id, revision);

create table esports_events.news_categories (
  id text primary key,
  document jsonb not null check ((jsonb_typeof(document) = 'object' and document->>'id' = id) is true)
);

-- This stores published event updates. Article Room keeps its own editorial records.
create table esports_events.event_updates (
  id text primary key,
  event_id text not null,
  game text not null,
  category_id text references esports_events.news_categories (id),
  published_at timestamptz not null,
  display_order integer not null check (display_order > 0),
  post jsonb not null,
  unique (event_id, display_order),
  foreign key (event_id, game) references esports_events.events (id, game),
  check ((jsonb_typeof(post) = 'object' and post->>'id' = id
    and post#>>'{published,eventId}' = event_id and post#>>'{published,game}' = game) is true)
);

create view esports_events.publications as
select event.id, event.game, path.path as canonical_path, event.published_revision as revision,
       event.published_at, revision.document
from esports_events.events event
join esports_events.event_paths path on path.event_id = event.id and path.canonical
join esports_events.event_revisions revision on revision.event_id = event.id and revision.revision = event.published_revision
where event.deleted_at is null;

grant select, insert on esports_events.events, esports_events.event_paths, esports_events.event_revisions,
  esports_events.news_categories, esports_events.event_updates to esports_studio_adapter;
grant update (draft_revision, published_revision, published_at, published_by, deleted_at)
  on esports_events.events to esports_studio_adapter;
grant select on esports_events.publications to esports_studio_adapter;

commit;
