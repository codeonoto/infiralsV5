import {canEditArticles,managesAllGames} from '../esports/studio-permissions.mjs';

export function articleAuthor(identity,workspace){
  return workspace.authors?.find(author=>author.accountId===identity.actor)??null;
}
export function articleAuthorLabel(author){return author.gamertag?`${author.name} (${author.gamertag})`:author.name;}
export function ownsArticle(identity,workspace,id){return workspace.owners?.[id]===identity.actor;}
const localDraftId=/^local:[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export function articleDraftConnectionWorkspace(identity,workspace){
  const scoped=scopeArticleWorkspace(identity,workspace);
  const published=new Set(scoped.published?.map(row=>row.article.id));
  const articles=scoped.articles.filter(row=>localDraftId.test(row.id)&&ownsArticle(identity,scoped,row.id)&&!published.has(row.id));
  return {...scoped,articles,published:scoped.published?.filter(row=>ownsArticle(identity,scoped,row.article.id))??[],
    owners:Object.fromEntries(articles.map(row=>[row.id,identity.actor]))};
}
export function authorizeDraftConnection(identity,workspace,command,ownerToken){
  if(identity.role!==(ownerToken?"owner":"article_editor")||command.action!=="article")throw Error("FORBIDDEN");
  const {id,author}=command.article;
  if(!localDraftId.test(id)||workspace.published?.some(row=>row.article.id===id))throw Error("FORBIDDEN");
  const current=workspace.articles.find(row=>row.id===id);
  if(current&&!ownsArticle(identity,workspace,id))throw Error("FORBIDDEN");
  if(ownerToken&&(current?current.author!==author:!workspace.authors?.some(row=>articleAuthorLabel(row)===author)))
    throw Error("AUTHOR_FORBIDDEN");
}
export function scopeArticleWorkspace(identity,workspace){
  if(!canEditArticles(identity.role))throw Error('FORBIDDEN');
  if(managesAllGames(identity.role))return workspace;
  const own=id=>ownsArticle(identity,workspace,id);
  return {...workspace,articles:workspace.articles.filter(article=>own(article.id)),published:workspace.published?.filter(row=>own(row.article.id)),authors:workspace.authors?.filter(author=>author.accountId===identity.actor),owners:Object.fromEntries(Object.entries(workspace.owners??{}).filter(([,actor])=>actor===identity.actor))};
}
export function authorizeArticleCommand(identity,workspace,command){
  if(!canEditArticles(identity.role))throw Error('FORBIDDEN');
  if(command.accountLink!==undefined&&identity.role!=='owner')throw Error('FORBIDDEN');
  if(managesAllGames(identity.role))return;
  if(command.action==='author'){
    const own=articleAuthor(identity,workspace),next=command.author;
    if(!own||!next||next.id!==own.id)throw Error('FORBIDDEN');
    const editable=new Set(['name','gamertag','photo']);
    for(const key of new Set([...Object.keys(own),...Object.keys(next)])){
      if(!editable.has(key)&&JSON.stringify(own[key])!==JSON.stringify(next[key]))throw Error('FORBIDDEN');
    }
    return;
  }
  // Publishing, deletion, imports, topics and account bindings remain privileged.
  if(command.action!=='article')throw Error('FORBIDDEN');
  const author=articleAuthor(identity,workspace);
  if(!author||command.article.author!==articleAuthorLabel(author))throw Error('AUTHOR_FORBIDDEN');
  const existing=workspace.articles.some(article=>article.id===command.article.id);
  if(existing&&!ownsArticle(identity,workspace,command.article.id))throw Error('FORBIDDEN');
  if(!existing&&!localDraftId.test(command.article.id))throw Error('FORBIDDEN');
}
