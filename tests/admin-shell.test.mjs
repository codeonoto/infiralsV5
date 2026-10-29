import test from 'node:test';
import assert from 'node:assert/strict';
import {isAdminWorkspacePath,isEsportsWorkspacePath,isInstantEsportsNavigation} from '../src/lib/esports/shell.ts';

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
