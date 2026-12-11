import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');
function harness(overrides = {}) {
  const cache = new Map();
  const load = (name, parent = root) => {
    if (Object.hasOwn(overrides, name)) return overrides[name];
    if (name === 'server-only') return {};
    if (name.startsWith('@phosphor-icons/react')) return new Proxy({}, { get: (_, key) => key === '__esModule' ? true : props => React.createElement('svg', { 'aria-hidden': props['aria-hidden'] }) });
    if (name === 'next/link') return { __esModule: true, default: ({ children, ...props }) => React.createElement('a', props, children) };
    if (name === 'next/image') return { __esModule: true, default: props => React.createElement('img', { src: props.src, alt: props.alt, width: props.width, height: props.height }) };
    if (name === 'next/font/google') return new Proxy({}, { get: () => () => ({ variable: 'fixture-font' }) });
    if (name === 'next/navigation') return { notFound() { throw new Error('NEXT_404'); } };
    if (name.endsWith('.css')) return { __esModule: true, default: new Proxy({}, { get: (_, key) => String(key) }) };
    if (!name.startsWith('.') && !name.startsWith('@/') && !path.isAbsolute(name)) return require(name);
    let file = name.startsWith('@/') ? path.join(root, 'src', name.slice(2)) : path.resolve(parent, name);
    const alias = '@/' + path.relative(path.join(root, 'src'), file).split(path.sep).join('/').replace(/\.(ts|tsx)$/, '');
    if (Object.hasOwn(overrides, alias)) return overrides[alias];
    if (!existsSync(file)) file += existsSync(file + '.ts') ? '.ts' : '.tsx';
    if (cache.has(file)) return cache.get(file).exports;
    const mod = { exports: {} }; cache.set(file, mod);
    const compiled = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, target: ts.ScriptTarget.ES2022 } }).outputText;
    vm.runInThisContext(`(function(require,module,exports,process){${compiled}\n})`, { filename: file })(n => load(n, path.dirname(file)), mod, mod.exports, process);
    return mod.exports;
  };
  return load;
}
const load = harness();
const { contentFingerprint, createPublicRegistry, recordErrors } = load('@/lib/content/policy');
const { fixtureRecord, sealFixture, fixtureRegistry } = load('@/components/dev/content-c2/fixtures');
const { filterContent, initialContentFilters, contentNavigationLinks } = load('@/lib/content/discovery');
const realRecords = load('@/content/editorial/records').draftContentRecords;
const clone = value => structuredClone(value);
const json = value => JSON.stringify(value);

test('TOC anchor subpixel landing selects the destination without selecting later sections', () => {
  const { activeContentsIndex } = load('@/components/dev/content-c1/guide-contents');
  assert.equal(activeContentsIndex([-100, 135.3125, 400]), 1);
  assert.equal(activeContentsIndex([-100, 136.5, 400]), 0);
  assert.equal(activeContentsIndex([300, 500]), -1);
  assert.equal(activeContentsIndex([-400, -100, 135]), 2);
});

test('real registry contains six private guides and one private news story with zero public surfaces', () => {
  assert.equal(realRecords.filter(r => r.kind === 'guide').length, 6);
  assert.equal(realRecords.filter(r => r.kind === 'news').length, 1);
  const registry = createPublicRegistry(realRecords);
  assert.deepEqual(registry.paths, []);
  assert.deepEqual(registry.navigation, { guides: false, news: false });
  assert.deepEqual(registry.list('guide'), []);
  assert.deepEqual(registry.cards('news'), []);
  for (const r of realRecords) { assert.equal(r.state, 'draft'); assert.equal(r.publishedAt, null); assert.equal(registry.find(r.canonicalPath), undefined); }
});
for (const state of ['draft', 'review', 'approved']) test(`${state} is absent from all public outputs even with timestamps and decisions`, () => {
  const r = fixtureRecord(); r.state = state;
  const reg = createPublicRegistry([r]);
  assert.equal(reg.paths.length, 0);
  assert.equal(reg.find(r.canonicalPath), undefined);
  assert.equal(reg.list('guide').length, 0);
  assert.deepEqual(reg.navigation, { guides: false, news: false });
});
test('publication prerequisites fail closed; editorial approval alone cannot release', () => {
  for (const mutate of [r => r.release = null, r => r.approval = null, r => r.contributors = [], r => r.sources = [], r => r.body = [], r => r.evidence.disclosure = '', r => r.checks.claimsSupported = false, r => r.publishedAt = '2099-01-01T00:00:00Z', r => r.approval.role = 'delegated-editor', r => r.sources[0].url = 'javascript:alert(1)', r => r.media[0].permissionRef = '', r => r.media[0].alt = '', r => r.news = {}]) {
    const r = fixtureRecord(); mutate(r);
    assert.throws(() => createPublicRegistry([r]), /Invalid content registry/);
  }
});
test('exact revision/fingerprint binding rejects substantive edits and stale release', () => {
  const r = fixtureRecord(); const before = contentFingerprint(r);
  r.body[0].title = 'Edited';
  assert.notEqual(contentFingerprint(r), before);
  assert.throws(() => createPublicRegistry([r]), /exact editorial approval/);
  sealFixture(r); r.revision++;
  assert.throws(() => createPublicRegistry([r]), /release authorization/);
});
test('public nested allowlist strips private review/evidence/correction candidate fields', () => {
  const r = fixtureRecord();
  r.body[0].privateSecret = 'BODY_SECRET';
  r.pendingRevision = { revision: 2, body: [{ type: 'paragraph', text: [{ text: 'PENDING_BODY_SECRET' }] }], notes: 'PENDING_NOTES_SECRET' };
  sealFixture(r);
  const a = createPublicRegistry([r]).find(r.canonicalPath);
  const output = json(a);
  for (const secret of ['SYNTHETIC PRIVATE', 'BODY_SECRET', 'PENDING_BODY_SECRET', 'PENDING_NOTES_SECRET', 'identityRef', 'permissionRef', 'verificationNotes', 'claimsSupported', 'approval', 'release', 'reviewTrigger']) assert.ok(!output.includes(secret), secret);
  assert.ok(a.body.length);
});
test('reserved/unsafe/colliding paths and related errors reject across all states', () => {
  for (const slug of ['minecraft', 'preview', 'index', 'search', 'Upper', '../bad', 'a--b', 'a%2fb', '-bad', 'a/b', 'a?b', 'a#b', 'a\\b']) {
    const r = fixtureRecord(); r.state = 'draft'; r.slug = slug; r.canonicalPath = `/guides/minecraft/${slug}`;
    assert.throws(() => createPublicRegistry([r]), /unsafe\/reserved/);
  }
  const r = fixtureRecord();
  assert.throws(() => createPublicRegistry([r, clone(r)]), /duplicate content ID/);
  const duplicatePath = clone(r); duplicatePath.id = 'other';
  assert.throws(() => createPublicRegistry([r, sealFixture(duplicatePath)]), /duplicate canonical/);
  for (const ids of [[r.id], ['missing'], ['missing', 'missing']]) { const c = clone(r); c.relatedIds = ids; assert.throws(() => createPublicRegistry([sealFixture(c)]), /related reference/); }
  const heading = clone(r); heading.body.push(clone(heading.body[0])); assert.throws(() => createPublicRegistry([sealFixture(heading)]), /heading ID/);
});
test('related drafts have no titles, paths, metadata, search data or breadcrumbs in projection', () => {
  const r = fixtureRecord(); const draft = fixtureRecord('PRIVATE-DRAFT'); draft.state = 'draft'; draft.title = 'PRIVATE_DRAFT_TITLE';
  r.relatedIds = [draft.id]; sealFixture(r);
  const reg = createPublicRegistry([r, draft]);
  assert.equal(reg.find(r.canonicalPath).related.length, 0);
  assert.ok(!json(reg.cards('guide')).includes('PRIVATE_DRAFT_TITLE'));
  assert.ok(!reg.paths.includes(draft.canonicalPath));
  assert.ok(!json(reg.breadcrumbs(reg.find(r.canonicalPath))).includes(draft.slug));
});
test('correction candidate preserves approved original; corrected release preserves original date', () => {
  const original = fixtureRecord(); original.state = 'correction'; original.pendingRevision = { revision: 2, body: [], notes: 'private' };
  assert.equal(createPublicRegistry([original]).find(original.canonicalPath).title, original.title);
  const corrected = fixtureRegistry().list('guide').find(a => a.id === 'C2-CORRECTION');
  assert.equal(corrected.publishedAt, '2020-01-06T12:00:00Z');
  assert.equal(corrected.updatedAt, '2020-01-07T12:00:00Z');
  assert.equal(corrected.corrections.length, 1);
  const r = fixtureRecord(); r.revisionHistory = [{ from: 1, to: 2, at: r.publishedAt, reason: 'changed', actor: 'synthetic', material: true }];
  assert.throws(() => createPublicRegistry([sealFixture(r)]), /public correction/);
});
test('withdrawn formerly published URLs have a safe notice and no article/derived outputs', () => {
  const r = fixtureRecord(); r.state = 'withdrawn'; r.withdrawal = { at: r.publishedAt, actor: 'Private actor', reason: 'PRIVATE_REASON', publicReason: 'Synthetic public notice.' };
  const reg = createPublicRegistry([r]);
  assert.deepEqual(reg.withdrawn(r.canonicalPath), { at: r.publishedAt, reason: 'Synthetic public notice.' });
  assert.equal(reg.find(r.canonicalPath), undefined); assert.equal(reg.paths.length, 0);
  r.publishedAt = null; assert.throws(() => createPublicRegistry([r]), /former publication/);
});
test('aliases reserve paths across drafts, require decisions, redirect only eligible content', () => {
  const r = fixtureRecord(); r.aliases = [{ path: '/guides/minecraft/old-fixture', decisionRef: 'synthetic explicit move decision' }]; sealFixture(r);
  let reg = createPublicRegistry([r]); assert.equal(reg.redirect('/guides/minecraft/old-fixture'), r.canonicalPath);
  r.state = 'draft'; reg = createPublicRegistry([r]); assert.equal(reg.redirect('/guides/minecraft/old-fixture'), null);
  const other = fixtureRecord('OTHER'); other.state = 'draft'; other.slug = 'old-fixture'; other.canonicalPath = '/guides/minecraft/old-fixture';
  assert.throws(() => createPublicRegistry([r, other]), /path\/alias/);
});
test('news stories span all desks; roundup rejects missing facts, primary support or period', () => {
  const reg = fixtureRegistry();
  for (const topic of ['minecraft', 'creator', 'esports']) assert.ok(reg.paths.includes(`/news/${topic}`));
  const r = fixtureRecord('NEWS', 'news');
  for (const mutate of [r => r.news.factsAsOf = '', r => r.sources[0].primary = false, r => { r.format = 'weekly-roundup'; }]) { const c = clone(r); mutate(c); assert.throws(() => createPublicRegistry([sealFixture(c)]), /missing news|invalid roundup/); }
});
test('search intersects topic and words, sorts without mutation, and reset restores eligible cards', () => {
  const cards = fixtureRegistry().cards('guide'); const before = json(cards);
  assert.equal(filterContent(cards, { ...initialContentFilters, topic: 'creator', query: 'SYNTHETIC wrapping' }).length, 1);
  assert.equal(filterContent(cards, { ...initialContentFilters, query: 'no-matching-token' }).length, 0);
  assert.equal(filterContent(cards, initialContentFilters).length, cards.length);
  filterContent(cards, { ...initialContentFilters, sort: 'title' }); assert.equal(json(cards), before);
});
test('catalog live handlers combine search/topic/sort, clear, empty and reset with focus return', () => {
  const states = []; let cursor = 0; let focus = 0;
  const fakeReact = { ...React,
    useState(initial) { const index = cursor++; states[index] ??= initial; return [states[index], next => { states[index] = typeof next === 'function' ? next(states[index]) : next; }]; },
    useRef() { return { current: { focus() { focus++; } } }; },
  };
  const l = harness({ react: fakeReact });
  const { ContentCatalog } = l('@/components/content/catalog');
  const cards = fixtureRegistry().cards('guide');
  function nodes(node, found = []) {
    if (!node || typeof node !== 'object') return found;
    if (Array.isArray(node)) { node.forEach(child => nodes(child, found)); return found; }
    found.push(node); nodes(node.props?.children, found); return found;
  }
  const render = () => { cursor = 0; return nodes(ContentCatalog({ cards, kind: 'guide' })); };
  const find = predicate => { const node = render().find(predicate); assert.ok(node); return node.props; };
  const items = () => render().filter(n => n.props?.card).map(n => n.props.card.id);
  find(n => n.props?.id === 'guide-search').onChange({ target: { value: '  SYNTHETIC wrapping ' } });
  find(n => n.type === 'button' && n.props['data-topic'] === 'creator').onClick();
  assert.deepEqual(items(), ['C2-CREATOR']);
  find(n => typeof n.props?.onValueChange === 'function').onValueChange('title'); assert.equal(states[0].sort, 'title');
  find(n => n.props?.id === 'guide-search').onChange({ target: { value: 'missing-token' } }); assert.deepEqual(items(), []);
  find(n => n.props?.['aria-label'] === 'Clear search').onClick(); assert.equal(focus, 1); assert.equal(items().length, 1);
  find(n => n.type === 'button' && n.props.children === 'Reset filters').onClick(); assert.equal(focus, 2); assert.equal(items().length, cards.length);
  assert.deepEqual(states[0], initialContentFilters);
});
test('desktop/mobile gated links preserve order and add only the two authorized destinations', () => {
  assert.deepEqual(contentNavigationLinks({ guides: false, news: false }), []);
  assert.deepEqual(contentNavigationLinks({ guides: true, news: false }).map(c => c.href), ['/guides']);
  assert.deepEqual(contentNavigationLinks({ guides: false, news: true }, true), [{ label: 'NEWS', href: '/news' }]);
  assert.deepEqual(contentNavigationLinks({ guides: true, news: true }).map(c => c.href), ['/guides', '/news']);
  const header = readFileSync(path.join(root, 'src/components/site-header.tsx'), 'utf8');
  for (const href of ['/blog', '/about', '/about#team', '/careers']) assert.ok(header.includes(href));
  assert.ok(header.includes('contentNavigationLinks(contentNavigation, true)'));
});

function routeHarness(registry) {
  class ResponseStub extends Response { static next() { return new ResponseStub(null); } static redirect(url, status) { return new ResponseStub(null, { status, headers: { location: String(url) } }); } }
  return harness({ '@/lib/content/registry': { publicContent: registry }, 'next/server': { NextResponse: ResponseStub }, '@supabase/ssr': { createServerClient() { throw new Error('auth must not run'); } }, '@/lib/accounts': { accountsEnabled() { throw new Error('auth must not run'); } }, '@/lib/dev/profile-design-access.mjs': {} });
}
test('actual route functions/static params/metadata/sitemap share eligibility; Blog remains', async () => {
  for (const reg of [createPublicRegistry(realRecords), fixtureRegistry()]) {
    const l = routeHarness(reg);
    const routes = l('@/lib/content/routes');
    for (const [kind, namespace, category] of [['guide', 'guides', 'topic'], ['news', 'news', 'desk']]) {
      const routeModule = l(`@/app/${namespace}/[${category}]/[slug]/page`);
      assert.equal(routeModule.generateStaticParams().length, reg.list(kind).length);
      const index = l(`@/app/${namespace}/page`);
      if (reg.list(kind).length) { assert.equal(index.generateMetadata().alternates.canonical.endsWith(`/${namespace}`), true); }
      else { assert.throws(() => index.generateMetadata(), /NEXT_404/); assert.throws(() => index.default(), /NEXT_404/); }
      assert.throws(() => routes.articlePage(kind, 'minecraft', 'unknown'), /NEXT_404/);
      assert.throws(() => routes.articleMetadata(kind, 'minecraft', 'unknown'), /NEXT_404/);
      for (const article of reg.list(kind)) {
        const metadata = routes.articleMetadata(kind, article.topic, article.path.split('/').at(-1));
        assert.ok(metadata.alternates.canonical.endsWith(article.path));
        assert.equal(metadata.openGraph.publishedTime, article.publishedAt);
      }
    }
    const sitemap = l('@/lib/search-sitemap-inventory').default();
    for (const p of reg.paths) assert.ok(sitemap.some(s => s.url.endsWith(p)));
    for (const slug of ['gaming-stress-and-finding-balance', 'india-mobile-esports-and-the-pc-gap', 'esports-belongs-in-the-school-conversation']) assert.ok(sitemap.some(s => s.url.endsWith(`/blog/${slug}`)));
    assert.ok(!json(sitemap).includes('/dev/'));
  }
});
test('actual proxy sends 404/410 before streaming and never contacts auth for content', async () => {
  const r = fixtureRecord(); r.state = 'withdrawn'; r.withdrawal = { at: r.publishedAt, actor: 'Private', reason: 'PRIVATE_WITHDRAWAL', publicReason: 'Safe synthetic notice.' };
  const registry = createPublicRegistry([r]);
  const proxy = routeHarness(registry)('@/proxy').proxy;
  for (const pathname of ['/guides', '/news', '/guides/unknown', realRecords[0].canonicalPath, '/news/esports/unknown', r.canonicalPath]) {
    for (const rsc of [false, true]) {
      const res = await proxy({ url: `http://localhost${pathname}`, nextUrl: { pathname }, headers: new Headers(rsc ? { RSC: '1' } : {}) });
      assert.equal(res.status, pathname === r.canonicalPath ? 410 : 404);
      const body = await res.text(); assert.ok(!body.includes('PRIVATE_')); assert.ok(!body.includes(r.title));
      assert.match(res.headers.get('x-robots-tag'), /noindex/);
    }
  }
});
test('every reusable block, article format, correction and listing renders in isolated SSR', () => {
  const { ContentIndex, ContentArticle } = load('@/components/content/pages');
  const reg = fixtureRegistry();
  for (const kind of ['guide', 'news']) {
    const html = renderToStaticMarkup(React.createElement(ContentIndex, { kind, cards: reg.cards(kind) }));
    assert.ok(html.includes('Search the collection')); assert.ok(html.includes('Reset filters'));
    for (const a of reg.list(kind)) {
      const article = renderToStaticMarkup(React.createElement(ContentArticle, { article: a, breadcrumbs: reg.breadcrumbs(a) }));
      for (const value of ['<pre', '<table', '<picture', 'Sources &amp; evidence', 'Synthetic step', 'aria-label="On this page"']) assert.ok(article.includes(value), value);
      assert.ok(!article.includes('SYNTHETIC PRIVATE'));
      assert.equal((article.match(/id="related"/g) ?? []).length, a.related.length ? 1 : 0);
      if (a.corrections.length) assert.ok(article.includes('Synthetic correction note.'));
    }
  }
});
test('public client dependency graph has no internal registry or C1 brief data', () => {
  for (const file of ['src/components/content/catalog.tsx', 'src/lib/content/discovery.ts', 'src/lib/content/types.ts']) {
    const source = readFileSync(path.join(root, file), 'utf8');
    assert.doesNotMatch(source, /editorial\/records|content\/registry|guide-home-briefs|dev\/content-c2/);
  }
  assert.deepEqual(recordErrors(fixtureRecord(), [fixtureRecord()]), []);
});



test('local SOUL media overlay keeps standings and BMIC graphic without the removed text accordion or teaser', () => {
  const previous = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'development';
    const { DraftReview } = load('@/components/dev/content-c2/draft-review');
    const html = renderToStaticMarkup(React.createElement(DraftReview, { id: 'N-ES-BMSD-2026', host: 'localhost:3003' }));
    assert.match(html, /assets\/content\/news\/bmsd-standings.webp/);
    assert.match(html, /assets\/content\/news\/bmic-lineup-v1.webp/);
    assert.doesNotMatch(html, /Read the standings as text/);
    assert.doesNotMatch(html, /Play BMIC teaser/);
    assert.doesNotMatch(html, /DerTjuwDIyH/);
    assert.match(html, /dateTime="2026-10-30"/);
    assert.match(html, /dateTime="2026-11-01"/);
    assert.doesNotMatch(html, /<table|artwork\/team-|<iframe/);
    assert.doesNotMatch(html, /Read the standings as text|Unpublished draft|<dt>Status<|<dt>Evidence</);
    assert.match(html, /Read <span class="actionIcon">/);
  } finally { if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous; }
});

test('canonical local view requires development and loopback port 3001 independently of proxy', () => {
  const { localContentAvailable, localContentPath, localContentArticles } = load('@/lib/dev/content-local-access');
  for (const mode of ['development', 'production', 'test']) for (const host of ['localhost:3001', '127.0.0.1:3001', '[::1]:3001', 'localhost:3003', 'infirals.in', 'localhost.attacker.example:3001', '', null]) {
    assert.equal(localContentAvailable(host, mode), mode === 'development' && ['localhost:3001', '127.0.0.1:3001', '[::1]:3001'].includes(host));
  }
  assert.deepEqual(Object.keys(localContentArticles).sort(), realRecords.map(record => record.canonicalPath).sort());
  for (const record of realRecords) assert.equal(localContentPath(record.canonicalPath), true);
  for (const path of ['/news/creator', '/guides/unknown', '/guides/minecraft/no-such-guide', '/guides/minecraft/java-smp-server-setup/child', '/guides?test=1']) assert.equal(localContentPath(path), false);
  const { LocalContentSite } = load('@/components/dev/content-c2/local-site');
  const previous = process.env.NODE_ENV;
  try {
    process.env.NODE_ENV = 'production';
    assert.throws(() => LocalContentSite({ path: '/guides', host: 'localhost:3001' }), /NEXT_404/);
    process.env.NODE_ENV = 'development';
    assert.throws(() => LocalContentSite({ path: '/guides', host: 'infirals.in' }), /NEXT_404/);
    assert.throws(() => LocalContentSite({ path: '/guides', host: 'localhost:3003' }), /NEXT_404/);
    assert.throws(() => LocalContentSite({ path: '/guides/unknown', host: 'localhost:3001' }), /NEXT_404/);
    for (const record of realRecords) {
      const html = renderToStaticMarkup(React.createElement(LocalContentSite, { path: record.canonicalPath, host: 'localhost:3001' }));
      assert.doesNotMatch(html, /Unpublished draft|Assigned contributor|Private draft|Layout preview|<dt>Status<|<dt>Evidence<|Read the standings as text|Play BMIC teaser|<iframe|Credits TBD|release not authorized/);
      assert.match(html, /<dt>By<\/dt>/);
      assert.match(html, record.kind === 'guide' ? /Deepanshu Sahu \(SBlock\)/ : /Priyanshu Sahu \(BEASTwyy\)/);
      assert.ok(html.includes('href="' + (record.kind === 'guide' ? '/guides/' : '/news/') + record.topic + '"'));
      assert.doesNotMatch(html, /href="\/dev\/content-c1\/review/);
      assert.doesNotMatch(html, /identityRef|verificationNotes|permissionRef/);
      if(record.kind === 'guide') assert.ok(!html.includes('<aside class="disclosure"><p>'));
      else assert.match(html, /class="sectionNumber">1\.<\/span>/);
      if (record.id === 'N-ES-BMSD-2026') {
        assert.ok(!html.includes('BMSD 2026 Grand Finals event dates'));
        assert.ok(html.includes('dateTime="2026-10-18"'));
        assert.ok(html.includes('18/10/2026'));
        assert.equal(record.publishedAt, null); assert.equal(record.release, null);
      }
    }
    const listing = renderToStaticMarkup(React.createElement(LocalContentSite, { path:'/guides', host:'localhost:3001' }));
    assert.doesNotMatch(listing, /Unpublished draft|Private draft|Layout preview/);
    for(const record of realRecords.filter(r => r.kind === 'guide')) assert.ok(listing.includes('href="' + record.canonicalPath + '"'));
    assert.deepEqual(createPublicRegistry(realRecords).paths, []);
    assert.ok(realRecords.every(record => record.publishedAt === null && record.release === null));
  } finally { if(previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous; }
});

test('canonical proxy rewrite is limited to known paths on local development port 3001', async () => {
  const { NextRequest } = require('next/server');
  const proxy = harness({ '@/lib/accounts': { accountsEnabled: () => false }, '@/lib/dev/profile-design-access.mjs': { profileDesignAvailable: () => false }, '@/lib/content/registry': { publicContent: createPublicRegistry(realRecords) } })('@/proxy').proxy;
  const previous = process.env.NODE_ENV;
  try {
    for(const mode of ['development', 'production', 'test']) {
      process.env.NODE_ENV = mode;
      for(const host of ['localhost:3001', '127.0.0.1:3001', '[::1]:3001', 'localhost:3003', 'infirals.in', 'localhost.attacker.example:3001']) {
        for(const path of ['/guides', '/news/esports/soul-win-bmsd-2026', '/guides/minecraft/unknown']) {
          const response = await proxy(new NextRequest('http://localhost:3001' + path, { headers: { host, 'x-forwarded-host': 'localhost:3001' } }));
          const allowed = mode === 'development' && ['localhost:3001', '127.0.0.1:3001', '[::1]:3001'].includes(host) && !path.endsWith('/unknown');
          assert.equal(response.status, allowed ? 200 : 404);
          assert.match(response.headers.get('cache-control'), /private, no-store/);
          assert.match(response.headers.get('x-robots-tag'), /noindex/);
          if(allowed) assert.equal(new URL(response.headers.get('x-middleware-rewrite')).pathname, '/dev/content-c1/local' + path);
          else { assert.equal(response.headers.get('x-middleware-rewrite'), null); assert.equal(await response.text(), ''); }
        }
      }
    }
  } finally { if(previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous; }
});

test('rewritten server navigation uses the same active path as the canonical client URL', () => {
  const { contentNavigationPath } = load('@/lib/content/navigation-path');
  assert.equal(contentNavigationPath('/dev/content-c1/local/news/esports/soul-win-bmsd-2026'), '/news/esports/soul-win-bmsd-2026');
  assert.equal(contentNavigationPath('/guides/minecraft'), '/guides/minecraft');
  assert.equal(contentNavigationPath('/dev/content-c1/review'), '/dev/content-c1/review');
  assert.equal(contentNavigationPath(null), "/");
});

test('topic badges count query matches across topics without narrowing to the selected topic', () => {
  const { contentTopicCounts } = load('@/lib/content/discovery');
  const cards = realRecords.filter(record => record.kind === 'guide').map(record => ({ ...record, path: record.canonicalPath, publishedAt: '' }));
  assert.deepEqual(contentTopicCounts(cards, ''), { all:6, minecraft:2, creator:2, esports:2 });
  assert.deepEqual(contentTopicCounts(cards, '  THUMBNAIL  '), { all:1, minecraft:0, creator:1, esports:0 });
  assert.deepEqual(contentTopicCounts(cards, 'missing-token'), { all:0, minecraft:0, creator:0, esports:0 });
  assert.equal(filterContent(cards, { ...initialContentFilters, query:'thumbnail', topic:'minecraft' }).length, 0);
  assert.equal(contentTopicCounts(cards, 'thumbnail').creator, 1);
});

test('feedback eligibility preserves production release gates and loopback-only drafts', () => {
  const { feedbackEligible } = harness({ '@/lib/content/registry': { publicContent: createPublicRegistry(realRecords) } })('@/lib/content/feedback-server');
  const previous = process.env.NODE_ENV;
  try {
    const request = host => new Request('http://' + host + '/api/content-feedback/G-MC-01', { headers: { host } });
    process.env.NODE_ENV = 'production';
    assert.equal(feedbackEligible('BLOG-gaming-stress-and-finding-balance', request('infirals.com')), true);
    assert.equal(feedbackEligible('BLOG-unknown', request('infirals.com')), false);
    assert.equal(feedbackEligible('G-MC-01', request('127.0.0.1:3001')), false);
    process.env.NODE_ENV = 'development';
    assert.equal(feedbackEligible('G-MC-01', request('127.0.0.1:3001')), true);
    assert.equal(feedbackEligible('N-ES-BMSD-2026', request('127.0.0.1:3001')), true);
    for (const host of ['127.0.0.1:3002', 'infirals.com', 'example.com:3001']) assert.equal(feedbackEligible('G-MC-01', request(host)), false);
    assert.equal(feedbackEligible('UNKNOWN', request('127.0.0.1:3001')), false);
  } finally { if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous; }
});


test('inline article code preserves prose, links, team styling and escaped literals', () => {
  const { ArticleText } = load('@/components/content/article-text');
  const markup = renderToStaticMarkup(React.createElement(ArticleText, { text: 'SOUL: use server.properties on 18 October 2026, then ' + String.fromCharCode(96) + '<script>x</script>' + String.fromCharCode(96) + '.', teams: true }));
  assert.match(markup, /<strong[^>]*>SOUL<\/strong>/);
  assert.match(markup, /<code[^>]*>server\.properties<\/code>/);
  assert.match(markup, /<code[^>]*>18 October 2026<\/code>/);
  assert.match(markup, /&lt;script&gt;x&lt;\/script&gt;/);
  assert.doesNotMatch(markup, /<script/);
});
test('shared footer preserves public eligibility, destination groups and Realms exclusion', () => {
  const footer = pathname => harness({ 'next/navigation': { usePathname: () => pathname } })('@/components/site-footer').SiteFooter;
  const render = (pathname, flags) => renderToStaticMarkup(React.createElement(footer(pathname), { contentNavigation: flags }));
  const held = render('/', { guides: false, news: false });
  assert.doesNotMatch(held, /href="\/(?:guides|news)"/);
  assert.match(held, /href="\/blog"/);
  assert.match(held, /Footer Explore/);
  assert.match(held, /Footer Discover/);
  assert.match(held, /Planned/);
  assert.match(held, /Coming soon/);
  assert.match(held, /INFIRALS on Discord/);
  const local = render('/guides', { guides: true, news: true });
  assert.match(local, /href="\/guides"/);
  assert.match(local, /href="\/news"/);
  assert.equal(render('/realms', { guides: true, news: true }), '');
  assert.equal(render('/auth', { guides: true, news: true }), '');
});


test('Blog topic colours support the owner mapping and retain other topic names', () => {
  const { blogTheme } = load('@/lib/content/blog-theme');
  assert.equal(blogTheme('Minecraft'), 'minecraft');
  assert.equal(blogTheme('Creators'), 'creator');
  assert.equal(blogTheme('creator'), 'creator');
  assert.equal(blogTheme('Esports'), 'esports');
  assert.equal(blogTheme('esport'), 'esports');
  assert.equal(blogTheme('Wellbeing'), 'wellbeing');
  assert.equal(blogTheme('Education'), 'education');
  assert.equal(blogTheme('Future topic'), 'other');
});
test('Guide-style Blog pages preserve every article, citation, source, date and image', () => {
  const { BlogArticle, BlogListing } = load('@/components/blog/blog-pages');
  const { blogPosts } = load('@/content/blog');
  const { blogTheme } = load('@/lib/content/blog-theme');
  const listing = renderToStaticMarkup(React.createElement(BlogListing));
  assert.match(listing, /data-topic="blog"/);
  assert.match(listing, /id="blog-library"/);
  assert.match(listing, /Search articles/);
  assert.doesNotMatch(listing, /No sign-in needed/);
  const decode = text => text.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#x27;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>');
  for (const post of blogPosts) {
    const markup = renderToStaticMarkup(React.createElement(BlogArticle, { post }));
    const plain = decode(markup);
    assert.match(markup, new RegExp('data-topic="' + blogTheme(post.topic) + '"'));
    assert.ok(markup.includes('src="' + post.image + '"'));
    assert.match(markup, new RegExp('datetime="' + post.published + '"', 'i'));
    for (const section of post.sections) {
      assert.ok(markup.includes('id="' + section.id + '"'));
      for (const paragraph of section.paragraphs) assert.ok(plain.includes(paragraph.text), post.slug + ': paragraph changed');
      for (const card of section.cards ?? []) assert.ok(plain.includes(card.body));
      if (section.image) assert.ok(markup.includes('src="' + section.image.src + '"'));
    }
    for (const [index, source] of post.sources.entries()) {
      assert.ok(markup.includes('id="source-' + (index + 1) + '"'));
      assert.ok(markup.includes(source.url.replaceAll('&', '&amp;')));
    }
    assert.match(markup, /Was this article helpful/);
    assert.match(markup, /Share this post/);
    assert.doesNotMatch(markup, /id="author"|About the author|No sign-in needed|Loading feedback|Saving your feedback/);
  }
});
test('Blog filters combine search, topic, format and clear with focus recovery', () => {
  const states = []; let cursor = 0, focused = 0;
  const fakeReact = { ...React,
    useId: () => 'blog-test',
    useState(initial) { const index = cursor++; if (!(index in states)) states[index] = initial; return [states[index], next => { states[index] = next; }]; },
    useRef() { return { current: { focus() { focused++; } } }; },
  };
  const l = harness({ react: fakeReact });
  const { BlogCatalog } = l('@/components/blog/blog-catalog');
  const { BlogCard } = l('@/components/blog/blog-card');
  const { ContentSelect } = l('@/components/content/content-select');
  function nodes(node, found = []) { if (!node || typeof node !== 'object') return found; if (Array.isArray(node)) { node.forEach(n => nodes(n, found)); return found; } found.push(node); nodes(node.props?.children, found); return found; }
  const render = () => { cursor = 0; return nodes(BlogCatalog()); };
  const get = predicate => { const node = render().find(predicate); assert.ok(node); return node.props; };
  const cards = () => render().filter(node => node.type === BlogCard).map(node => node.props.post);
  assert.equal(cards().length, 3);
  get(n => n.type === ContentSelect && n.props.id.endsWith('-format')).onValueChange('Analysis');
  assert.equal(cards().length, 1);
  assert.equal(cards()[0].topic, 'Esports');
  get(n => n.type === 'input').onChange({ target: { value: 'no-matching-title' } });
  assert.equal(cards().length, 0);
  get(n => n.type === 'button' && n.props.children === 'Clear search & filters').onClick();
  assert.equal(cards().length, 3); assert.equal(focused, 1);
  get(n => n.type === 'button' && n.props.children?.[0] === 'Education').onClick();
  assert.equal(cards().length, 1); assert.equal(cards()[0].topic, 'Education');
});

function feedbackHost(fetcher) {
  const states = [], effects = [], notifications = []; let cursor = 0, registered = false;
  const fakeReact = { ...React,
    useId: () => 'feedback-test',
    useState(initial) { const index = cursor++; if (!(index in states)) states[index] = initial; return [states[index], next => { states[index] = next; }]; },
    useEffect(callback) { if (!registered) { registered = true; effects.push(callback); } },
  };
  const l = harness({ react: fakeReact, '@/components/ui/site-toaster': { notify: Object.fromEntries(['success', 'error', 'info'].map(kind => [kind, message => notifications.push({ kind, message })])) } });
  const { ArticleFeedback } = l('@/components/content/article-feedback');
  const original = globalThis.fetch; globalThis.fetch = fetcher;
  function nodes(node, found = []) { if (!node || typeof node !== 'object') return found; if (Array.isArray(node)) { node.forEach(n => nodes(n, found)); return found; } found.push(node); nodes(node.props?.children, found); return found; }
  const render = () => { cursor = 0; return nodes(ArticleFeedback({ articleId: 'BLOG-test' })); };
  render(); const cleanup = effects[0]();
  const button = name => render().find(node => node.type === 'button' && (node.props['aria-label'] === name || (Array.isArray(node.props.children) ? node.props.children.at(-1) : node.props.children) === name)).props;
  return { button, render, notifications, close() { cleanup(); globalThis.fetch = original; } };
}
const flushFeedback = () => new Promise(resolve => setImmediate(resolve));
test('feedback confirms only after saving and sends success/removal toasts', async () => {
  let resolveWrite, submitted;
  const host = feedbackHost(async (_url, options) => {
    if (!options?.method) return Response.json({ answer: null, csrfToken: 'token' });
    submitted = JSON.parse(options.body);
    return await new Promise(resolve => { resolveWrite = resolve; });
  });
  try {
    await flushFeedback();
    host.button('Yes').onClick();
    assert.equal(host.button('Yes').disabled, true);
    assert.equal(host.button('Yes')['aria-pressed'], false);
    assert.equal(host.notifications.length, 0);
    resolveWrite(Response.json({ answer: 'yes' })); await flushFeedback();
    assert.equal(host.button('Yes')['aria-pressed'], true);
    assert.equal(host.notifications.at(-1).kind, 'success');
    host.button('Yes').onClick();
    assert.equal(submitted.answer, null);
    resolveWrite(Response.json({ answer: null })); await flushFeedback();
    assert.equal(host.button('Yes')['aria-pressed'], false);
    assert.deepEqual(host.notifications.at(-1), { kind: 'success', message: 'Your feedback was removed.' });
    assert.equal(host.render().filter(node => node.type === 'p').length, 0);
  } finally { host.close(); }
});
test('feedback errors use toasts and preserve the previous confirmed answer', async () => {
  for (const status of [429, 503, 'network']) {
    const host = feedbackHost(async (_url, options) => {
      if (!options?.method) return Response.json({ answer: 'yes', csrfToken: 'token' });
      if (status === 'network') throw new Error('Network');
      return Response.json({ error: 'private-internal-error' }, { status });
    });
    try {
      await flushFeedback(); host.button('No').onClick(); await flushFeedback();
      assert.equal(host.button('Yes')['aria-pressed'], true);
      assert.equal(host.button('No')['aria-pressed'], false);
      assert.equal(host.notifications.at(-1).kind, 'error');
      assert.doesNotMatch(host.notifications.at(-1).message, /private-internal-error/);
    } finally { host.close(); }
  }
});
test('unavailable feedback offers retry and reports failure through a toast', async () => {
  let unavailable = true;
  const host = feedbackHost(async () => unavailable ? Response.json({}, { status: 503 }) : Response.json({ answer: null, csrfToken: 'token' }));
  try {
    await flushFeedback();
    assert.equal(host.notifications.at(-1).kind, 'error');
    assert.equal(host.button('Yes').disabled, true);
    unavailable = false;
    host.button('Try again').onClick(); await flushFeedback();
    assert.equal(host.button('Yes').disabled, false);
  } finally { host.close(); }
});


test('article sharing supports canonical Blog, Guide and News URLs and excludes review paths', () => {
  const { canonicalArticleUrl } = load('@/lib/content/sharing');
  assert.equal(canonicalArticleUrl('/blog/gaming-stress-and-finding-balance'), 'https://infirals.in/blog/gaming-stress-and-finding-balance');
  assert.equal(canonicalArticleUrl('/guides/minecraft/java-smp-server-setup'), 'https://infirals.in/guides/minecraft/java-smp-server-setup');
  assert.equal(canonicalArticleUrl('/news/esports/soul-win-bmsd-2026'), 'https://infirals.in/news/esports/soul-win-bmsd-2026');
  for (const value of ['/dev/content-c1/review/G-MC-01', 'https://evil.example/blog/post', '//evil.example', '/blog/test?token=secret', '/account/profile']) assert.equal(canonicalArticleUrl(value), null);
  const { ArticleActions } = load('@/components/content/article-actions');
  for (const path of ['/blog/test', '/guides/creator/test', '/news/esports/test']) {
    const html = renderToStaticMarkup(React.createElement(ArticleActions, { articleId: 'TEST', path, title: 'Test title' }));
    assert.match(html, /Was this article helpful/);
    assert.match(html, /Share this post/);
    assert.match(html, /Copy article link/);
    assert.match(html, /Share on LinkedIn/);
    assert.match(html, /Share on X/);
  }
  const privateHtml = renderToStaticMarkup(React.createElement(ArticleActions, { articleId: 'TEST', path: '/dev/content-c1/review/TEST', title: 'Private' }));
  assert.doesNotMatch(privateHtml, /Share on X|Share on LinkedIn/);
});
test('article copy sharing reports success only after clipboard completion and errors through toast', async () => {
  const original = Object.getOwnPropertyDescriptor(globalThis, 'navigator');
  const notices = []; let finish, copied, reject = false;
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { clipboard: { writeText(value) { copied = value; return reject ? Promise.reject(new Error('Denied')) : new Promise(resolve => { finish = resolve; }); } } } });
  const l = harness({ react: { ...React, useId: () => 'share-test', useRef: value => ({ current: value }), useState: value => [value, () => {}] }, '@/components/ui/site-toaster': { notify: { success: text => notices.push(['success', text]), error: text => notices.push(['error', text]) } } });
  const { ArticleShare } = l('@/components/content/article-share');
  function nodes(node, found = []) { if (!node || typeof node !== 'object') return found; if (Array.isArray(node)) { node.forEach(n => nodes(n, found)); return found; } found.push(node); nodes(node.props?.children, found); return found; }
  const button = nodes(ArticleShare({ title: 'Article', url: 'https://infirals.in/blog/test' })).find(node => node.type === 'button').props;
  try {
    button.onClick(); assert.equal(copied, 'https://infirals.in/blog/test'); assert.equal(notices.length, 0);
    finish(); await flushFeedback(); assert.equal(notices.at(-1)[0], 'success');
    reject = true; button.onClick(); await flushFeedback(); assert.equal(notices.at(-1)[0], 'error');
  } finally { if (original) Object.defineProperty(globalThis, 'navigator', original); else delete globalThis.navigator; }
});

test("guide cards omit dates and BMSD card displays its 18 October edition",()=>{const {ContentCardView}=load("@/components/content/catalog");const {publicContent}=load("@/lib/content/registry");for(const card of publicContent.cards("guide")){const markup=renderToStaticMarkup(React.createElement(ContentCardView,{card}));assert.doesNotMatch(markup,/<time/);}const news=renderToStaticMarkup(React.createElement(ContentCardView,{card:publicContent.cards("news")[0]}));assert.match(news,/datetime="2026-10-18"/i);assert.match(news,/18 Oct 2026/);});
test("share cards are eligible public articles only and display credits are suppressed",()=>{const {shareCardArticle}=load("@/lib/content/share-card");assert.equal(shareCardArticle("G-MC-01").kind,"Guide");assert.equal(shareCardArticle("BLOG-gaming-stress-and-finding-balance").kind,"Blog");assert.equal(shareCardArticle("UNKNOWN"),null);const {publicContent}=load("@/lib/content/registry");assert.ok(publicContent.list("guide").every(a=>a.media.every(m=>m.credit!=="INFIRALS · AI-assisted illustration")));});

test('approved share cards use public summaries and bylines with BMSD-only artwork', () => {
  const { shareCardArticle } = load('@/lib/content/share-card');
  const { publicContent } = load('@/lib/content/registry');
  for (const article of [...publicContent.list('guide'), ...publicContent.list('news')]) {
    const card = shareCardArticle(article.id);
    assert.equal(card.summary, article.summary);
    assert.equal(card.author, article.contributors.map(c => c.name).join(', '));
    assert.equal(Boolean(card.illustration), article.id === 'N-ES-BMSD-2026');
  }
  const { blogPosts } = load('@/content/blog');
  for (const post of blogPosts) {
    const card = shareCardArticle('BLOG-' + post.slug);
    assert.equal(card.summary, post.excerpt);
    assert.equal(card.author, post.author);
    assert.equal(card.illustration, null);
  }
  assert.equal(shareCardArticle('../G-MC-01'), null);
});

test('frosted Story renderer includes the BMSD scene without adding illustrations elsewhere', () => {
  const { ShareCardImage } = load('@/components/content/share-card-image');
  const { shareCardArticle } = load('@/lib/content/share-card');
  for (const id of ['G-MC-01', 'N-ES-BMSD-2026']) {
    const article = shareCardArticle(id);
    const html = renderToStaticMarkup(React.createElement(ShareCardImage, { article, cover: '/cover.png', portrait: '/author.png', logo: '/logo.svg', illustration: article.illustration ? '/scene.png' : null, story: true }));
    assert.equal(html.includes('src="/scene.png"'), id === 'N-ES-BMSD-2026');
    assert.ok(html.includes('Archivo Narrow'));
    assert.ok(html.includes('rgba(255,255,255,0.55)'));
    assert.ok(html.includes(article.author));
  }
});

for (const mode of ['download', 'native', 'cancel']) test(`story card sharing respects ${mode} behaviour`, async () => {
  const originalNavigator = Object.getOwnPropertyDescriptor(globalThis, 'navigator'), originalDocument = globalThis.document, originalFetch = globalThis.fetch;
  const downloads = [], notices = []; let shared, copied;
  Object.defineProperty(globalThis, 'navigator', { configurable: true, value: { canShare: () => mode !== 'download', clipboard: { writeText: async value => { copied = value; } }, share: async value => { if (mode === 'cancel') throw new DOMException('Cancelled', 'AbortError'); shared = value; } } });
  globalThis.document = { body: { append() {} }, createElement: () => ({ click() { downloads.push(this.href); }, remove() {} }) };
  globalThis.fetch = async () => new Response(new Uint8Array([1, 2, 3]), { headers: { 'Content-Type': 'image/png' } });
  try {
    const l = harness({ react: { ...React, useId: () => 'story-test', useRef: value => ({ current: value }), useState: value => [value, () => {}] }, '@/components/ui/site-toaster': { notify: { info: text => notices.push(text), error: text => notices.push(text) } } });
    const { ArticleShare } = l('@/components/content/article-share');
    const controls = ArticleShare({ articleId: 'G-MC-01', title: 'Article', url: 'https://infirals.in/guides/minecraft/test' }).props.children[1].props.children;
    const button = controls.find(node => node.props?.['aria-label'] === 'Share card for Instagram Stories');
    button.props.onClick(); await flushFeedback();
    if (mode === 'download') { assert.equal(downloads.length, 1); assert.match(downloads[0], /format=story&download=1/); assert.equal(copied, 'https://infirals.in/guides/minecraft/test'); assert.equal(notices.length, 1); }
    if (mode === 'native') { assert.equal(shared.files.length, 1); assert.equal(shared.files[0].type, 'image/png'); assert.equal(downloads.length, 0); }
    if (mode === 'cancel') { assert.equal(shared, undefined); assert.equal(downloads.length, 0); assert.equal(notices.length, 0); }
  } finally { if (originalNavigator) Object.defineProperty(globalThis, 'navigator', originalNavigator); else delete globalThis.navigator; globalThis.document = originalDocument; globalThis.fetch = originalFetch; }
});

test('app and website blocks render team-style public cards with safe labelled links',()=>{
 const {ArticleBlocks}=load('@/components/content/article-blocks');
 const block={id:'resources-test',type:'resources',title:'Get the app',layout:'rows',items:[{id:'app-1',name:'Example app',description:'Desktop download',logo:{src:'/article-media/logo.webp',alt:'Example app logo',caption:'',credit:''},href:'https://example.com/download',label:'Download'}]};
 const render=block=>renderToStaticMarkup(React.createElement(ArticleBlocks,{blocks:[block],context:{sources:[],related:[],kind:'guide'}}));
 const html=render(block);
 assert.match(html,/data-block="resources"/);
 assert.match(html,/data-layout="rows"/);
 assert.match(html,/class="teamCard resourceCard"/);
 assert.match(html,/href="https:\/\/example.com\/download"/);
 assert.match(html,/target="_blank"/);
 assert.match(html,/rel="noopener noreferrer"/);
 assert.match(html,/aria-label="Download: Example app"/);
 assert.match(html,/src="\/article-media\/logo.webp"/);
 assert.match(html,/Desktop download/);
 const unsafe=structuredClone(block);unsafe.items[0].href='javascript:alert(1)';unsafe.items[0].logo=null;unsafe.items[0].description='<script>bad()</script>';
 const safe=render(unsafe);
 assert.doesNotMatch(safe,/href="javascript:|<script>/);
 assert.match(safe,/class="teamInitials"/);
 assert.match(safe,/&lt;script&gt;/);
});

test('public author byline places a cropped circle beside By and name without public linked IDs',()=>{
 const {AuthorByline}=load('@/components/content/author-byline');
 const profile={name:'Author',gamertag:'Player',username:'author',accountId:'private-account-id',photo:{src:'/article-media/author.webp',alt:'Author',frames:{card:{x:25,y:75,zoom:1.5}}}};
 const html=renderToStaticMarkup(React.createElement(AuthorByline,{names:['Author (Player)'],profiles:[profile],className:'metaCard'}));
 assert.match(html,/data-author-photo="true"/);assert.match(html,/width="30" height="30"/);assert.match(html,/object-position:25% 75%/);assert.match(html,/<dt>By<\/dt><dd>/);assert.match(html,/href="\/u\/author"/);assert.doesNotMatch(html,/private-account-id/);
 const plain=renderToStaticMarkup(React.createElement(AuthorByline,{names:['Author'],profiles:[]}));assert.doesNotMatch(plain,/<img/);assert.match(plain,/data-author-photo="false"/);
});


test('all article formats share separate metadata cards and preserve their date labels',()=>{
  const {ArticleMetadata}=load('@/components/content/article-meta');
  for(const kind of ['news','blog','guide']){
    const html=renderToStaticMarkup(React.createElement(ArticleMetadata,{kind,publishedAt:'2026-10-26T12:00:00+05:30',coverageDate:'2026-10-25',updatedAt:'2026-11-04T12:00:00+05:30',names:['Vinayak (Goldbead)'],readingMinutes:8}));
    assert.equal((html.match(/class="metaCard\b/g)??[]).length,4);
    assert.match(html,kind==='news'?/Coverage date/:/Published/);
    assert.match(html,/Vinayak \(Goldbead\)/);assert.match(html,/8 min/);
    assert.match(html,/data-updated="true"/);
    assert.match(html,kind==='news'?/datetime="2026-10-25"/i:/datetime="2026-10-26"/i);
  }
});

test('editor-authored blogs keep headings and block roots on the shared reading surface',()=>{
  const previewLoad=harness({
    '@/components/blog/blog-pages':{BlogArticle:({sectionsSlot})=>React.createElement('article',null,sectionsSlot)},
    '@/components/content/pages':{ContentArticle:()=>null},
    '@/lib/admin/article-room':{articleRoomRecords:()=>[]},
    '@/lib/content/routes':{articleRenderOptions:()=>({})},
    '@/components/content/article-actions':{ArticleActions:()=>null},
    '@/components/content/article-share':{ArticleShare:()=>null},
    '@/components/content/article-blocks':{ArticleSectionContent:()=>React.createElement(React.Fragment,null,React.createElement('p',null,'Paragraph'),React.createElement('figure',{'data-block':'image'}),React.createElement('aside',{'data-block':'callout'}))},
  });
  const {PublicArticlePreview}=previewLoad('@/components/admin/article-editor/public-preview');
  const {newEditorArticle}=load('@/lib/admin/article-editor-model');
  const draft={...newEditorArticle('blog'),title:'Layout fixture',publishedAt:'2026-10-26T12:00',sections:[{id:'main',title:'Main heading',text:'',image:null,placement:'above',children:[{id:'child',title:'Child heading',text:'',image:null,placement:'above',children:[]}]}]};
  const html=renderToStaticMarkup(React.createElement(PublicArticlePreview,{draft,publishedPath:'/blog/layout-fixture',relatedCards:[]}));
  assert.match(html,/<article><h2[^>]*>Main heading<\/h2><p>Paragraph<\/p><figure data-block="image"><\/figure><aside data-block="callout"><\/aside><h3/);
  assert.doesNotMatch(html,/<article><section/);
});
