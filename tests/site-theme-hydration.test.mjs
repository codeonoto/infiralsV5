import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import * as theme from '../src/lib/site-theme.ts';
const source=readFileSync(new URL('../src/components/site-theme.tsx',import.meta.url),'utf8');
const compiled=ts.transpileModule(source,{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
function mount(path,bootstrapTheme,saved){
 const writes=[],state=[],exports={};let cursor=0,effects=[];
 const dataset=new Proxy({siteTheme:bootstrapTheme},{set(target,key,value){if(key==='siteTheme')writes.push(value);target[key]=value;return true;}});
 const react={createContext:()=>({Provider(){}}),useState(initial){const i=cursor++;if(!(i in state))state[i]=initial;return [state[i],value=>{state[i]=value;}];},useLayoutEffect(effect){effects.push(effect);},useEffect(){},useRef:()=>({current:null})};
 vm.runInNewContext(compiled,{exports,require:name=>name==='react'?react:name==='react/jsx-runtime'?{jsx:()=>null}:name==='next/navigation'?{usePathname:()=>path}:name==='@/lib/site-theme'?theme:{},localStorage:{getItem:()=>saved},document:{documentElement:{dataset}},window:{addEventListener(){},removeEventListener(){},dispatchEvent(){}},Event:class {}});
 const render=()=>{cursor=0;effects=[];exports.SiteThemeProvider({children:null});effects.forEach(effect=>effect());};
 render();const beforeReady=[...writes];render();return {beforeReady,writes,dataset};
}
test('hydration never overwrites the saved dark bootstrap with light',()=>{
 const result=mount('/blog','dark','dark');
 assert.deepEqual(result.beforeReady,[]);
 assert.deepEqual(result.writes,['dark']);
});
test('independent profile routes keep their light bootstrap despite a saved dark preference',()=>{
 const result=mount('/account/profile/edit','light','dark');
 assert.deepEqual(result.beforeReady,[]);
 assert.equal(result.dataset.siteTheme,'light');
});
