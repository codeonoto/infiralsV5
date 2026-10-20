import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

function load(name) {
  const source = readFileSync(new URL(`../src/components/dev/content-c1/${name}.ts`, import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  const fixture = { exports: {} };
  vm.runInNewContext(compiled, { exports: fixture.exports, module: fixture });
  return fixture.exports;
}
const { selectGuidePage, initialLibraryFilters, GUIDE_PAGE_SIZE } = load('guide-library-model');
const { guideHomeBriefs } = load('guide-home-briefs');
const select = (items, filters = {}) => selectGuidePage(items, { ...initialLibraryFilters, ...filters });
const ids = page => Array.from(page.items, item => item.id);
// Synthetic records exist only in this test; never shown as invented articles.
const many = Array.from({ length: 13 }, (_, i) => ({ ...guideHomeBriefs[i % 6], id: `test-${i}` }));

test('six-card pagination covers an arbitrary collection without gaps or duplicates', () => {
  assert.equal(GUIDE_PAGE_SIZE, 6);
  const pages = [0, 1, 2].map(page => select(many, { page }));
  assert.deepEqual(pages.map(page => page.items.length), [6, 6, 1]);
  assert.deepEqual(pages.flatMap(ids), many.map(item => item.id));
  assert.deepEqual(pages.map(page => [page.start, page.end, page.pageCount]), [[1, 6, 3], [7, 12, 3], [13, 13, 3]]);
});

test('page bounds clamp safely when filtering reduces the result count', () => {
  assert.equal(select(many, { page: 99 }).page, 2);
  assert.equal(select(many, { page: -1 }).page, 0);
  assert.equal(select(many, { page: NaN }).page, 0);
  assert.equal(select(many, { page: 1.9 }).page, 1);
  assert.equal(select(many, { page: 2, topic: 'Creator' }).page, 0);
});

test('search matches words across topic, focus, title and summary with case and whitespace normalized', () => {
  assert.deepEqual(ids(select(guideHomeBriefs, { query: '  MINECRAFT   backups  ' })), ['java-smp']);
  assert.deepEqual(ids(select(guideHomeBriefs, { query: 'obs audio' })), ['obs-recording']);
  assert.deepEqual(ids(select(guideHomeBriefs, { query: 'permissions' })), ['paper-plugins']);
  assert.equal(select(guideHomeBriefs, { query: '     ' }).total, 6);
});

test('topic and availability intersect before pagination', () => {
  assert.equal(select(guideHomeBriefs, { topic: 'Minecraft' }).total, 2);
  assert.deepEqual(ids(select(guideHomeBriefs, { availability: 'preview' })), ['java-smp']);
  assert.equal(select(guideHomeBriefs, { availability: 'planned' }).total, 5);
  assert.deepEqual(ids(select(guideHomeBriefs, { topic: 'Minecraft', availability: 'planned' })), ['paper-plugins']);
  const filtered = many.filter(item => item.topic === 'Minecraft');
  assert.deepEqual(ids(select(many, { topic: 'Minecraft' })), filtered.slice(0, 6).map(item => item.id));
});

test('title sorting preserves the source collection order', () => {
  const before = guideHomeBriefs.map(item => item.id);
  const expected = [...guideHomeBriefs].sort((a, b) => a.title.localeCompare(b.title, 'en')).map(item => item.id);
  assert.deepEqual(ids(select(guideHomeBriefs, { sort: 'title' })), expected);
  assert.deepEqual(guideHomeBriefs.map(item => item.id), before);
});

test('empty results and the six actual briefs have honest pagination bounds', () => {
  const empty = select(guideHomeBriefs, { query: 'does-not-exist', page: 4 });
  assert.deepEqual([empty.total, empty.page, empty.pageCount, empty.start, empty.end], [0, 0, 1, 0, 0]);
  assert.equal(empty.items.length, 0);
  const all = select(guideHomeBriefs);
  assert.deepEqual([all.total, all.pageCount, all.end], [6, 1, 6]);
});

// Exercise real component event handlers with a small hook host. This verifies
// UI wiring, not browser rendering, keyboard traversal or layout.
function libraryHost(briefs = guideHomeBriefs, props = {}) {
  const source = readFileSync(new URL('../src/components/dev/content-c1/guides-library.tsx', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  let state, focusCalls = 0;
  const fixture = { exports: {} };
  const jsx = (type, props) => ({ type, props });
  vm.runInNewContext(compiled, {
    exports: fixture.exports, module: fixture,
    require(name) {
      if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
      if (name === 'react') return {
        useState(initial) { state ??= { ...initial }; return [state, next => { state = typeof next === 'function' ? next(state) : next; }]; },
        useRef() { return { current: { focus() { focusCalls++; } } }; },
      };
      if (name === './guide-home-briefs') return { guideHomeBriefs: briefs };
      if (name === './guide-library-model') return { selectGuidePage, initialLibraryFilters };
      if (name.endsWith('.module.css')) return { __esModule: true, default: new Proxy({}, { get: (_, key) => String(key) }) };
      return new Proxy({}, { get: (_, key) => String(key) });
    },
  });
  function nodes(node, found = []) {
    if (!node || typeof node !== 'object') return found;
    if (Array.isArray(node)) { node.forEach(child => nodes(child, found)); return found; }
    found.push(node);
    nodes(node.props?.children, found);
    return found;
  }
  const render = () => nodes(fixture.exports.GuidesLibrary(props));
  return {
    find(predicate) { const result = render().find(predicate); assert.ok(result, 'expected component control'); return result; },
    items() { return render().filter(node => node.props?.brief).map(node => node.props.brief.id); },
    get state() { return state; },
    get focusCalls() { return focusCalls; },
  };
}

test('library arrows change six-card sets, focus the results and respect end states', () => {
  const host = libraryHost(many);
  const arrow = name => host.find(node => node.props?.['aria-label'] === name).props;
  assert.equal(arrow('Previous 6 guides').disabled, true);
  assert.equal(arrow('Next 6 guides').disabled, false);
  arrow('Next 6 guides').onClick();
  assert.deepEqual(host.items(), many.slice(6, 12).map(item => item.id));
  assert.equal(host.focusCalls, 1);
  arrow('Next 6 guides').onClick();
  assert.deepEqual(host.items(), ['test-12']);
  assert.equal(arrow('Next 6 guides').disabled, true);
  arrow('Previous 6 guides').onClick();
  assert.deepEqual(host.items(), many.slice(6, 12).map(item => item.id));
});

test('search, topic, availability and sort handlers reset the page and combine correctly', () => {
  const host = libraryHost(many);
  host.find(node => node.props?.['aria-label'] === 'Next 6 guides').props.onClick();
  host.find(node => node.props?.id === 'guide-search').props.onChange({ target: { value: 'obs' } });
  assert.equal(host.state.page, 0);
  assert.deepEqual(host.items(), ['test-2', 'test-8']);
  host.find(node => node.props?.['aria-label'] === 'Clear search').props.onClick();
  assert.equal(host.state.query, '');
  assert.equal(host.focusCalls, 2);
  host.find(node => node.type === 'button' && node.props.children?.[0] === 'Minecraft').props.onClick();
  assert.equal(host.state.topic, 'Minecraft');
  host.find(node => node.props?.id === 'guide-availability').props.onValueChange('planned');
  assert.deepEqual(host.items(), ['test-1', 'test-7']);
  host.find(node => node.props?.id === 'guide-sort').props.onValueChange('title');
  assert.equal(host.state.sort, 'title');
  host.find(node => node.props?.className === 'resetFilters').props.onClick();
  assert.equal(host.state.topic, 'All');
  assert.equal(host.items().length, 6);
});

test('actual six-brief UI disables both arrows and empty search can restore all cards', () => {
  const host = libraryHost();
  for (const name of ['Previous 6 guides', 'Next 6 guides']) {
    assert.equal(host.find(node => node.props?.['aria-label'] === name).props.disabled, true);
  }
  host.find(node => node.props?.id === 'guide-search').props.onChange({ target: { value: 'no-match-here' } });
  assert.deepEqual(host.items(), []);
  host.find(node => node.type === 'button' && node.props.children?.[0] === 'Clear search & filters ').props.onClick();
  assert.equal(host.items().length, 6);
});

test('Minecraft listing stays within its two briefs through search, availability and reset', () => {
  const host = libraryHost(guideHomeBriefs, { topicOnly: 'Minecraft' });
  assert.deepEqual(host.items(), ['java-smp', 'paper-plugins']);
  host.find(node => node.props?.id === 'guide-search').props.onChange({ target: { value: 'OBS' } });
  assert.deepEqual(host.items(), []);
  host.find(node => node.type === 'button' && node.props.children?.[0] === 'Clear search & filters ').props.onClick();
  assert.deepEqual(host.items(), ['java-smp', 'paper-plugins']);
  assert.equal(host.state.topic, 'Minecraft');
  host.find(node => node.props?.id === 'guide-availability').props.onValueChange('preview');
  assert.deepEqual(host.items(), ['java-smp']);
  host.find(node => node.props?.className === 'resetFilters').props.onClick();
  assert.deepEqual(host.items(), ['java-smp', 'paper-plugins']);
  assert.equal(host.state.topic, 'Minecraft');
});
