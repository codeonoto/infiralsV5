// Run in a normal React process, including when the test suite uses react-server.
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import React from 'react';
import 'react/jsx-runtime';
import 'react/jsx-dev-runtime';
import 'react-dom';
import { renderToStaticMarkup } from 'react-dom/server';
const source = text => 'data:text/javascript,' + encodeURIComponent(text);
const css = source('export default new Proxy({}, {get:(_target,key)=>String(key)});');
const link = source(`import React from '${import.meta.resolve('react')}';export default function Link({children,...props}){return React.createElement('a',props,children)}`);
const image = source(`import React from '${import.meta.resolve('react')}';export default function Image({unoptimized:_unoptimized,priority:_priority,...props}){return React.createElement('img',props)}`);
const navigation = source("export const usePathname = () => '/esports';");
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.endsWith('.module.css')) return { url: css, shortCircuit: true };
    if (specifier === 'next/link' || specifier === 'next/image') return { url: specifier === 'next/link' ? link : image, shortCircuit: true };
    if (specifier === 'next/navigation') return { url: navigation, shortCircuit: true };
    let candidate;
    if (specifier.startsWith('@/')) candidate = new URL('../src/' + specifier.slice(2), import.meta.url);
    else if (specifier.startsWith('.') && context.parentURL?.startsWith('file:')) candidate = new URL(specifier, context.parentURL);
    if (candidate) for (const extension of ['', '.ts', '.tsx']) if (existsSync(fileURLToPath(candidate) + extension)) return next(candidate.href + extension, context);
    return next(specifier, context);
  },
  load(url, context, next) {
    if (url.startsWith('file:') && /\.tsx?$/.test(url)) return { format: 'module', shortCircuit: true, source: "import * as __listingReact from 'react';\n" + ts.transpileModule(readFileSync(fileURLToPath(url), 'utf8'), { compilerOptions: { module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.React, jsxFactory: '__listingReact.createElement', jsxFragmentFactory: '__listingReact.Fragment', target: ts.ScriptTarget.ES2022 } }).outputText };
    return next(url, context);
  },
});
const { CompletedEventList, ScheduledEventList } = await import('../src/components/esports/completed-event-list.tsx');
const { esportsRouteData } = await import('../src/lib/esports/page-projection.ts');
const { emptyCompetition } = await import('../src/lib/esports/automation-model.mjs');
function record(game, id, phase, start, end = null) {
  const published = emptyCompetition(game, id, start, end); published.id = id; published.lifecycle = { phase };
  return { id, game, published, checkedAt: '2026-11-13T17:00:00Z', publishedAt: '2026-11-13T17:00:00Z' };
}
const result = {};
const {CompetitionBanner,CompetitionStandings,CompetitionSeriesList}=await import('../src/components/esports/competition-presentation.tsx');
const {CompetitionLiveFeed}=await import('../src/components/esports/competition-live-feed.tsx');
const br=emptyCompetition('bgmi','Theme fixture','2026-11-01','2026-11-30');
br.id='test-theme';br.prizePool='INR 7500000';br.lifecycle={phase:'ongoing',stageId:'stage'};
br.teams=[{id:'a',name:'Fixture Alpha',roster:[]},{id:'b',name:'Fixture Beta',roster:[]}];
br.stages=[{id:'stage',name:'Fixture final',format:'battle-royale',rules:[]}];
br.standings=[{stageId:'stage',throughMatch:null,rows:[{rank:1,teamId:'a',played:null,wins:null,eliminations:null,placementPoints:null,points:10},{rank:2,teamId:'b',played:1,wins:0,eliminations:0,placementPoints:0,points:0}]}];
const tactical={...br,game:'cs2',format:'tactical',standings:[],series:[{id:'series',stageId:'stage',teamIds:['a','b'],bestOf:3,score:[2,1],status:'completed',startsAt:'2026-11-13T09:00:00Z',maps:[{id:'map',name:'Fixture map',mode:null,score:[13,11],winnerId:'a'}],sourceUrl:'https://example.com/fixture'}]};
result.theme={banner:renderToStaticMarkup(React.createElement(CompetitionBanner,{event:br,checkedAt:'2026-11-13T17:00:00Z'})),standings:renderToStaticMarkup(React.createElement(CompetitionStandings,{event:br,board:br.standings[0]})),series:renderToStaticMarkup(React.createElement(CompetitionSeriesList,{event:tactical})),feed:renderToStaticMarkup(React.createElement(CompetitionLiveFeed,{record:{published:tactical,checkedAt:'2026-11-13T17:00:00Z'},now:Date.parse('2026-11-13T17:01:00Z')}))};
function renderPodium(phase, smashChampionTeamId, officialOrder) {
  const fixture = record('bgmi', 'podium-fixture', phase, '2026-10-01', '2026-10-03');
  const teams = ['Points Leader', 'Points Runner-Up', 'Points Third', 'Smash Team'].map((name, index) => ({ id: `team-${index}`, name }));
  fixture.published = { ...fixture.published, teams, stages: br.stages, smashChampionTeamId,
    podium: officialOrder?.map((teamId, index) => ({ teamId, rank: index + 1 })),
    standings: [{ stageId: 'stage', rows: teams.map((team, index) => ({ teamId: team.id, rank: index + 1, points: 95 - 5 * index })) }] };
  const data = esportsRouteData({ events: [], competitions: [fixture] }, 'bgmi', 'past');
  return renderToStaticMarkup(React.createElement(CompletedEventList, { events: [], game: 'bgmi', competitions: data.competitions }));
}
result.podium = {
  regular: renderPodium('completed'),
  smash: renderPodium('completed', 'team-3'),
  verified: renderPodium('completed', 'team-3', ['team-3', 'team-1', 'team-2']),
  pending: renderPodium('schedule-ended', 'team-3'),
};
for (const game of ['valorant', 'cs2', 'pubg', 'codm']) {
  const competitions = [record(game, `${game}-past-source`, 'schedule-ended', '2026-01-01', '2026-01-03'), record(game, `${game}-future-source`, 'upcoming', '2026-12-01', '2026-12-03'), record(game, `${game}-current-source`, 'ongoing', '2026-11-11', '2026-11-15')];
  result[game] = {
    listing: renderToStaticMarkup(React.createElement(CompletedEventList, { events: [], game, competitions })),
    ongoing: renderToStaticMarkup(React.createElement(ScheduledEventList, { events: [], game, competitions, status: 'Ongoing' })),
    empty: renderToStaticMarkup(React.createElement(CompletedEventList, { events: [], game, competitions: [] })),
  };
}
console.log(JSON.stringify(result));
