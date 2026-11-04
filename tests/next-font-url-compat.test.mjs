import {test} from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import vm from 'node:vm';
import {patchFontSources} from '../scripts/hosting/apply-next-font-url-compat.mjs';
const require=createRequire(import.meta.url);
const loaderPath=require.resolve('next/dist/compiled/@next/font/dist/google/loader.js');
const extractorPath=require.resolve('next/dist/compiled/@next/font/dist/google/find-font-files-in-css.js');
const originals={extractor:readFileSync(extractorPath,'utf8'),loader:readFileSync(loaderPath,'utf8')};
function evaluate(source,path,overrides={}) {
  const vendorModule={exports:{}};
  const localRequire=createRequire(path);
  vm.runInNewContext(source,{module:vendorModule,exports:vendorModule.exports,require:(id)=>overrides[id]??localRequire(id),console,Buffer,process},{filename:path});
  return vendorModule.exports;
}
test('actual Next Webpack loader handles query URLs and extensionless formats',async()=>{
  const patched=patchFontSources(originals.extractor,originals.loader);
  assert.deepEqual(patchFontSources(patched.extractor,patched.loader),patched);
  const extractor=evaluate(patched.extractor,extractorPath);
  const urls=['https://fonts.gstatic.com/a.WOFF2?x=1','https://fonts.gstatic.com/l/font?kit=abc','https://fonts.gstatic.com/l/font?kit=def','https://fonts.gstatic.com/a.otf#fragment'];
  const css='/* latin */\n'+urls.map((url,i)=>`@font-face {\n src: url(${url}) format('${i===2?'truetype':'woff2'}');\n}`).join('\n');
  const files=extractor.findFontFilesInCss(css,['latin']);
  assert.deepEqual(Array.from(files,f=>f.fontExtension),['woff2','woff2','ttf','otf']);
  assert.ok(files.every(f=>f.preloadFontFile));
  assert.equal(extractor.findFontFilesInCss(css+'\n'+css,['latin']).length,4);
  const fetched=[];const emitted=[];
  const loader=evaluate(patched.loader,loaderPath,{
    './find-font-files-in-css':extractor,
    './fetch-css-from-google-fonts':{fetchCSSFromGoogleFonts:async()=>css},
    './fetch-font-file':{fetchFontFile:async(url)=>{fetched.push(url);return Buffer.from('font');}},
  }).default;
  const result=await loader({functionName:'Roboto',data:[{subsets:['latin'],adjustFontFallback:false}],isDev:false,isServer:true,emitFontFile:(_buffer,ext,preload)=>{emitted.push([ext,preload]);return '/fonts/'+emitted.length+'.'+ext;}});
  assert.deepEqual(fetched,urls);
  assert.deepEqual(emitted,[['woff2',true],['woff2',true],['ttf',true],['otf',true]]);
  assert.ok(result.css.includes('/fonts/3.ttf'));
  assert.ok(!result.css.includes('fonts.gstatic.com'));
});
test('unknown or partially patched vendor source fails closed',()=>{
  assert.throws(()=>patchFontSources('changed',originals.loader),/SOURCE_CHANGED/);
  const patched=patchFontSources(originals.extractor,originals.loader);
  assert.throws(()=>patchFontSources(patched.extractor,originals.loader),/PARTIAL_PATCH/);
});
