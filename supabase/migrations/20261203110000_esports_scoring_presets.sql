begin;

create table esports_events.scoring_presets (
  game text not null check (game in ('bgmi', 'pubgm', 'ffmax', 'pubg')),
  name text not null check (length(name) between 1 and 80 and name = btrim(name)),
  name_key text generated always as (lower(name)) stored,
  revision integer not null default 1 check (revision > 0),
  scoring jsonb not null check (jsonb_typeof(scoring) = 'object'),
  updated_at timestamptz not null default now(),
  updated_by text not null check (length(btrim(updated_by)) > 0),
  primary key (game, name_key)
);

grant select, insert on esports_events.scoring_presets to esports_studio_adapter;
grant update (revision, scoring, updated_at, updated_by) on esports_events.scoring_presets to esports_studio_adapter;

commit;
