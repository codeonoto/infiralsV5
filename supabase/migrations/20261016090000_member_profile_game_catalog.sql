begin;
set local lock_timeout='5s';
alter table member_profile.catalog drop constraint if exists catalog_provider_check;
alter table member_profile.catalog add constraint catalog_provider_check check(provider in ('steam','riot','epic','xbox','playstation','manual'));
-- Store only server-normalized public game metadata, never account/provider secrets.
alter table member_profile.catalog add column if not exists metadata jsonb;
insert into member_profile.catalog(game_id,provider,title,category,ranks,metadata)
values('minecraft','manual','Minecraft','Sandbox','{}',
  '{"id":"minecraft","name":"Minecraft","category":"Sandbox","genre":"Sandbox · Survival","description":"","art":"/assets/landing/services/minecraft.webp","icon":"/assets/esports/games/minecraft.svg","ranked":false,"rankSystem":"","provider":"manual","storeUrl":"https://www.minecraft.net/","isFree":false}'::jsonb)
on conflict(game_id) do nothing;
commit;
