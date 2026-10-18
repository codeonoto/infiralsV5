begin;
-- Replace the old Minecraft wordmark with the installed-game style square icon.
-- Source: https://cdn2.steamgriddb.com/icon/5698620bc382e43590e89eefc3097d3e.png (512 x 512).
update member_profile.catalog
set metadata=jsonb_set(metadata,'{icon}','"/assets/profile-design/games/minecraft-square-icon.png"'::jsonb)
where (game_id='minecraft' or lower(title)='minecraft') and metadata is not null;
commit;
