begin;

create table article_room.mcp_owner_tokens (
  actor uuid primary key references auth.users(id) on delete cascade,
  token_hash text not null unique check (token_hash ~ '^[0-9a-f]{64}$'),
  expires_at timestamptz not null
);

alter table article_room.mcp_owner_tokens enable row level security;
revoke all on article_room.mcp_owner_tokens from public, anon, authenticated;
grant select, insert, update, delete on article_room.mcp_owner_tokens to esports_studio_adapter;
create policy mcp_owner_backend on article_room.mcp_owner_tokens to esports_studio_adapter
  using (true) with check (true);

commit;
