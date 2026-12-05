begin;

create table esports_events.game_display (
  game text primary key check (game in ('bgmi', 'pubgm', 'ffmax', 'pubg', 'valorant', 'cs2', 'codm')),
  revision integer not null default 1 check (revision > 0),
  display_name text check (length(display_name) between 1 and 80),
  win_label text check (length(win_label) between 1 and 20),
  hidden_sections text[] not null default '{}',
  updated_by text not null check (length(btrim(updated_by)) > 0),
  updated_at timestamptz not null default now()
);

grant select, insert on esports_events.game_display to esports_studio_adapter;
grant update (revision, display_name, win_label, hidden_sections, updated_at, updated_by) on esports_events.game_display to esports_studio_adapter;

commit;
