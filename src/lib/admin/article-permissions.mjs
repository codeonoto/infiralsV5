import {canEditArticles,managesAllGames} from '../esports/studio-permissions.mjs';

export function articleAuthor(identity,workspace){
  return workspace.authors?.find(author=>author.accountId===identity.actor)??null;
}
export function articleAuthorLabel(author){return author.gamertag?`${author.name} (${author.gamertag})`:author.name;}
export function ownsArticle(identity,workspace,id){return workspace.owners?.[id]===identity.actor;}
export function scopeArticleWorkspace(identity,workspace){
  if(!canEditArticles(identity.role))throw Error('FORBIDDEN');
  if(managesAllGames(identity.role))return workspace;
  const own=id=>ownsArticle(identity,workspace,id);
  return {...workspace,articles:workspace.articles.filter(article=>own(article.id)),published:workspace.published?.filter(row=>own(row.article.id)),authors:workspace.authors?.filter(author=>author.accountId===identity.actor),owners:Object.fromEntries(Object.entries(workspace.owners??{}).filter(([,actor])=>actor===identity.actor))};
}
export function authorizeArticleCommand(identity,workspace,command){
  if(!canEditArticles(identity.role))throw Error('FORBIDDEN');
  if(managesAllGames(identity.role))return;
  // Contributors cannot publish, delete/discard, import a workspace, or manage authors/topics.
  if(command.action!=='article')throw Error('FORBIDDEN');
  const author=articleAuthor(identity,workspace);
  if(!author||command.article.author!==articleAuthorLabel(author))throw Error('AUTHOR_FORBIDDEN');
  const existing=workspace.articles.some(article=>article.id===command.article.id);
  if(existing&&!ownsArticle(identity,workspace,command.article.id))throw Error('FORBIDDEN');
  if(!existing&&!/^local:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(command.article.id))throw Error('FORBIDDEN');
}
