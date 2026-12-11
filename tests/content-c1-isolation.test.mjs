import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';

// Exercise the actual proxy branch without contacting auth or a provider.
const source = readFileSync(new URL('../src/proxy.ts', import.meta.url), 'utf8');
const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
function loadProxy(environment) {
  const fixtureModule = { exports: {} };
  class ResponseStub extends Response {
    static next() { return new ResponseStub(null, { status: 200 }); }
  }
  vm.runInNewContext(compiled, {
    exports: fixtureModule.exports, module: fixtureModule, process: { env: { NODE_ENV: environment } },
    require(name) {
      if (name === 'next/server') return { NextResponse: ResponseStub };
      return new Proxy({}, { get() { return () => { throw new Error('Unexpected auth/provider access'); }; } });
    },
  });
  return fixtureModule.exports.proxy;
}
for (const environment of ['development', 'production', 'test']) {
  for (const host of ['127.0.0.1:3001', 'localhost:3001', '[::1]:3001', 'infirals.in', 'localhost.attacker.example', '']) {
    test(`C1 access: ${environment}, host=${host || '(absent)'}`, async () => {
      const proxy = loadProxy(environment);
      for (const pathname of ['/dev/content-c1', '/dev/content-c1/review', '/dev/content-c1/review/G-MC-01', '/dev/content-c1/review/N-ES-BMSD-2026', '/dev/content-c1/guide', '/dev/content-c1/roundup', '/dev/content-c1/artwork/hero-desktop', '/dev/content-c1/artwork/trail']) {
        const result = await proxy({ nextUrl: { pathname }, headers: new Headers(host ? { host } : {}) });
        const allowed = environment === 'development' && ['127.0.0.1:3001', 'localhost:3001', '[::1]:3001'].includes(host);
        assert.equal(result.status, allowed ? 200 : 404);
        assert.equal(result.headers.get('cache-control'), 'private, no-store');
        assert.equal(result.headers.get('x-robots-tag'), 'noindex, nofollow, noarchive');
      }
    });
  }
}
test('C1 has an independent page guard and no public registry integration', () => {
  const page = readFileSync(new URL('../src/app/dev/content-c1/[[...view]]/page.tsx', import.meta.url), 'utf8');
  assert.match(page, /process\.env\.NODE_ENV !== "development"/);
  assert.match(page, /index: false, follow: false/);
  for (const path of ['../src/lib/search-sitemap-inventory.ts', '../src/content/search.ts', '../src/components/site-header.tsx']) {
    assert.doesNotMatch(readFileSync(new URL(path, import.meta.url), 'utf8'), /content-c1/);
  }
});

