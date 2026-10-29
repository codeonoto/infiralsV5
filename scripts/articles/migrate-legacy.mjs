import {readFile,writeFile,mkdir} from 'node:fs/promises';
import path from 'node:path';
import {createHash} from 'node:crypto';
import sharp from 'sharp';
import {editorialLoader} from '../content-c3-review.mjs';
import {pathToFileURL} from 'node:url';

const sha=bytes=>createHash('sha256').update(bytes).digest('hex');
export function legacyWorkspace(local={articles:[],topics:[],authors:[]}){
  const load=editorialLoader(),{articleRoomRecords,articleEditorCatalog}=load('@/lib/admin/article-room'),{publicContent}=load('@/lib/content/registry'),{blogPosts}=load('@/content/blog'),{seedAuthor,authorLabel}=load('@/lib/admin/article-editor-model');
  const rows=articleRoomRecords().filter(row=>row.path&&row.editor),catalog=articleEditorCatalog();
  const published=rows.map(row=>{const content=publicContent.find(row.path),blog=blogPosts.find(post=>`blog:${post.slug}`===row.id);return {article:structuredClone(row.editor),path:row.path,updatedAt:content?.updatedAt??content?.publishedAt??blog?.published,native:{editor:structuredClone(row.editor),...(content?{content}:{}),...(blog?{blog}:{})}};});
  const seeded=Array.from(new Set(rows.map(r=>r.author))).map(seedAuthor);
  const authors=seeded.filter(row=>row.gamertag||!seeded.some(other=>other.gamertag&&other.name===row.name)).map(row=>({...row,aliases:row.gamertag?[row.name]:[]}));
  for(const author of local.authors??[]){const index=authors.findIndex(row=>row.id===author.id||row.sourceName===author.sourceName||authorLabel(row)===author.sourceName);if(index>=0)authors[index]=author;else authors.push(author);}
  return {version:1,revision:1,articles:Array.from(new Map([...rows.map(r=>r.editor),...local.articles??[]].map(a=>[a.id,a])).values()),topics:Array.from(new Map([...catalog.topics,...local.topics??[]].map(t=>[`${t.kind}:${t.id}`,t])).values()),authors,published};
}
export async function prepareLegacyMigration(destination){
  let local;try{local=JSON.parse(await readFile('.local/article-room/workspace.json','utf8'));}catch(error){if(error.code!=='ENOENT')throw error;}
  if(local?.published?.length)throw Error('REVIEW_LOCAL_PUBLICATIONS_BEFORE_MIGRATION');
  const workspace=legacyWorkspace(local),sourceFingerprint=sha(JSON.stringify(workspace)),files=new Map(),memo=new Map();
  const publicRoot=path.resolve('public');
  async function convert(value){
    if(typeof value==='string'&&/^(\/assets\/|\/images\/|data:image\/)/.test(value)){
      if(memo.has(value))return memo.get(value);
      let bytes;if(value.startsWith('data:'))bytes=Buffer.from(value.slice(value.indexOf(',')+1),'base64');else{const source=path.resolve(publicRoot,'.'+value);if(!source.startsWith(publicRoot+path.sep))throw Error('UNSAFE_MEDIA_PATH');bytes=await readFile(source);}
      const info=await sharp(bytes,{limitInputPixels:40000000}).metadata(),format=info.format==='heif'?'avif':info.format;
      if(!['webp','png','jpeg','avif'].includes(format)||bytes.length>15*1024*1024)throw Error('UNSUPPORTED_LEGACY_MEDIA');
      const hash=sha(bytes),name=`${hash}.${format}`,src=`/article-media/${name}`;files.set(name,bytes);memo.set(value,src);return src;
    }
    if(Array.isArray(value))return Promise.all(value.map(convert));
    if(value&&typeof value==='object'){const result={};for(const [key,item]of Object.entries(value))result[key]=await convert(item);return result;}
    return value;
  }
  const mapped=await convert(workspace);
  await mkdir(destination,{recursive:false});await mkdir(path.join(destination,'media'));
  for(const [name,bytes]of files)await writeFile(path.join(destination,'media',name),bytes,{flag:'wx'});
  const serialized=JSON.stringify(mapped);await writeFile(path.join(destination,'workspace.json'),serialized,{flag:'wx',mode:0o600});
  const manifest={version:1,sourceFingerprint,workspaceSha256:sha(serialized),published:workspace.published.map(r=>({id:r.article.id,path:r.path,title:r.article.title,date:r.article.publishedAt,sections:r.article.sections.length,nativeBlocks:r.native.content?.body.length??r.native.blog?.sections.length})),draftCount:workspace.articles.length-workspace.published.length,topics:workspace.topics.length,authors:workspace.authors.length,images:[...files].map(([name,bytes])=>({name,sha256:sha(bytes),bytes:bytes.length})),references:[...memo].filter(([original])=>!original.startsWith('data:')).map(([original,src])=>({original,src}))};
  await writeFile(path.join(destination,'manifest.json'),JSON.stringify(manifest,null,2),{flag:'wx',mode:0o600});return manifest;
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){const destination=process.argv[2];if(!destination)throw Error('PASS_NEW_OUTPUT_DIRECTORY');const report=await prepareLegacyMigration(path.resolve(destination));console.log(JSON.stringify({published:report.published.length,drafts:report.draftCount,images:report.images.length,bytes:report.images.reduce((n,r)=>n+r.bytes,0),sourceFingerprint:report.sourceFingerprint}));}
