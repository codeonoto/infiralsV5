begin;
set local lock_timeout='5s';
-- Search registers server-normalized genres before a game can be saved.
-- Keep existing Others rows valid while accepting every canonical UI category.
alter table member_profile.catalog drop constraint if exists catalog_category_check;
alter table member_profile.catalog add constraint catalog_category_check check(category in (
  'FPS','AAA','Souls','Arcade','Puzzle','Sandbox','Strategy','Racing','Sports',
  'RPG','Adventure','Indie','Survival','Simulation','Others','Action','Shooter',
  'Horror','MOBA','Battle Royale','Platformer','Fighting','Roguelike','Roguelite',
  'Rhythm','Visual Novel','Card Game','Board Game','Tower Defense','MMORPG','MMO',
  'Casual','Open World','Stealth','Family','Educational','Uncategorized'
));
commit;
