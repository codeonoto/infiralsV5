import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import sharp from 'sharp';
import { editorialLoader } from '../scripts/content-c3-review.mjs';
const require = createRequire(import.meta.url), load = editorialLoader();
function component(file, overrides = {}, globals = {}) {
  const mod = { exports: {} };
  const compiled = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true, target: ts.ScriptTarget.ES2022 } }).outputText;
  vm.runInNewContext(compiled, { ...globals, exports: mod.exports, module: mod, require(name) {
    if (Object.hasOwn(overrides, name)) return overrides[name];
    if (name.endsWith('.css')) return { __esModule: true, default: new Proxy({}, { get: (_, key) => String(key) }) };
    if (name.startsWith('@phosphor-icons/')) return new Proxy({}, { get: (_, key) => String(key) });
    return require(name);
  } });
  return mod.exports;
}
function nodes(node, found = []) {
  if (!node || typeof node !== 'object') return found;
  if (Array.isArray(node)) { node.forEach(child => nodes(child, found)); return found; }
  found.push(node); nodes(node.props?.children, found); return found;
}
function codeHost(clipboard) {
  let state;
  const { CodeBlock } = component('src/components/content/code-block.tsx', { react: { useState(initial) { state ??= initial; return [state, next => { state = next; }]; } } }, { navigator: { clipboard } });
  const text = "line one\n<&> line two\n";
  const render = () => nodes(CodeBlock({ text, caption: 'An exact multiline command', language: 'text' }));
  const find = predicate => { const node = render().find(predicate); assert.ok(node); return node.props; };
  return { text, button: () => find(n => n.type === 'button'), status: () => find(n => n.props?.role === 'status'), code: () => find(n => n.type === 'code') };
}
test('copy preserves exact multiline content and reports success only after clipboard write resolves', async () => {
  let written, finish;
  const host = codeHost({ writeText(text) { written = text; return new Promise(resolve => { finish = resolve; }); } });
  const pending = host.button().onClick();
  assert.equal(written, host.text); assert.equal(host.code().children, host.text);
  assert.equal(host.button().disabled, true); assert.equal(host.status().children, '');
  finish(); await pending;
  assert.equal(host.button().disabled, false); assert.equal(host.status().children, 'Copied to clipboard.');
});
test('clipboard denial and unavailable API show recovery text without claiming a successful copy', async () => {
  for (const clipboard of [undefined, { async writeText() { throw new Error('Denied'); } }]) {
    const host = codeHost(clipboard); await host.button().onClick();
    assert.equal(host.status().children, "Couldn't copy. Select the code and copy it.");
    assert.equal(host.button().disabled, false);
  }
});
test('India date formatting handles UTC day rollover and never fabricates invalid dates', () => {
  const { formatContentDate, formatContentDateTime } = load('@/lib/content/format');
  assert.equal(formatContentDate('2026-10-19'), '19 Oct 2026');
  assert.equal(formatContentDateTime('2026-10-19T20:00:00Z'), '20 Oct 2026 · 1:30 am IST');
  assert.equal(formatContentDateTime('not a date'), 'Date unavailable');
});
test('team names emphasize exact aliases without images or partial-word matches', () => {
  const { TeamText } = component('src/components/content/team-text.tsx', {
    '@/content/editorial/team-logos': load('@/content/editorial/team-logos'),
    'next/image': { __esModule: true, default: props => React.createElement('img', { src: props.src, alt: props.alt, width: props.width, height: props.height }) },
  });
  const text = 'SOUL, OR and iQOO 8BIT; ordinary ORder remains plain.';
  const markup = renderToStaticMarkup(React.createElement(TeamText, { text, enabled: true }));
  assert.equal((markup.match(/<strong/g) || []).length, 3);
  assert.doesNotMatch(markup, /<img|artwork\/team-/);
  assert.match(markup, /ordinary ORder remains plain/);
  const publicMarkup = renderToStaticMarkup(React.createElement(TeamText, { text }));
  assert.doesNotMatch(publicMarkup, /<img|\/dev\//);
});
test('owner assignments include both esports guides without inventing human reviews', () => {
  const { assignedContributors } = load('@/content/editorial/assignments');
  assert.equal(assignedContributors('G-MC-01')[0].name, 'Deepanshu Sahu (SBlock)');
  assert.equal(assignedContributors('G-CR-02')[0].role, 'assigned contributor');
  assert.equal(assignedContributors('N-ES-BMSD-2026')[0].name, 'Priyanshu Sahu (BEASTwyy)');
  assert.equal(assignedContributors('G-ES-01')[0].name, 'Deepanshu Sahu (SBlock)');
  assert.equal(assignedContributors('G-ES-02')[0].name, 'Deepanshu Sahu (SBlock)');
  assert.ok(load('@/content/editorial/records').draftContentRecords.every(record => record.contributors.length === 0 && record.release === null));
});
test('all 16 sourced team marks remain unavailable outside development plus loopback', async () => {
  const { teamLogos } = load('@/content/editorial/team-logos');
  const { GET } = load('@/app/dev/content-c1/artwork/[asset]/route');
  const provenance = JSON.parse(readFileSync('docs/content/evidence/editorial-polish/team-logo-sources.json', 'utf8'));
  assert.equal(teamLogos.length, 16); assert.equal(provenance.logos.length, 16);
  const previous = process.env.NODE_ENV;
  try {
    for (const team of teamLogos) {
      const metadata = await sharp('assets/content/team-logos/' + team.id + '.webp').metadata();
      assert.equal(metadata.format, 'webp'); assert.ok(metadata.width >= 31 && metadata.width <= 96);
      for (const [mode, host, status] of [['development', 'localhost:3003', 200], ['development', 'infirals.in', 404], ['development', 'localhost.attacker.example', 404], ['production', 'localhost:3002', 404], ['test', 'localhost:3003', 404]]) {
        process.env.NODE_ENV = mode;
        const response = await GET(new Request('http://localhost/dev/content-c1/artwork/team-' + team.id, { headers: { host } }), { params: Promise.resolve({ asset: 'team-' + team.id }) });
        assert.equal(response.status, status); assert.match(response.headers.get('cache-control'), /private, no-store/);
        if (status === 404) assert.equal((await response.arrayBuffer()).byteLength, 0);
      }
    }
  } finally { if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous; }
});


test('Instagram teaser makes no iframe until an explicit click and keeps its original source link', () => {
  let state;
  const { InstagramVideo } = component('src/components/content/instagram-video.tsx', { react: { useState(initial) { state ??= initial; return [state, next => { state = next; }]; } } });
  const render = () => nodes(InstagramVideo());
  assert.equal(render().filter(node => node.type === 'iframe').length, 0);
  const button = render().find(node => node.type === 'button');
  assert.ok(button); button.props.onClick();
  const iframe = render().find(node => node.type === 'iframe');
  assert.equal(iframe.props.src, 'https://www.instagram.com/p/DerTjuwDIyH/embed/');
  assert.equal(iframe.props.referrerPolicy, 'no-referrer');
  assert.equal(iframe.props.title, 'KRAFTON India Esports: BMIC 2026 teaser');
  assert.ok(render().some(node => node.type === 'a' && node.props.href === 'https://www.instagram.com/p/DerTjuwDIyH/'));
});
test('new news-media exports remain private and unlisted originals cannot be requested', async () => {
  const { newsMediaAssets } = load('@/content/editorial/news-media');
  const { GET } = load('@/app/dev/content-c1/artwork/[asset]/route');
  const previous = process.env.NODE_ENV;
  try {
    for (const media of newsMediaAssets) {
      const metadata = await sharp('assets/content/news-media/' + media.file).metadata();
      assert.equal(metadata.width, media.width); assert.equal(metadata.height, media.height);
      for (const [mode, host, status] of [['development', 'localhost:3003', 200], ['development', 'infirals.in', 404], ['production', 'localhost:3002', 404]]) {
        process.env.NODE_ENV = mode;
        const response = await GET(new Request('http://localhost/dev/content-c1/artwork/' + media.asset, { headers: { host } }), { params: Promise.resolve({ asset: media.asset }) });
        assert.equal(response.status, status); assert.match(response.headers.get('cache-control'), /private, no-store/);
        if (status === 404) assert.equal((await response.arrayBuffer()).byteLength, 0);
      }
    }
    process.env.NODE_ENV = 'development';
    for (const asset of ['bmic-lineup-v1-original.png', '../news-bmsd-standings']) {
      const response = await GET(new Request('http://localhost/dev/content-c1/artwork/test', { headers: { host: 'localhost:3003' } }), { params: Promise.resolve({ asset }) });
      assert.equal(response.status, 404);
    }
  } finally { if (previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous; }
});
