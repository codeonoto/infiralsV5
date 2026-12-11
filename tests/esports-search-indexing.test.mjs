import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');

function loadModule(entry, overrides) {
  const cache = new Map();
  function load(name, parent = root) {
    if (Object.hasOwn(overrides, name)) return overrides[name];
    if (name === 'server-only') return {};
    if (!name.startsWith('.') && !name.startsWith('@/') && !path.isAbsolute(name)) return require(name);
    let file = name.startsWith('@/') ? path.join(root, 'src', name.slice(2)) : path.resolve(parent, name);
    if (!existsSync(file)) file += existsSync(file + '.ts') ? '.ts' : '.tsx';
    if (file.endsWith('.mjs')) return require(file);
    if (cache.has(file)) return cache.get(file).exports;
    const mod = { exports: {} }; cache.set(file, mod);
    const compiled = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, target: ts.ScriptTarget.ES2022 } }).outputText;
    vm.runInThisContext(`(function(require,module,exports,process){${compiled}\n})`, { filename: file })(n => load(n, path.dirname(file)), mod, mod.exports, process);
    return mod.exports;
  }
  return load(entry);
}

const studioRows = [
  { id:'live', published:{ status:'ongoing', event:{ id:'live', game:'bgmi', name:'Live' } }, publishedAt:'2026-11-20' },
  { id:'finished', published:{ status:'completed', event:{ id:'finished', game:'bgmi', name:'Finished' } }, publishedAt:'2026-11-20' },
  { id:'published', published:{ status:'ongoing', event:{ id:'published', game:'bgmi', name:'Also in automation' } }, publishedAt:'2026-11-20' },
];
const snapshot = {
  rankings: [{ id: 'bgmi-teams', game: 'bgmi', kind: 'teams', rows: [{ id: 't1', rank: 1, name: 'Team One', team: 'Team One', points: 100, metrics: [] }] }],
  newsroom: {
    version: 1,
    categories: [],
    gallery: [],
    posts: [{ id: 'bgmi-news-1', published: { game: 'bgmi', title: 'BGMI update' }, publishedAt: '2026-11-20T00:00:00Z' }],
  },
  published: studioRows,
  catalog: [
    { id: 'archive', slug: 'archive', game: 'bgmi', name: 'Archive' },
    { id: 'announced', slug: 'announced', game: 'bgmi', scheduled: { id: 'announced', name: 'Announced', status: 'Upcoming' } },
    { id: 'deleted', slug: 'deleted', game: 'bgmi', name: 'Deleted' },
  ],
  deleted: ['deleted'],
};
const competitions = [
  { id: 'published', game: 'bgmi', publishedAt: '2026-11-20T05:30:00Z', checkedAt: '2026-11-20T00:00:00Z', published: { game: 'bgmi', name: 'Published Cup', organizer: 'INFIRALS', status: 'completed', teams: [], stages: [], series: [], brMatches: [] } },
  { id: 'replaced', game: 'bgmi', checkedAt: '2026-11-20T00:00:00Z', published: { game: 'bgmi', name: 'Replaced Cup', status: 'completed', supersededBy: 'published', teams: [], stages: [], series: [], brMatches: [] } },
];
const mocks = {
  'next/navigation': { notFound(){ throw Error('NEXT_404'); }, permanentRedirect(){ throw Error('NEXT_REDIRECT'); } },
  '@/components/esports/esports-workspace': {},
  '@/components/esports/competition-record': {},
  '@/components/esports/competition-archive-summary': {},
  '@/lib/esports/page-data': {
    esportsPageData: async ({ game }) => ({
      preview: true,
      data: {
        events: [],
        standings: [],
        archive: [],
        competitions: competitions.filter(row => row.game === game && !row.published.supersededBy),
        rankings: snapshot.rankings.filter(board => board.game === game),
        scheduledEvents: game === 'bgmi' ? [{ id: 'live', game: 'bgmi', name: 'Live', status: 'Ongoing' }] : [],
        news: { bgmi: [{ id: 'bgmi-news-1', title: 'BGMI update' }] },
      },
    }),
  },
  '@/lib/esports/completed-event-page': { completedEventRecord:async id => {
    const row = snapshot.catalog.find(event => event.slug === id && !event.scheduled);
    if (!row) throw Error('NEXT_404');
    return row;
  } },
  '@/lib/esports/live-status': { eventDetailSection:event => `${event.status === 'Ongoing' ? 'ongoing' : 'events'}/${event.id}` },
  '@/lib/esports/automation-server': {
    publishedCompetitions:async () => competitions,
    competitionRecordWithMedia:async (id, game) => competitions.find(row => row.id === id && row.game === game) ?? null,
  },
  '@/lib/esports/studio-server': {
    publicStudioSnapshot:async () => snapshot,
    publicStudioEvent:async id => ({
      catalog:snapshot.catalog.find(row => row.id === id),
      published:studioRows.find(row => row.id === id),
      deleted:snapshot.deleted.includes(id),
    }),
  },
  '@/lib/esports/staged-event-server': {
    stagedEvent:async () => null,
    localPilotRepository:() => null,
    localPilotPublications:async () => ({ids:new Set(),records:[]}),
  },
  '@/lib/esports/studio-model': {
    projectStudioEvent:document => document.event,
    studioScheduled:document => ({ ...document.event, status:document.status === 'ongoing' ? 'Ongoing' : 'Upcoming' }),
  },
  '@/lib/metadata': { siteUrl:'https://infirals.in', homePrimaryImage:{url:'/assets/brand/infirals-logo.png'}, aboutPrimaryImage:{url:'/assets/team/sblock.webp'}, shareImage:'/assets/brand/infirals-share.png', pageMetadata:(title,description,canonical,image) => ({ title,description,alternates:{canonical},openGraph:{images:[image]} }) },
  '@/lib/content/published-workspace': { publicWorkspace:async () => ({ published:[] }) },
  '@/lib/content/published-metadata': {},
  '@/components/esports/esports-lineups': { EsportsLineups:() => null },
  '@/components/esports/esports-match-calendar': { EsportsMatchCalendar:() => null },
  '@/lib/esports/calendar-page-data': { esportsCalendarPageData:async game => ({ entries:!game || game === 'bgmi' ? [{game:'bgmi'}] : [] }) },
  '@/content/blog': { blogPosts:[] },
  '@/content/careers': { careerRoles:[] },
  '@/content/search': { searchPages:[] },
  '@/content/site': { primaryNavigation:[] },
  '@/lib/content/registry': { publicContent:{ paths:[] } },
};

test('public game and published event metadata permit indexing; empty shells and previews do not', async () => {
  const { generateMetadata } = loadModule('@/app/esports/(workspace)/[game]/[[...segments]]/page', mocks);
  const metadata = (segments, game = 'bgmi') => generateMetadata({ params:Promise.resolve({ game,segments }) });
  for (const segments of [[], ['events'], ['ongoing'], ['rankings'], ['news'], ['calendar'], ['events','published'], ['events','finished'], ['events','archive'], ['events','announced'], ['ongoing','live']]) {
    const result = await metadata(segments);
    assert.equal(result.robots.index, true, segments.join('/'));
    assert.equal(result.robots.follow, true, segments.join('/'));
    assert.equal(result.alternates.canonical, ['/esports/bgmi', ...segments].join('/'));
  }
  const publishedMeta = await metadata(['events', 'published']);
  assert.match(publishedMeta.description, /Published Cup/);
  assert.match(publishedMeta.description, /INFIRALS/);
  assert.match(publishedMeta.openGraph.images[0].url, /^\/share\/esports\/bgmi\/published\?v=/);
  assert.match((await metadata(['events','archive'])).openGraph.images[0].url, /^\/share\/esports\/bgmi\/archive$/);
  assert.equal((await metadata(['lineups'], 'bgmi')).robots.index, false);
  assert.equal((await metadata(['lineups'], 'valorant')).robots.index, false);
  assert.equal((await metadata(['news'], 'pubg-mobile')).robots.index, false);
  assert.equal((await metadata(['rankings'], 'valorant')).robots.index, false);
  assert.equal((await metadata(['ongoing'], 'valorant')).robots.index, false);
  assert.equal((await metadata(['calendar'], 'valorant')).robots.index, false);
  assert.equal((await metadata(['events','preview'])).robots.index, false);
  assert.equal((await metadata(['matches','preview'], 'valorant')).robots.index, false);
  assert.equal((await metadata(['events','replaced'])).robots.index, false);
  assert.equal((await metadata([], 'invalid')).robots.index, false);
  await assert.rejects(metadata(['events','deleted']), /NEXT_404/);
  await assert.rejects(metadata(['events','missing']), /NEXT_404/);
});

test('sitemap includes populated public sections and published event routes, excluding empty shells and deleted records', async () => {
  const sitemap = await loadModule('@/lib/search-sitemap-inventory', mocks).default();
  const urls = new Set(sitemap.map(item => item.url));
  for (const path of ['/esports/calendar','/esports/bgmi/calendar','/esports/bgmi','/esports/bgmi/events','/esports/bgmi/ongoing','/esports/bgmi/rankings','/esports/bgmi/news','/esports/bgmi/ongoing/live','/esports/bgmi/events/finished','/esports/bgmi/events/archive','/esports/bgmi/events/announced','/esports/bgmi/events/published']) {
    assert.ok(urls.has(`https://infirals.in${path}`), path);
  }
  for (const path of ['/esports/valorant/calendar','/esports/bgmi/lineups','/esports/valorant/lineups','/esports/pubg-mobile/news','/esports/valorant/rankings','/esports/valorant/ongoing','/esports/bgmi/events/deleted','/esports/bgmi/events/replaced','/esports/bgmi/events/preview','/esports/bgmi/ongoing/published']) {
    assert.ok(!urls.has(`https://infirals.in${path}`), path);
  }
  assert.equal(urls.size, sitemap.length);
});

test('shared registry blocks legacy sitemap entries for events in Trash or restored as drafts', async () => {
  const { default: sitemap } = loadModule('@/lib/search-sitemap-inventory', {
    ...mocks,
    '@/lib/esports/staged-event-server': {
      localPilotPublications:async () => ({ids:new Set(['archive','live','published']),records:[competitions[0]]}),
    },
  });
  const urls = new Set((await sitemap()).map(item => item.url));
  assert.ok(!urls.has('https://infirals.in/esports/bgmi/events/archive'));
  assert.ok(!urls.has('https://infirals.in/esports/bgmi/ongoing/live'));
  assert.ok(urls.has('https://infirals.in/esports/bgmi/events/published'));
});

test('sitemap keeps public pages available when the shared registry cannot verify legacy event visibility', async () => {
  const { default: sitemap } = loadModule('@/lib/search-sitemap-inventory', {
    ...mocks,
    '@/lib/esports/staged-event-server': {
      localPilotPublications:async () => { throw Error('fixture database timeout'); },
    },
  });
  const urls = new Set((await sitemap()).map(item => item.url));
  assert.ok(urls.has('https://infirals.in/about'));
  assert.ok(!urls.has('https://infirals.in/esports/bgmi/events/archive'));
  assert.ok(!urls.has('https://infirals.in/esports/bgmi/ongoing/live'));
});

test('the sitemap discovers shared publications when the legacy listing fails', async () => {
  const record = { ...competitions[0], canonicalPath: '/esports/bgmi/events/shared-cup' };
  const { default: sitemap } = loadModule('@/lib/search-sitemap-inventory', {
    ...mocks,
    '@/lib/esports/automation-server': { publishedCompetitions:async () => [] },
    '@/lib/esports/staged-event-server': {
      localPilotPublications:async () => ({ids:new Set(['published']),records:[record]}),
    },
  });
  const pages = await sitemap();
  assert.equal(pages.find(entry => entry.url.endsWith('/shared-cup'))?.lastModified, record.publishedAt);
  assert.ok(!pages.some(entry => entry.url.endsWith('/events/published')));
});

test('a dated tournament with sources stays eligible while its result is unverified', () => {
  const { competitionIndexable } = loadModule('@/lib/esports/seo', mocks);
  const archive = { status: 'unverified', startsOn: '2026-02-20', sources: [{ url: 'https://example.com/tournament' }] };
  assert.equal(competitionIndexable(archive), true);
  assert.equal(competitionIndexable({ ...archive, sources: [] }), false);
  assert.equal(competitionIndexable({ ...archive, supersededBy: 'replacement' }), false);
});
