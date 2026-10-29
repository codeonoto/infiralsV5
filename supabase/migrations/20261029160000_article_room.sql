begin;
create schema article_room;
revoke all on schema article_room from public,anon,authenticated;
grant usage on schema article_room to esports_studio_adapter;
create table article_room.settings(id integer primary key check(id=1),revision integer not null check(revision>=0),topics jsonb not null,authors jsonb not null,migration_fingerprint text);
insert into article_room.settings values(1,0,'[]','[]',null);
create table article_room.articles(id text primary key,draft jsonb not null,published jsonb,check(draft->>'id'=id),check(published is null or published->'article'->>'id'=id));
create unique index article_room_public_path on article_room.articles((published->>'path')) where published is not null;
create table article_room.audit(revision integer primary key,actor uuid,action text not null,article_id text,at timestamptz not null default now());
create function article_room.can_write() returns boolean language sql stable security definer set search_path='' as $$
  select exists(select 1 from esports_studio.members where user_id=nullif(current_setting('article_room.actor',true),'')::uuid and role in ('owner','coowner','admin','article_editor'));
$$;
revoke all on function article_room.can_write() from public,anon,authenticated;
grant execute on function article_room.can_write() to esports_studio_adapter;
do $$ declare t text; begin
  foreach t in array array['settings','articles','audit'] loop
    execute format('alter table article_room.%I enable row level security',t);
    execute format('revoke all on article_room.%I from public,anon,authenticated',t);
    execute format('grant select,insert,update,delete on article_room.%I to esports_studio_adapter',t);
    execute format('create policy read_backend on article_room.%I for select to esports_studio_adapter using(true)',t);
    execute format('create policy insert_editor on article_room.%I for insert to esports_studio_adapter with check(article_room.can_write())',t);
    execute format('create policy update_editor on article_room.%I for update to esports_studio_adapter using(article_room.can_write()) with check(article_room.can_write())',t);
    execute format('create policy delete_editor on article_room.%I for delete to esports_studio_adapter using(article_room.can_write())',t);
  end loop;
end $$;
-- Private bucket: only the trusted server uploads/downloads; public delivery is
-- gated by published references in /article-media/[asset].
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types) values('article-media','article-media',false,15728640,array['image/webp','image/png','image/jpeg','image/avif']);
commit;
