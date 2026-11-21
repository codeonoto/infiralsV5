import test from 'node:test';
import assert from 'node:assert/strict';
import {Client} from '@modelcontextprotocol/sdk/client/index.js';
import {StreamableHTTPClientTransport} from '@modelcontextprotocol/sdk/client/streamableHttp.js';
import {WebStandardStreamableHTTPServerTransport} from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js';
import {editorialLoader} from '../scripts/content-c3-review.mjs';

const load=editorialLoader();
const {articleMcpServer}=load('@/lib/admin/article-mcp');
const {authorizeArticleCommand}=load('@/lib/admin/article-permissions.mjs');
const {validWorkspaceCommand}=load('@/lib/admin/article-workspace');
const {sectionBlocks}=load('@/lib/admin/article-editor-model');

test('MCP creates and edits only the linked contributor’s unpublished drafts over Streamable HTTP',async()=>{
  const actor='test-contributor';
  const other='local:00000000-0000-4000-8000-000000000001';
  const published='local:00000000-0000-4000-8000-000000000002';
  let workspace={
    version:1,revision:4,topics:[],
    authors:[{accountId:actor,name:'Test writer',gamertag:'Editor'}],
    articles:[{id:other,title:'Another contributor draft'},{id:published,title:'Published article'}],
    published:[{article:{id:published}}],owners:{[other]:'someone-else',[published]:actor},
  };
  const store={
    read:async()=>structuredClone(workspace),
    save:async command=>{
      assert.ok(validWorkspaceCommand(command));
      authorizeArticleCommand({actor,role:'article_editor'},workspace,command);
      assert.equal(command.revision,workspace.revision);
      workspace={...workspace,revision:workspace.revision+1,
        articles:[...workspace.articles.filter(row=>row.id!==command.article.id),command.article],
        owners:{...workspace.owners,[command.article.id]:actor}};
      return structuredClone(workspace);
    },
  };
  const client=new Client({name:'article-qa',version:'1.0.0'});
  const transport=new StreamableHTTPClientTransport(new URL('http://localhost/api/mcp/articles'),{
    fetch:async (url,init)=>{
      const request=new Request(url,init);
      if(request.method!=='POST')return new Response(null,{status:405});
      const server=articleMcpServer(actor,store,[{id:'games',label:'Games',kind:'news',accent:'#9d4935'}]);
      const handler=new WebStandardStreamableHTTPServerTransport({enableJsonResponse:true,sessionIdGenerator:undefined});
      await server.connect(handler);
      try{return await handler.handleRequest(request);}
      finally{await server.close();}
    },
  });
  await client.connect(transport);
  try{
    assert.deepEqual((await client.listTools()).tools.map(tool=>tool.name).sort(),[
      'create_article_draft','list_article_drafts','read_article_draft','update_article_draft',
    ]);
    const call=(name,args={})=>client.callTool({name,arguments:args});
    const list=await call('list_article_drafts');
    assert.equal(list.structuredContent.revision,4);
    assert.deepEqual(list.structuredContent.drafts,[]);
    assert.equal((await call('read_article_draft',{id:other})).isError,true);
    assert.equal((await call('read_article_draft',{id:published})).isError,true);
    const fields={kind:'news',revision:4,title:'Editorial fixture',summary:'Test summary',topic:'games',
      sections:[{title:'First',body:'Test body'}],sources:[{title:'Example',url:'https://example.com/',publisher:'Example'}]};
    const created=await call('create_article_draft',fields);
    assert.equal(created.structuredContent.status,'draft');
    const {id,revision}=created.structuredContent;
    assert.equal((await call('create_article_draft',fields)).isError,true);
    const read=(await call('read_article_draft',{id})).structuredContent.draft;
    assert.equal(read.author,'Test writer (Editor)');
    assert.equal(sectionBlocks(read.sections[0])[0].text,'Test body');
    assert.equal((await call('update_article_draft',{id:published,revision,title:'Rejected'})).isError,true);
    const updated=await call('update_article_draft',{id,revision,title:'Revised title'});
    assert.equal(updated.structuredContent.title,'Revised title');
    assert.equal((await call('list_article_drafts')).structuredContent.drafts.length,1);
  }finally{await client.close();}
});
