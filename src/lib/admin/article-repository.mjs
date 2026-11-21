import pg from 'pg';
import {createHash} from 'node:crypto';
import {applyWorkspaceCommand} from './article-workspace.ts';
import {canEditArticles} from '../esports/studio-permissions.mjs';
import {articleDraftConnectionWorkspace,authorizeArticleCommand,authorizeDraftConnection,scopeArticleWorkspace} from './article-permissions.mjs';

function storedAuthor(author){const fields={...author};delete fields.accountId;delete fields.username;delete fields.accountRole;return fields;}
const pools=globalThis[Symbol.for('infirals.article-room.pools.v1')]??=new Map();
export class ArticleRepository{
  constructor(connectionString,ca){
    const url=new URL(connectionString),local=['127.0.0.1','localhost','[::1]'].includes(url.hostname);
    for(const key of [...url.searchParams.keys()])if(key.toLowerCase().startsWith('ssl'))url.searchParams.delete(key);
    const key=createHash('sha256').update(connectionString+'\0'+(ca??'')).digest('hex');
    if(!pools.has(key)){const pool=new pg.Pool({connectionString:url.toString(),ssl:local?false:{rejectUnauthorized:true,...(ca?{ca}:{})},max:3,connectionTimeoutMillis:10000,idleTimeoutMillis:30000,statement_timeout:15000});pool.on('error',()=>{});pools.set(key,pool);}
    this.pool=pools.get(key);this.key=key;
  }
  async transaction(fn,readOnly=false){const db=await this.pool.connect();let broken=false;try{await db.query(readOnly?'begin isolation level repeatable read read only':'begin');await db.query('set local role esports_studio_adapter');const value=await fn(db);await db.query('commit');return value;}catch(error){try{await db.query('rollback');}catch{broken=true;}throw error;}finally{db.release(broken);}}
  async snapshot(db,lock=false){
    const settings=(await db.query('select revision,topics,authors from article_room.settings where id=1'+(lock?' for update':''))).rows[0];
    if(!settings)throw Error('ARTICLE_DATABASE_NOT_INITIALIZED');
    const rows=(await db.query('select id,draft,published,created_by from article_room.articles order by id')).rows;
    const bindings=(await db.query('select b.author_id,b.user_id,b.username,m.role from article_room.author_accounts b left join esports_studio.members m on m.user_id=b.user_id')).rows;
    const authors=settings.authors.map(author=>{const binding=bindings.find(row=>row.author_id===author.id);const fields=storedAuthor(author);return binding?{...fields,accountId:binding.user_id,username:binding.username,accountRole:binding.role??'member'}:fields;});
    return {version:1,...settings,authors,owners:Object.fromEntries(rows.filter(row=>row.created_by).map(row=>[row.id,row.created_by])),articles:rows.map(r=>r.draft),published:rows.flatMap(r=>r.published?[r.published]:[])};
  }
  async read(){return this.transaction(db=>this.snapshot(db),true);}
  async readFor(actor){return this.transaction(async db=>{
    const member=(await db.query('select role from esports_studio.members where user_id=$1',[actor])).rows[0];
    return scopeArticleWorkspace({actor,role:member?.role},await this.snapshot(db));
  },true);}
  async ownerMcpActor(hash){
    return this.transaction(async db=>(await db.query(`select t.actor from article_room.mcp_owner_tokens t
      join esports_studio.members m on m.user_id=t.actor and m.role='owner'
      where t.token_hash=$1 and t.expires_at>now()`,[hash])).rows[0]?.actor??null,true);
  }
  async ownerMcpTokenStatus(actor){
    return this.transaction(async db=>(await db.query(`select t.expires_at from article_room.mcp_owner_tokens t
      join esports_studio.members m on m.user_id=t.actor and m.role='owner'
      where t.actor=$1 and t.expires_at>now()`,[actor])).rows[0]?.expires_at??null,true);
  }
  /** @param {string} actor @param {string|null} hash */
  async setOwnerMcpToken(actor,hash=null){return this.transaction(async db=>{
    const member=(await db.query('select role from esports_studio.members where user_id=$1 for share',[actor])).rows[0];
    if(member?.role!=='owner')throw Error('FORBIDDEN');
    if(!hash){
      await db.query('delete from article_room.mcp_owner_tokens where actor=$1',[actor]);
      return null;
    }
    return (await db.query(`insert into article_room.mcp_owner_tokens(actor,token_hash,expires_at)
      values($1,$2,clock_timestamp()+interval '30 days')
      on conflict(actor) do update set token_hash=excluded.token_hash,expires_at=excluded.expires_at
      returning expires_at`,[actor,hash])).rows[0].expires_at;
  });}
  async requireOwnerMcpToken(db,actor,hash,lock=false){
    const {rowCount}=await db.query(`select 1 from article_room.mcp_owner_tokens
      where actor=$1 and token_hash=$2 and expires_at>now()${lock?' for share':''}`,[actor,hash]);
    if(!rowCount)throw Error('FORBIDDEN');
  }
  /** @param {string} actor @param {string|null} ownerTokenHash */
  async readForDraftConnection(actor,ownerTokenHash=null){return this.transaction(async db=>{
    const {rows:[member]}=await db.query('select role from esports_studio.members where user_id=$1',[actor]);
    if(member?.role!==(ownerTokenHash?'owner':'article_editor'))throw Error('FORBIDDEN');
    if(ownerTokenHash)await this.requireOwnerMcpToken(db,actor,ownerTokenHash);
    return articleDraftConnectionWorkspace({actor,role:member.role},await this.snapshot(db));
  },true);}
  /** @param {string} actor @param {any} command @param {{draftConnection?:boolean, ownerTokenHash?:string|null}} options */
  async write(actor,command,options={}){return this.transaction(async db=>{
    if(command.accountLink)await db.query("select pg_advisory_xact_lock(hashtext('esports-studio-members'))");
    const member=(await db.query('select role from esports_studio.members where user_id=$1 for share',[actor])).rows[0];
    if(!canEditArticles(member?.role))throw Error('FORBIDDEN');
    if(options.draftConnection&&options.ownerTokenHash)await this.requireOwnerMcpToken(db,actor,options.ownerTokenHash,true);
    if(command.accountLink){
      if(member.role!=='owner'||command.action!=='author')throw Error('FORBIDDEN');
      // Lock the target before settings, matching contributor saves and revocation.
      await db.query('select user_id from esports_studio.members where user_id=$1 for update',[command.accountLink.userId]);
    }
    await db.query("select set_config('article_room.actor',$1,true)",[actor]);
    const current=await this.snapshot(db,true),identity={actor,role:member.role};
    if(options.draftConnection)authorizeDraftConnection(identity,current,command,Boolean(options.ownerTokenHash));
    authorizeArticleCommand(identity,current,command);
    const next=applyWorkspaceCommand(current,command);
    const ids=command.action==='import'?next.articles.map(a=>a.id):['article','publish'].includes(command.action)?[command.article.id]:[];
    for(const id of ids){const draft=next.articles.find(a=>a.id===id),published=next.published?.find(r=>r.article.id===id)??null;
      if(current.articles.some(article=>article.id===id))await db.query('update article_room.articles set draft=$2,published=$3 where id=$1',[id,JSON.stringify(draft),published?JSON.stringify(published):null]);
      else await db.query('insert into article_room.articles(id,draft,published,created_by) values($1,$2,$3,$4)',[id,JSON.stringify(draft),published?JSON.stringify(published):null,actor]);}
    if(command.action==='discard'||command.action==='delete')await db.query('delete from article_room.articles where id=$1',[command.id]);
    await db.query('update article_room.settings set revision=$1,topics=$2,authors=$3 where id=1',[next.revision,JSON.stringify(next.topics),JSON.stringify((next.authors??[]).map(storedAuthor))]);
    if(command.accountLink){
      if(command.action!=='author'||member.role!=='owner')throw Error('FORBIDDEN');
      await db.query('select article_room.link_author_account($1,$2,$3,$4)',[actor,command.accountLink.userId,command.author.id,command.accountLink.access]);
    }
    await db.query('insert into article_room.audit(revision,actor,action,article_id) values($1,$2,$3,$4)',[next.revision,actor,command.action,command.article?.id??command.id??null]);
    const saved=await this.snapshot(db);
    return options.draftConnection?articleDraftConnectionWorkspace(identity,saved):scopeArticleWorkspace(identity,saved);
  });}
  async close(){pools.delete(this.key);await this.pool.end();}
}
export function articleRepository(){const url=process.env.ARTICLE_DATABASE_URL;if(!url)throw Error('ARTICLE_DATABASE_NOT_CONFIGURED');return new ArticleRepository(url,process.env.ARTICLE_DATABASE_CA_PEM);}
