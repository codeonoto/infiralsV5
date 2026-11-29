import assert from 'node:assert/strict';
import { DatabaseSync } from 'node:sqlite';
import { registerHooks } from 'node:module';
import test from 'node:test';

test('serves media referenced by a public competition and excludes draft or hidden media', async () => {
  const db = new DatabaseSync(':memory:');
  db.exec('CREATE TABLE events (id TEXT, draft TEXT, published TEXT)');
  const insert = db.prepare('INSERT INTO events VALUES (?, ?, ?)');
  const file = char => char.repeat(64) + '.webp';
  const image = char => '/dev/esports-studio-media/' + file(char);
  const record = media => JSON.stringify({ media });
  insert.run('public', record({ logoSrc: image('f') }), record({ teamLogos: { main: image('a') }, bannerSrc: image('b'), bannerCredit: image('9') }));
  insert.run('draft', record({ logoSrc: image('c') }), null);
  insert.run('replaced', '{}', JSON.stringify({ supersededBy: 'public', media: { logoSrc: image('d') } }));
  insert.run('deleted-alias', '{}', JSON.stringify({ legacyId: 'deleted', media: { logoVariants: { light: image('e') } } }));
  insert.run('deleted', '{}', record({ logoSrc: image('8') }));
  const oldSetting = process.env.ESPORTS_AUTOMATION_ENABLED;
  globalThis.testEsportsMediaStore = { db };
  const hooks = registerHooks({ resolve(specifier, context, nextResolve) {
    if (context.parentURL?.endsWith('/published-media.ts') && specifier === './automation-server') {
      return { url: 'data:text/javascript,export const withAutomationStore = async read => read(globalThis.testEsportsMediaStore)', shortCircuit: true };
    }
    if (context.parentURL?.endsWith('/published-media.ts') && specifier === './studio-server') {
      return { url: 'data:text/javascript,export const publicStudioSnapshot = async () => ({deleted:["deleted"]})', shortCircuit: true };
    }
    return nextResolve(specifier, context);
  }});
  try {
    const { isPublishedCompetitionMedia } = await import('../src/lib/esports/published-media.ts');
    process.env.ESPORTS_AUTOMATION_ENABLED = 'false';
    assert.equal(await isPublishedCompetitionMedia(file('a')), false);
    process.env.ESPORTS_AUTOMATION_ENABLED = 'true';
    assert.equal(await isPublishedCompetitionMedia(file('a')), true);
    assert.equal(await isPublishedCompetitionMedia(file('b')), true);
    for (const char of ['c', 'd', 'e', 'f', '8', '9']) {
      assert.equal(await isPublishedCompetitionMedia(file(char)), false);
    }
  } finally {
    hooks.deregister();
    delete globalThis.testEsportsMediaStore;
    if (oldSetting === undefined) delete process.env.ESPORTS_AUTOMATION_ENABLED;
    else process.env.ESPORTS_AUTOMATION_ENABLED = oldSetting;
    db.close();
  }
});
