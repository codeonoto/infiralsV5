import test from 'node:test';
import assert from 'node:assert/strict';
import { accountCompletionPath, profileReturnPath } from '../src/lib/accounts/return-path.ts';

test('sign-in return paths keep profiles and public articles on this site', () => {
  assert.equal(profileReturnPath('/u/sblock'), '/u/sblock');
  assert.equal(profileReturnPath('/news/games/modern-warfare-4-launch'), '/news/games/modern-warfare-4-launch');
  assert.equal(profileReturnPath('/guides/minecraft/java-smp-server-setup'), '/guides/minecraft/java-smp-server-setup');
  assert.equal(profileReturnPath('/blog/creator-economy'), '/blog/creator-economy');
  assert.equal(profileReturnPath('/article-preview/sections-demo'), '/article-preview/sections-demo');
  assert.equal(profileReturnPath('/news/games/modern-warfare-4-launch?from=poll'), '/news/games/modern-warfare-4-launch?from=poll');
});

test('guarded sign-in checks the account before resuming an allowed public link', () => {
  assert.equal(accountCompletionPath('/u/sblock', true), '/account?returnTo=%2Fu%2Fsblock');
  assert.equal(accountCompletionPath('/u/sblock', false), '/u/sblock');
  assert.equal(accountCompletionPath('//other.example/news/x', true), '/account');
});

test('sign-in return paths reject external and privileged destinations', () => {
  assert.equal(profileReturnPath('https://evil.example/news/x'), '/account');
  assert.equal(profileReturnPath('//evil.example/news/x'), '/account');
  assert.equal(profileReturnPath('/auth?returnTo=/news/x'), '/account');
  assert.equal(profileReturnPath('/api/admin/articles'), '/account');
  assert.equal(profileReturnPath('/account/profile/edit'), '/account');
  assert.equal(profileReturnPath('javascript:alert(1)'), '/account');
  assert.equal(profileReturnPath('/u/SBLOCK'), '/account');
  assert.equal(profileReturnPath('/news/../api/admin'), '/account');
  assert.equal(profileReturnPath(null), '/account');
});
