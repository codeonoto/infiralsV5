// Run in a normal React process, including when the test suite uses react-server.
import { registerHooks } from 'node:module';
import { existsSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const source = text => 'data:text/javascript,' + encodeURIComponent(text);
const css = source('export default new Proxy({}, {get:(_target,key)=>String(key)});');
const link = source(`import React from '${import.meta.resolve('react')}';export default function Link({children,...props}){return React.createElement('a',props,children)}`);
const image = source(`import React from '${import.meta.resolve('react')}';export default function Image({unoptimized:_unoptimized,priority:_priority,...props}){return React.createElement('img',props)}`);
registerHooks({
  resolve(specifier, context, next) {
    if (specifier.endsWith('.module.css')) return { url: css, shortCircuit: true };
    if (specifier === 'next/link' || specifier === 'next/image') return { url: specifier === 'next/link' ? link : image, shortCircuit: true };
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
const { emptyCompetition } = await import('../src/lib/esports/automation-model.mjs');
function record(game, id, phase, start, end = null) {
  const published = emptyCompetition(game, id, start, end); published.id = id; published.lifecycle = { phase };
  return { id, game, published, checkedAt: '2026-11-13T17:00:00Z', publishedAt: '2026-11-13T17:00:00Z' };
}
const result = {};
for (const game of ['valorant', 'cs2', 'pubg', 'codm']) {
  const competitions = [record(game, `${game}-past-source`, 'schedule-ended', '2026-01-01', '2026-01-03'), record(game, `${game}-future-source`, 'upcoming', '2026-12-01', '2026-12-03'), record(game, `${game}-current-source`, 'ongoing', '2026-11-11', '2026-11-15')];
  result[game] = {
    listing: renderToStaticMarkup(React.createElement(CompletedEventList, { events: [], game, competitions })),
    ongoing: renderToStaticMarkup(React.createElement(ScheduledEventList, { events: [], game, competitions, status: 'Ongoing' })),
    empty: renderToStaticMarkup(React.createElement(CompletedEventList, { events: [], game, competitions: [] })),
  };
}
console.log(JSON.stringify(result));
