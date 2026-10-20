import test from 'node:test';import assert from 'node:assert/strict';import fs from 'node:fs';import ts from 'typescript';
const compile=p=>ts.transpileModule(fs.readFileSync(p,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX}}).outputText;
test('a saved photo retries once and never changes into a Minecraft block on delivery failure',()=>{
 let state=[],cursor=0;const exports={};const jsx=(type,props)=>({type,props});
 const require=id=>id==='react'?{useState:initial=>{const i=cursor++;if(!(i in state))state[i]=initial;return [state[i],v=>{state[i]=v;}];}}:id==='react/jsx-runtime'?{jsx,jsxs:jsx}:id==='next/image'?{default:'image'}:id.includes('profile-avatar')?{defaultProfileAvatar:()=>'/assets/accounts/block-avatars/grass_block.png'}:{};
 new Function('require','exports',compile('src/components/accounts/member-avatar.tsx'))(require,exports);
 const render=avatar=>{cursor=0;return exports.MemberAvatar({username:'Member',avatar});};
 const photo='/api/profile-media/10000000-0000-4000-8000-000000000001';render(photo).props.onError();const retry=render(photo);assert.equal(retry.props.src,photo);retry.props.onError();const placeholder=render(photo);assert.equal(placeholder.type,'span');assert.equal(placeholder.props.children,'ME');assert.equal(placeholder.props.src,undefined);
 assert.equal(render(photo+'2').props.src,photo+'2');
});
test('visitor owner status comes from the verified server response header',async()=>{
 for(const own of [true,false]){const exports={};new Function('require','exports',compile('src/lib/member-profile/public-page.ts'))(id=>id==='server-only'?{}:id==='react'?{cache:fn=>fn}:id==='next/headers'?{headers:async()=>new Headers()}:id==='./server'?{profileRequest:async()=>Response.json({username:'member'},{headers:{'X-Profile-Self':String(own)}})}:{},exports);const result=await exports.publicPage('member');assert.equal(result.isOwnProfile,own);assert.deepEqual(result.value,{username:'member'});}
});
