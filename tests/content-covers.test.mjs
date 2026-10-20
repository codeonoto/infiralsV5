import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import sharp from 'sharp';
import { editorialLoader } from '../scripts/content-c3-review.mjs';
const load = editorialLoader();
const { coverAssets, approvedCover } = load('@/content/editorial/covers');
const { articleIllustrations } = load('@/content/editorial/illustrations');
const { GET } = load('@/app/dev/content-c1/artwork/[asset]/route');

test('seven covers and seven article illustrations map to optimized private assets without publication', async () => {
  assert.equal(coverAssets.length, 7);
  assert.equal(new Set(coverAssets.map(c => c.asset)).size, 7);
  for (const cover of coverAssets) {
    const media = approvedCover(cover.id);
    assert.equal(media.src, '/dev/content-c1/artwork/' + cover.asset);
    assert.ok(media.alt);
    const file = readFileSync('assets/content/article-covers/' + cover.file);
    const metadata = await sharp(file).metadata();
    assert.equal(metadata.width, media.width);
    assert.equal(metadata.height, media.height);
    assert.equal(metadata.format, 'webp');
    assert.ok(file.length < 300000);
  }
  assert.equal(articleIllustrations.length, 7);
  const characters = JSON.parse(readFileSync("assets/team-miniatures-illustrations/manifest.json", "utf8"));
  for (const artwork of articleIllustrations) {
    const expectedCast = artwork.id === "N-ES-BMSD-2026" ? ["sblock", "beastwyy", "rupesh", "dark"] : characters.castOrder.slice(0, artwork.cast.length);
    assert.deepEqual([...artwork.cast], expectedCast);
    assert.ok(artwork.cast.every(id => characters.characters.some(person => person.id === id)));
    const bytes = readFileSync(artwork.file);
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.width, artwork.width);
    assert.equal(metadata.height, artwork.height);
    assert.equal(metadata.format, 'webp');
    assert.ok(bytes.length < 150000);
    if (artwork.id === 'N-ES-BMSD-2026') assert.equal(metadata.hasAlpha, true);
  }
  assert.equal(approvedCover('unknown'), null);
  const records = load('@/content/editorial/records').draftContentRecords;
  const { createPublicRegistry } = load('@/lib/content/policy');
  assert.deepEqual(createPublicRegistry(records).paths, []);
  assert.ok(records.every(r => r.publishedAt === null && r.release === null));
});

test('new artwork bytes require both development and loopback host; unknown assets fail closed', async () => {
  const previous = process.env.NODE_ENV;
  try {
    for (const mode of ['development', 'production', 'test']) {
      process.env.NODE_ENV = mode;
      for (const asset of ['cover-g-mc-01', ...articleIllustrations.map(item => item.asset)]) {
        for (const host of ['localhost:3001', '127.0.0.1:3001', '[::1]:3001', 'infirals.in', 'localhost.attacker.example']) {
          const response = await GET(new Request('http://localhost/dev/content-c1/artwork/' + asset, { headers: { host } }), { params: Promise.resolve({asset}) });
          const allowed = mode === 'development' && ['localhost:3001','127.0.0.1:3001','[::1]:3001'].includes(host);
          assert.equal(response.status, allowed ? 200 : 404);
          assert.match(response.headers.get('x-robots-tag'), /noindex/);
          assert.match(response.headers.get('cache-control'), /private, no-store/);
          if (allowed) assert.equal(response.headers.get('content-type'), 'image/webp');
          else assert.equal((await response.arrayBuffer()).byteLength, 0);
        }
      }
    }
    process.env.NODE_ENV = 'development';
    const missing = await GET(new Request('http://localhost/dev/content-c1/artwork/unknown', { headers: {host:'localhost:3001'} }), {params:Promise.resolve({asset:'../unknown'})});
    assert.equal(missing.status, 404);
  } finally { if(previous === undefined) delete process.env.NODE_ENV; else process.env.NODE_ENV = previous; }
});
