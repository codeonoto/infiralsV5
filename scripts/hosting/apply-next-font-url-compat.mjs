// Webpack-only backport of https://github.com/vercel/next.js/pull/100158.
// Remove when upgrading Next to a release containing the upstream fix.
import {readFileSync,writeFileSync} from 'node:fs';
import {createRequire} from 'node:module';
import {dirname,join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';

const marker='/* infirals-next-font-url-compat */';
function replaceOnce(source,anchor,replacement) {
  if(source.split(anchor).length!==2)throw Error('NEXT_FONT_SOURCE_CHANGED');
  return source.replace(anchor,replacement);
}
export function patchFontSources(extractor,loader) {
  if(extractor.includes(marker)&&loader.includes(marker))return {extractor,loader};
  if(extractor.includes(marker)||loader.includes(marker))throw Error('NEXT_FONT_PARTIAL_PATCH');
  extractor=replaceOnce(extractor,'                    googleFontFileUrl,',`                    googleFontFileUrl,
                    ${marker}
                    fontExtension: (() => {
                        const suffix = /\\.(woff2?|eot|ttf|otf)$/i.exec(googleFontFileUrl.split(/[?#]/)[0]);
                        const format = /format\\(['"]([^'"]+)['"]\\)/i.exec(line);
                        return suffix ? suffix[1].toLowerCase() : ({woff:'woff',woff2:'woff2',truetype:'ttf',opentype:'otf','embedded-opentype':'eot'}[format?.[1]?.toLowerCase()] || 'woff2');
                    })(),`);
  loader=replaceOnce(loader,'async ({ googleFontFileUrl, preloadFontFile })','async ({ googleFontFileUrl, preloadFontFile, fontExtension })');
  loader=replaceOnce(loader,'const ext = /\\.(woff|woff2|eot|ttf|otf)$/.exec(googleFontFileUrl)[1];',`const ext = fontExtension; ${marker}`);
  return {extractor,loader};
}
export function applyFontCompatibility() {
  const require=createRequire(import.meta.url);
  const packagePath=require.resolve('next/package.json');
  if(JSON.parse(readFileSync(packagePath,'utf8')).version!=='16.4.2')throw Error('NEXT_FONT_VERSION_CHANGED_REVIEW_PATCH');
  const base=join(dirname(packagePath),'dist/compiled/@next/font/dist/google');
  const files={extractor:join(base,'find-font-files-in-css.js'),loader:join(base,'loader.js')};
  const sources=Object.fromEntries(Object.entries(files).map(([key,path])=>[key,readFileSync(path,'utf8')]));
  const patched=patchFontSources(sources.extractor,sources.loader);
  for(const [key,path] of Object.entries(files))if(sources[key]!==patched[key])writeFileSync(path,patched[key]);
  console.log('Next 16.4.2 Webpack font URL compatibility ready');
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))applyFontCompatibility();
