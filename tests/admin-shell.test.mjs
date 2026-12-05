import test from 'node:test';
import assert from 'node:assert/strict';
import {isAdminWorkspacePath,isEsportsWorkspacePath,isInstantEsportsNavigation,isPublicEsportsWorkspacePath} from '../src/lib/esports/shell.ts';

test('admin pages get fullscreen workspace chrome without changing public pages',()=>{
  for(const route of ['/admin','/admin/esports','/admin/esports/deleted-events']){
    assert.equal(isAdminWorkspacePath(route),true);
    assert.equal(isEsportsWorkspacePath(route),true);
  }
  for(const route of ['/about','/','/administrator','/esports/about'])assert.equal(isEsportsWorkspacePath(route),false);
  assert.equal(isInstantEsportsNavigation('/admin','/admin/esports'),true);
  assert.equal(isInstantEsportsNavigation('/admin/esports','/admin'),true);
  assert.equal(isEsportsWorkspacePath('/esports/pubg-mobile'),true);
});

test('the compact esports footer applies to the public workspace routes',()=>{
  for(const route of ['/esports','/esports/calendar','/esports/pubg-mobile/events/pmgc-2026','/esports/bgmi/news']){
    assert.equal(isPublicEsportsWorkspacePath(route),true);
  }
  for(const route of ['/admin/esports','/esports/about','/esports/about/team','/about']){
    assert.equal(isPublicEsportsWorkspacePath(route),false);
  }
});
