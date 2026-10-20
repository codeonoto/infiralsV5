// Keep this list and order fixed: both are part of the stable account assignment.
export const profileAvatarBlocks = Object.freeze(['grass_block','bricks','tnt','sponge','crafting_table','dirt','bookshelf','stone','cobblestone','oak_log','sand','diamond_block','emerald_block','pumpkin']);

export function blockAvatarURL(id) {
  return profileAvatarBlocks.includes(id) ? '/assets/accounts/block-avatars/'+id+'.png' : '';
}

export function selectedBlockAvatar(preference) {
  const match = /^(?:block|custom):([a-z_]+)$/.exec(preference ?? '');
  return match && profileAvatarBlocks.includes(match[1]) ? match[1] : null;
}

export function defaultProfileAvatar(seed, preference) {
  const selected=selectedBlockAvatar(preference);
  if(selected)return blockAvatarURL(selected);
  let hash=2166136261;
  for(const character of String(seed || 'member').toLowerCase()) hash=Math.imul(hash^character.charCodeAt(0),16777619)>>>0;
  return '/assets/accounts/block-avatars/'+profileAvatarBlocks[hash%profileAvatarBlocks.length]+'.png';
}
