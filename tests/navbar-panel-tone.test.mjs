import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

// Run the actual hook with a tiny layout-effect host. No browser or providers.
const source = readFileSync(new URL('../src/components/accounts/use-navbar-panel-tone.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;

function createHost() {
  const ref = { current: null };
  let dependencies, pending, cleanup;
  let now = 0, frameId = 0;
  let palette = '#edf4e9';
  const frames = new Map(), listeners = new Map(), observers = new Set();
  const nav = { closest: () => null };
  const fixtureModule = { exports: {} };
  vm.runInNewContext(compiled, {
    exports: fixtureModule.exports, module: fixtureModule,
    require: () => ({
      useRef: () => ref,
      useLayoutEffect(effect, next) {
        if (!dependencies || next.some((value, i) => !Object.is(value, dependencies[i]))) pending = effect;
        dependencies = next;
      },
    }),
    document: { querySelector: () => nav, querySelectorAll: () => [] },
    getComputedStyle: () => ({ background: palette, backgroundColor: palette, color: '#355548', filter: 'none', getPropertyValue: () => palette }),
    performance: { now: () => now },
    requestAnimationFrame(callback) { const id = ++frameId; frames.set(id, callback); return id; },
    cancelAnimationFrame(id) { frames.delete(id); },
    window: {
      addEventListener(type, callback) { listeners.set(type, callback); },
      removeEventListener(type, callback) { if (listeners.get(type) === callback) listeners.delete(type); },
    },
    ResizeObserver: class {
      observe() { observers.add(this); }
      disconnect() { observers.delete(this); }
    },
  });
  return {
    render(open, key, panel) {
      fixtureModule.exports.useNavbarPanelTone(open, true, key);
      ref.current = panel;
      if (pending) { cleanup?.(); cleanup = pending(); pending = null; }
    },
    scrollToPalette(next) {
      palette = next;
      now += 1000;
      listeners.get('scroll')?.();
      for (const [id, callback] of [...frames]) { frames.delete(id); callback(); }
    },
    get resources() { return { listeners: listeners.size, frames: frames.size, observers: observers.size }; },
  };
}

function panel() {
  const values = new Map();
  return {
    style: { setProperty: (key, value) => values.set(key, value), getPropertyValue: key => values.get(key) },
    dataset: {}, getBoundingClientRect: () => ({ top: 100, bottom: 300 }), querySelectorAll: () => [],
  };
}

test('switching open portals paints the new submenu and keeps scroll repainting', () => {
  const host = createHost(), explore = panel(), discover = panel();
  host.render(true, 'Explore', explore);
  assert.equal(explore.style.getPropertyValue('--menu-base-background'), '#edf4e9');
  host.render(true, 'Discover', discover);
  assert.equal(discover.style.getPropertyValue('--menu-base-background'), '#edf4e9');
  assert.equal(discover.dataset.menuSkin, 'canvas');
  assert.deepEqual(host.resources, { listeners: 3, frames: 1, observers: 1 });
  host.scrollToPalette('#242424');
  assert.equal(discover.style.getPropertyValue('--menu-base-background'), '#242424');
  host.render(true, 'Explore', explore);
  assert.equal(explore.style.getPropertyValue('--menu-base-background'), '#242424');
  assert.deepEqual(host.resources, { listeners: 3, frames: 1, observers: 1 });
  host.render(false, null, null);
  assert.deepEqual(host.resources, { listeners: 0, frames: 0, observers: 0 });
});

test('a closed menu does not attach repaint work', () => {
  const host = createHost();
  host.render(false, null, null);
  assert.deepEqual(host.resources, { listeners: 0, frames: 0, observers: 0 });
});
