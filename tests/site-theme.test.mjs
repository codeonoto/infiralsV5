import assert from 'node:assert/strict';
import { test } from 'node:test';
import vm from 'node:vm';
import { editorialThemePath, independentThemePath, normalizeSiteTheme, resolveSiteTheme, siteThemeBootstrap } from '../src/lib/site-theme.ts';

test('independent pages retain their own appearance without excluding unrelated account pages', () => {
  for (const path of ['/realms','/realms/archive','/u/sblock','/account/profile/edit','/dev/profile-design']) assert.equal(independentThemePath(path),true,path);
  for (const path of ['/','/about','/auth','/account','/account/deletion','/esports/bgmi','/admin/esports','/realms-other']) assert.equal(independentThemePath(path),false,path);
});
test('explicit themes override the system; new and invalid preferences retain light', () => {
  assert.equal(normalizeSiteTheme(null),'light');
  assert.equal(normalizeSiteTheme('unexpected'),'light');
  assert.equal(resolveSiteTheme('light',true),'light');
  assert.equal(resolveSiteTheme('dark',false),'dark');
  assert.equal(resolveSiteTheme('system',true),'light');
  assert.equal(resolveSiteTheme('system',false),'light');
});
function bootstrap(path, saved, dark, blocked=false) {
  const root={dataset:{}};
  vm.runInNewContext(siteThemeBootstrap, { document:{documentElement:root},location:{pathname:path},localStorage:{getItem(){if(blocked)throw Error('blocked');return saved;}},matchMedia:()=>({matches:dark}) });
  return root.dataset;
}
test('before-paint bootstrap applies saved preference and system mode', () => {
  assert.equal(bootstrap('/about','dark',false).siteTheme,'dark');
  assert.equal(bootstrap('/about','system',true).siteTheme,'light');
  assert.equal(bootstrap('/about',null,true).siteTheme,'light');
  assert.equal(bootstrap('/about','dark',true,true).siteTheme,'light');
});
test('before-paint exceptions agree with client routing', () => {
  for(const path of ['/realms','/u/member','/account/profile/edit','/dev/profile-design','/about','/account','/esports/bgmi']){
    assert.equal(bootstrap(path,'dark',false).siteTheme,independentThemePath(path)?'light':'dark',path);
  }
});
test('editorial palette is ready before paint and stays scoped to public content', () => {
  for (const path of ['/xstudios','/xskills','/creators','/guides','/news/games/example','/blog/example','/about','/careers/designer','/store','/terms','/privacy','/cookies','/esports/about','/','/account','/realms','/admin']) {
    assert.equal(bootstrap(path,'dark',false).publicPalette,editorialThemePath(path)?'editorial':'default',path);
  }
});
