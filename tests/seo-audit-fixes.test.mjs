import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import { indexNowKeyLocation, indexNowUrls, submitIndexNow } from '../src/lib/indexnow.mjs';

const require = createRequire(import.meta.url);
const root = path.resolve(import.meta.dirname, '..');

function loadModule(entry, overrides = {}) {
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
    const compiled = ts.transpileModule(readFileSync(file, 'utf8'), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, target: ts.ScriptTarget.ES2022 },
    }).outputText;
    vm.runInThisContext(`(function(require,module,exports,process){${compiled}\n})`, { filename: file })(
      n => load(n, path.dirname(file)), mod, mod.exports, process
    );
    return mod.exports;
  }
  return load(entry);
}

test('projectCompetitionForTab strips multi-MB statistics and scorecards on overview while keeping match counts', () => {
  const { projectCompetitionForTab } = loadModule('@/lib/esports/competition-tab-projection');
  const event = {
    version: 1,
    id: 'bmps-2026',
    game: 'bgmi',
    format: 'battle-royale',
    name: 'BMPS 2026',
    startsOn: '2026-05-06',
    endsOn: '2026-06-21',
    status: 'completed',
    organizer: 'KRAFTON India Esports',
    venue: 'India',
    prizePool: '₹4,00,00,000',
    sources: [{ url: 'https://example.com', label: 'Source', checkedAt: '2026-06-22T00:00:00Z' }],
    evidence: [{ field: 'name', quote: 'BMPS', sourceUrl: 'https://example.com' }],
    teams: [{ id: 't1', name: 'Team 1', roster: [{ id: 'p1', name: 'Player 1', role: 'IGL' }] }],
    stages: [{ id: 's1', name: 'Finals', format: 'BR', rules: [] }],
    series: [],
    brMatches: Array.from({ length: 174 }, (_, i) => ({
      id: `m-${i}`, stageId: 's1', startsAt: null, map: 'Erangel', sourceUrl: 'https://example.com',
      results: [{ teamId: 't1', placement: 1, eliminations: 10, points: 20 }],
    })),
    standings: [{ stageId: 's1', throughMatch: 174, sourceUrl: 'https://example.com', rows: [{ teamId: 't1', rank: 1, played: 18, points: 200, wins: 3, eliminations: 110 }] }],
    statistics: Array.from({ length: 500 }, (_, i) => ({
      id: `st-${i}`, teamId: 't1', playerId: 'p1', stageId: 's1', matchId: 'm-0', sourceUrl: 'https://example.com', metrics: { eliminations: 2 },
    })),
    awards: [{ title: 'MVP', recipient: 'Player 1', sourceUrl: 'https://example.com' }],
    coverage: 'complete',
    missing: [],
  };

  const overview = projectCompetitionForTab(event, undefined);
  assert.equal(overview.recordedScorecardCount, 174);
  assert.equal(overview.statistics.length, 0);
  assert.equal(overview.brMatches.length, 0);
  assert.equal(overview.evidence.length, 0);
  assert.equal(overview.standings.length, 1);
  assert.equal(overview.teams[0].roster.length, 1);

  const awards = projectCompetitionForTab(event, 'awards');
  assert.deepEqual(awards.statistics.map(({ matchId, metrics }) => [matchId, metrics.matches, metrics.eliminations]), [[null, 1, 2]]);

  const statsTab = projectCompetitionForTab(event, 'statistics');
  assert.equal(statsTab.statistics.length, 500);
  assert.equal(statsTab.recordedScorecardCount, 174);

  const matchesTab = projectCompetitionForTab(event, 'matches');
  assert.equal(matchesTab.brMatches.length, 174);
  assert.equal(matchesTab.statistics.length, 0);
});

test('contentIndexDescription provides a unique description for /news/minecraft', () => {
  const { contentIndexDescription } = loadModule('@/lib/content/index-seo');
  const allNews = contentIndexDescription('news');
  const mcNews = contentIndexDescription('news', 'minecraft');
  assert.notEqual(mcNews, allNews);
  assert.match(mcNews, /Minecraft/i);
  assert.ok(mcNews.length >= 100 && mcNews.length <= 160);
});

test('SEO helpers clamp titles and descriptions cleanly and generate SportsEvent and JobPosting JSON-LD', () => {
  const { clampSeoTitle, clampSeoDescription, jobPostingSchema, webPageSchema } = loadModule('@/lib/seo');
  const { esportsEventJsonLd, esportsSectionDescription } = loadModule('@/lib/esports/seo');

  const longTitle = 'BMIC 2026 Complete Guide: Format, Past Champions, Hype, Teams, and Global Championship Stakes';
  assert.ok(clampSeoTitle(longTitle).length <= 49);

  const longDesc = 'A very long description that exceeds one hundred and sixty characters because it keeps listing extra tournament facts, team names, day-by-day scores, map results and broadcast links without stopping early.';
  assert.ok(clampSeoDescription(longDesc).length <= 156);

  const [job, jobBreadcrumbs] = jobPostingSchema({
    slug: 'esport-managers',
    title: 'Esports Managers',
    description: 'Manage rosters and tournaments.',
    datePosted: '2026-10-15',
    employmentType: 'FULL_TIME',
  });
  assert.equal(job['@type'], 'JobPosting');
  assert.equal(job.jobLocationType, 'TELECOMMUTE');
  assert.equal(jobBreadcrumbs['@type'], 'BreadcrumbList');

  const [webPage] = webPageSchema({
    path: '/about',
    name: 'About Us | INFIRALS',
    description: 'About INFIRALS.',
    breadcrumbs: [{ label: 'Home', href: '/' }, { label: 'About Us', href: '/about' }],
  });
  assert.equal(webPage['@type'], 'WebPage');
  assert.equal(webPage.inLanguage, 'en-IN');

  const [sportEvent, eventCrumbs] = esportsEventJsonLd({
    game: 'bgmi',
    path: '/esports/bgmi/events/bmps-2026',
    name: 'BMPS 2026',
    description: 'BMPS 2026 results.',
    startsOn: '2026-05-06',
    endsOn: '2026-06-21',
    status: 'completed',
    organizer: 'KRAFTON India Esports',
    venue: 'India',
  });
  assert.equal(sportEvent['@type'], 'SportsEvent');
  assert.equal(sportEvent.sport, 'BGMI Esports');
  assert.equal(eventCrumbs['@type'], 'BreadcrumbList');
  assert.ok(esportsSectionDescription('bgmi', 'rankings').length >= 90);
});

test('proxy retires V3 legacy routes with HTTP 410 Gone and caches anonymous esports requests', async () => {
  const source = readFileSync(path.join(root, 'src', 'proxy.ts'), 'utf8');
  for (const legacyPath of ['/vault', '/arcade', '/earn', '/events', '/contact', '/apply', '/studio', '/realms/spirals-mc', '/sign-in']) {
    assert.ok(source.includes(`"${legacyPath}"`), `missing retired V3 prefix ${legacyPath}`);
  }
  assert.match(source, /status:\s*410/);
  assert.match(source, /public, s-maxage=60, stale-while-revalidate=300/);
});

test('event pages keep breadcrumbs without claiming a physical event for an unknown or online venue', () => {
  const { esportsEventJsonLd } = loadModule('@/lib/esports/seo');
  const event = {
    game: 'bgmi', path: '/esports/bgmi/events/bmps-2026', name: 'BMPS 2026',
    description: 'Tournament coverage and results.', startsOn: '2026-05-06', status: 'completed',
  };
  for (const venue of [undefined, 'To be confirmed', 'Online', 'Online - Asia', 'Unknown', 'N/A']) {
    const [page, breadcrumbs] = esportsEventJsonLd({ ...event, venue });
    assert.equal(page['@type'], 'WebPage');
    assert.equal(page.url, 'https://infirals.in/esports/bgmi/events/bmps-2026');
    assert.equal(breadcrumbs['@type'], 'BreadcrumbList');
  }
  const [physicalEvent] = esportsEventJsonLd({ ...event, venue: 'Example Arena' });
  assert.deepEqual(physicalEvent.location, { '@type': 'Place', name: 'Example Arena' });
});

test('competition snippets omit optional sentences that cannot fit', () => {
  const { competitionDescription } = loadModule('@/lib/esports/seo');
  const event = {
    name: 'BMPS 2026', game: 'bgmi', status: 'completed', startsOn: '2026-05-06', endsOn: '2026-06-21',
    organizer: 'KRAFTON India Esports, NODWIN Gaming', teams: Array(64).fill({}),
    prizePool: 'INR 40000000', standings: [{ rows: [{ rank: 1 }] }],
  };
  const description = competitionDescription(event);
  assert.match(description, /^BMPS 2026/);
  assert.match(description, /64 teams · prize pool INR 40000000\.$/);
  assert.doesNotMatch(description, /See the published\.$/);
  assert.ok(description.length <= 156);
  assert.match(competitionDescription({ ...event, teams: [], prizePool: null }), /See the published standings\.$/);
});

test('homepage identifies live xSkill and the launch page has one public URL', async () => {
  const { xSkillLaunchPath, xSkillUrl } = loadModule('@/content/site');
  const { homeMetadata, homeStructuredData, searchPageMetadata } = loadModule('@/lib/metadata');
  const { default: config } = loadModule(path.join(root, 'next.config.ts'));
  assert.match(homeMetadata.description, /CBSE and computer science notes on xSkill/);
  assert.equal(homeMetadata.alternates.canonical, 'https://infirals.in/');
  assert.equal(homeStructuredData['@graph'][0].mentions.url, xSkillUrl);
  const redirects = await config.redirects();
  assert.equal(xSkillLaunchPath, '/xskill');
  assert.ok(!redirects.some(entry => [xSkillLaunchPath, '/xskills'].includes(entry.source)));
  const { GET } = loadModule('@/app/xskills/route');
  const alias = GET(new Request('https://infirals.in/xskills'));
  assert.equal(alias.status, 308);
  assert.equal(alias.headers.get('Location'), '/xskill?');
  const taggedAlias = GET(new Request('https://infirals.in/xskills?utm_source=discord&campaign=a%20b'));
  assert.equal(taggedAlias.headers.get('Location'), '/xskill?utm_source=discord&campaign=a%20b&');
  const launchMetadata = searchPageMetadata(xSkillLaunchPath);
  assert.equal(launchMetadata.alternates.canonical, xSkillLaunchPath);
  assert.match(launchMetadata.title, /Free Study Notes, Mock Tests/);
  assert.match(launchMetadata.description, /CBSE, JEE Main and GATE/);
  assert.equal(homeMetadata.openGraph.url, homeMetadata.alternates.canonical);
});

test('the published Free Fire duplicate redirects to the complete tournament record', async () => {
  const { default: config } = loadModule(path.join(root, 'next.config.ts'));
  const { isEsportsEventAlias } = loadModule('@/lib/esports/section-navigation');
  const id = 'ffmax-free-fire-max-india-cup-2026-fall-cf60b63c';
  assert.equal(isEsportsEventAlias('ffmax', id), true);
  assert.equal(isEsportsEventAlias('bgmi', id), false);
  const redirect = (await config.redirects()).find(entry => entry.source.endsWith(`/${id}`));
  assert.deepEqual(redirect, {
    source: `/esports/free-fire-max/events/${id}`,
    destination: '/esports/free-fire-max/events/ffmic-2026-fall',
    permanent: true,
  });
});

test('IndexNow sends each changed INFIRALS URL once and reports rejection', async t => {
  const keyFile = new URL(indexNowKeyLocation).pathname.slice(1);
  const key = readFileSync(path.join(root, 'public', keyFile), 'utf8').trim();
  assert.equal(keyFile, `${key}.txt`);
  assert.throws(() => indexNowUrls(['https://example.com/events']));
  assert.throws(() => indexNowUrls(['/sign-in?redirect_url=example']));
  const request = t.mock.method(globalThis, 'fetch', async (url, options) => {
    assert.equal(url, 'https://api.indexnow.org/indexnow');
    assert.equal(options.method, 'POST');
    assert.deepEqual(JSON.parse(options.body), {
      host: 'infirals.in', key, keyLocation: indexNowKeyLocation, urlList: ['https://infirals.in/events'],
    });
    return new Response(null, { status: 202 });
  });
  assert.equal(await submitIndexNow(['/events', 'https://infirals.in/events']), 202);
  assert.equal(request.mock.callCount(), 1);
  request.mock.mockImplementation(async () => new Response(null, { status: 429 }));
  await assert.rejects(submitIndexNow(['/events']), /HTTP 429/);
});

test('completed competitions with published standings lead with the winner in search', () => {
  const { competitionSearchTitle, competitionDescription } = loadModule('@/lib/esports/seo');
  const event = {
    name: 'BMPS 2026', game: 'bgmi', status: 'completed',
    stages: [{ id: 'finals' }],
    teams: [{ id: 'champion', name: 'Example Esports' }],
    standings: [{ stageId: 'finals', rows: [{ teamId: 'champion', rank: 1, points: 162 }] }],
  };

  assert.equal(competitionSearchTitle(event), 'BMPS 2026 Results & Points Table');
  assert.equal(competitionDescription(event), 'BMPS 2026 results. Example Esports won with 162 points. See the final standings. 1 team.');
  assert.equal(competitionSearchTitle({ ...event, status: 'ongoing' }), event.name);
  assert.equal(competitionSearchTitle({ ...event, standings: [] }), event.name);
});

test('the public sitemap keeps one canonical URL per published destination', async () => {
  const article = '/guides/minecraft/java-smp-server-setup';
  const { default: sitemap } = loadModule('@/lib/search-sitemap-inventory', {
    '@/lib/content/registry': {
      publicContent: { paths: ['/guides', '/guides/minecraft', article], find: () => null },
    },
    '@/lib/content/published-workspace': { publicWorkspace: async () => ({ published: [] }) },
    '@/lib/esports/studio-server': { publicStudioSnapshot: async () => null },
    '@/lib/esports/automation-server': { publishedCompetitions: async () => [] },
    '@/lib/esports/staged-event-server': { localPilotPublications: async () => null },
    '@/lib/esports/calendar-page-data': { esportsCalendarPageData: async () => ({ entries: [] }) },
  });
  const entries = await sitemap();
  const paths = entries.map(entry => entry.url);
  assert.deepEqual(entries.find(entry => entry.url === 'https://infirals.in/')?.images,
    ['https://infirals.in/assets/brand/infirals-logo.png']);
  assert.deepEqual(entries.find(entry => entry.url === 'https://infirals.in/about')?.images,
    ['https://infirals.in/assets/team/sblock.webp']);
  for (const path of ['/', '/realms', '/esports', '/creators', '/xskill', '/guides/minecraft', article]) {
    assert.ok(paths.includes('https://infirals.in' + path), 'missing published URL ' + path);
  }
  for (const path of ['/xskills', '/minecraft', '/servers', '/esports/lineups']) {
    assert.ok(!paths.includes('https://infirals.in' + path), 'unexpected sitemap URL ' + path);
  }
  assert.ok(paths.every(url => url.startsWith('https://infirals.in/')));
  assert.equal(paths.length, new Set(paths).size);
});

test('INFIRALS identifies its founder and preferred About portrait consistently', () => {
  const { aboutPrimaryImage, founderStructuredData, homeStructuredData, organizationId } = loadModule('@/lib/metadata');
  const organization = homeStructuredData['@graph'].find(node => node['@type'] === 'Organization');
  assert.equal(organization.founder['@id'], founderStructuredData['@id']);
  assert.equal(founderStructuredData.worksFor['@id'], organizationId);
  assert.equal(founderStructuredData.name, 'Deepanshu Sahu');
  assert.equal(founderStructuredData.alternateName, 'SBlockGamer');
  assert.equal(founderStructuredData.image, 'https://infirals.in' + aboutPrimaryImage.url);
  assert.ok(existsSync(path.join(root, 'public', aboutPrimaryImage.url)));
});

test('homepage metadata agrees on the preferred image and navigation exposes only published categories', () => {
  const { homeMetadata, homePrimaryImage, homeStructuredData, siteUrl } = loadModule('@/lib/metadata');
  const { publicNavbarLinks } = loadModule('@/components/navigation/public-navbar-model');
  const homepage = homeStructuredData['@graph'].find(node => node['@type'] === 'WebPage');
  assert.equal(homepage.url, homeMetadata.alternates.canonical);
  assert.equal(homepage.primaryImageOfPage.url, siteUrl + homePrimaryImage.url);
  assert.equal(homeMetadata.openGraph.images[0].url, homePrimaryImage.url);
  assert.equal(homeMetadata.twitter.images[0].url, homePrimaryImage.url);
  assert.ok(existsSync(path.join(root, 'public', homePrimaryImage.url)));

  const available = publicNavbarLinks({ guides: true, news: true, minecraftGuides: true });
  const links = available.groups[1].items;
  assert.ok(links.some(link => link.label === 'Gaming News' && link.href === '/news'));
  assert.ok(links.some(link => link.label === 'Minecraft Guides' && link.href === '/guides/minecraft'));
  assert.ok(available.mobile.flat().some(link => link.href === '/guides/minecraft'));
  assert.ok(!publicNavbarLinks({ guides: true, news: false }).groups[1].items.some(link => link.href === '/guides/minecraft'));
});

test('sitemap groups cover canonical page URLs and retain escaped dates and images', () => {
  const { sitemapGroup, sitemapIndexXml, pageSitemapXml } = loadModule('@/lib/search-sitemap-xml');
  const origin = 'https://infirals.in';
  const paths = ['/', '/about', '/guides/minecraft', '/esports/bgmi/events/bmps-2026', '/news/games/post', '/blog/'];
  assert.deepEqual(paths.map(path => sitemapGroup(origin + path)), ['pages', 'pages', 'guides', 'esports', 'news-archive', 'blog']);
  assert.match(sitemapIndexXml([origin + '/sitemap-pages.xml']), /<sitemapindex [^>]+>\n  <sitemap><loc>https:\/\/infirals\.in\/sitemap-pages\.xml<\/loc>/);
  const xml = pageSitemapXml([{ url: origin + '/?a=1&b=2', lastModified: new Date('2026-12-11'), images: [origin + '/assets/logo.png'] }]);
  assert.match(xml, /<loc>https:\/\/infirals\.in\/\?a=1&amp;b=2<\/loc>/);
  assert.match(xml, /<lastmod>2026-12-11T00:00:00.000Z<\/lastmod>/);
  assert.match(xml, /<image:loc>https:\/\/infirals\.in\/assets\/logo\.png<\/image:loc>/);
});

test('the news sitemap uses publication time and escapes headlines', () => {
  const { freshNews, newsSitemapXml } = loadModule('@/lib/search-sitemap-xml');
  const now = Date.parse('2026-12-11T12:00:00Z');
  const entry = { url: 'https://infirals.in/news/games/example', title: 'A & B < launch' };
  const fresh = freshNews([
    { ...entry, publishedAt: '2026-12-10T18:00:00+05:30' },
    { ...entry, publishedAt: '2026-12-09T11:59:59Z' },
    { ...entry, publishedAt: '2026-12-11T12:00:01Z' },
    { ...entry, publishedAt: 'invalid' },
  ], now);
  assert.equal(fresh.length, 1);
  const xml = newsSitemapXml(fresh);
  assert.match(xml, /<news:publication_date>2026-12-10T12:30:00.000Z<\/news:publication_date>/);
  assert.match(xml, /<news:title>A &amp; B &lt; launch<\/news:title>/);
});

test('sitemap readers accept old flat maps and resolve index children on the fetch host', async () => {
  const { readSitemapUrls } = await import('../scripts/seo/read-sitemap.mjs');
  const origin = 'https://infirals.in';
  const base = 'http://localhost:3114';
  const pages = '<urlset><url><loc>https://infirals.in/</loc><image:image><image:loc>https://infirals.in/logo.png</image:loc></image:image></url></urlset>';
  const flat = await readSitemapUrls(base, { origin, request: async () => new Response(pages) });
  assert.deepEqual([...flat], [origin + '/']);

  const requestUrls = [];
  const index = '<sitemapindex><sitemap><loc>https://infirals.in/sitemap-pages.xml</loc></sitemap></sitemapindex>';
  const request = async url => {
    requestUrls.push(url);
    return new Response(url.endsWith('/sitemap.xml') ? index : pages);
  };
  const indexed = await readSitemapUrls(base, { request, origin });
  assert.deepEqual(requestUrls, [base + '/sitemap.xml', base + '/sitemap-pages.xml']);
  assert.deepEqual([...indexed], [...flat]);
  await assert.rejects(readSitemapUrls(base, { origin, request: async () => new Response(index.replace('infirals.in', 'example.org')) }), /Unexpected sitemap host/);
});

test('the index advertises the news sitemap only when it contains fresh public articles', async () => {
  const publicationTime = new Date(Date.now() - 3_600_000).toISOString();
  const oldTime = new Date(Date.now() - 72 * 3_600_000).toISOString();
  const old = { path: '/news/games/old', title: 'An old story', publishedAt: oldTime };
  const fresh = { path: '/news/games/new', title: 'A new story', publishedAt: publicationTime };
  const overrides = {
    '@/lib/metadata': { siteUrl: 'https://infirals.in' },
    '@/lib/search-sitemap-inventory': {},
    '@/lib/content/published-workspace': { publicWorkspace: async () => ({ published: [] }) },
    '@/lib/content/published-metadata': {},
  };
  const loadNews = articles => loadModule('@/lib/search-sitemap', {
    ...overrides,
    '@/lib/content/registry': { publicContent: { list: () => articles } },
  });
  const active = loadNews([old, fresh]);
  const index = await (await active.sitemapIndexResponse()).text();
  assert.match(index, /\/sitemap-news\.xml/);
  const xml = await (await active.newsSitemapResponse()).text();
  assert.match(xml, /\/news\/games\/new/);
  assert.doesNotMatch(xml, /\/news\/games\/old/);

  const inactive = loadNews([old]);
  const emptyIndex = await (await inactive.sitemapIndexResponse()).text();
  assert.doesNotMatch(emptyIndex, /\/sitemap-news\.xml/);
  assert.match(emptyIndex, /\/sitemap-news-archive\.xml/);
});
