begin;

create table esports_events.revision_history (
  event_id text not null,
  revision integer not null,
  action text not null check (length(action) between 1 and 40),
  note text not null default '',
  primary key (event_id, revision),
  foreign key (event_id, revision) references esports_events.event_revisions (event_id, revision)
);

grant select, insert on esports_events.revision_history to esports_studio_adapter;

commit;
