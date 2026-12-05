export const studioRoles = ['owner', 'coowner', 'admin', 'game_editor', 'article_editor'];
export const studioGameIds = ['bgmi', 'pubgm', 'ffmax', 'codm', 'valorant', 'cs2', 'pubg'];

export function managesAllGames(role) {
  return ['owner', 'coowner', 'admin'].includes(role);
}

export function canOpenEsports(role) {
  return managesAllGames(role) || role === 'game_editor' || role === 'editor';
}

export function canPublishEsports(role) {
  return managesAllGames(role) || role === 'game_editor';
}

export function canEditArticles(role) {
  return managesAllGames(role) || role === 'article_editor';
}

export function canOpenDashboard(role) { return managesAllGames(role); }

export function workspaceLinks(role) {
  return [
    ...(canOpenDashboard(role)?[{href:'/admin',label:'Dashboard',icon:'dashboard'}]:[]),
    ...(canEditArticles(role)?[{href:'/admin/articles',label:'Article Room',icon:'article'}]:[]),
    ...(canOpenEsports(role)?[{href:'/admin/esports',label:'Esport Room',icon:'esports'}]:[]),
  ];
}

export function canManageGame(member, game) {
  return managesAllGames(member?.role) || member?.role === 'game_editor' && member.game_ids?.includes(game) === true;
}

export function canManageEvent(member, id, game) {
  return canManageGame(member, game) || member?.role === 'editor' && member.event_ids?.includes(id) === true;
}

// Deleting top-level content and assigning access remain owner-only.
export function canDeleteContent(role) { return role === 'owner'; }
export function canManageAccess(role) { return role === 'owner'; }

export function removedContent(before, after, collection) {
  return before[collection].some(item => {
    const next = after[collection].find(candidate => candidate.id === item.id);
    return !next || !item.deleted && Boolean(next.deleted);
  });
}

export function canManageCollection(member) {
  return managesAllGames(member?.role) || member?.role === 'game_editor';
}

export function scopedDocument(member, document, collection) {
  if (managesAllGames(member.role)) return document;
  return {...document, [collection]: document[collection].filter(item =>
    canManageGame(member, item.draft.game) && (!item.published || canManageGame(member, item.published.game)))};
}

export function mergeScopedDocument(member, before, after, collection) {
  if (managesAllGames(member.role)) return after;
  if (member.role !== 'game_editor') return null;
  if (collection === 'posts' && JSON.stringify(before.categories) !== JSON.stringify(after.categories)) return null;
  const visible = scopedDocument(member, before, collection)[collection];
  const hidden = before[collection].filter(item => !visible.some(record => record.id === item.id));
  if (after[collection].some(item => hidden.some(record => record.id === item.id) ||
    !canManageGame(member, item.draft.game) || item.published && !canManageGame(member, item.published.game))) return null;
  return {...before, [collection]: [...hidden, ...after[collection]]};
}
