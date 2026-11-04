import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

const source=readFileSync(new URL('../src/components/ui/site-toaster.tsx',import.meta.url),'utf8');
const compiled=ts.transpileModule(source+'\nexport {pageTheme};',{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX}}).outputText;
function palette(mode,background='rgb(255, 255, 255)',profileMode){
 const main={parentElement:null};
 const profile=profileMode?{dataset:{profileTheme:profileMode},parentElement:null}:null;
 const exports={};
 vm.runInNewContext(compiled,{exports,require:()=>({toast:{dismiss(){}},default:{}}),HTMLElement:class {},document:{documentElement:{dataset:{siteTheme:mode}},activeElement:null,querySelector:selector=>selector==='main'?main:profile},getComputedStyle:()=>({backgroundColor:background,getPropertyValue:()=>''})});
 return exports.pageTheme();
}
test('dark website toasts use charcoal even over a bright or transparent page surface',()=>{
 const p=palette('dark');
 assert.equal(p['--toast-page-start'],'#1c1c1c');
 assert.equal(p['--toast-surface-base'],'#101412');
 assert.equal(p['--toast-text'],'#f5f5ed');
 for(const kind of ['success','error','info','warning'])assert.match(p[`--toast-${kind}`],/^#[a-f0-9]{6}$/);
 assert.equal(new Set(['success','error','info','warning'].map(kind=>p[`--toast-${kind}`])).size,4);
});
test('light toast and independent profile preferences retain their own appearance',()=>{
 assert.equal(palette('light')['--toast-surface-base'],'white');
 assert.equal(palette('light','rgb(20, 20, 20)','dark')['--toast-surface-base'],'#101412');
 assert.equal(palette('dark','rgb(255, 255, 255)','light')['--toast-surface-base'],'white');
});
