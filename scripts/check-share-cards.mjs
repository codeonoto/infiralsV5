// Read-only image verification. Never posts to a social account.
import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import { editorialLoader } from './content-c3-review.mjs';
import { protectedReleaseFetch } from './protected-release-fetch.mjs';

const base = process.argv[2] ?? 'http://127.0.0.1:3001';
const output = process.argv[3] ?? 'output/frosted-verification';
const request = process.env.CONTENT_RELEASE_PROTECTED === 'true' ? protectedReleaseFetch : globalThis.fetch;
const load = editorialLoader();
const { publicContent } = load('@/lib/content/registry');
const { blogPosts } = load('@/content/blog');
const ids = [...publicContent.list('guide'), ...publicContent.list('news')].map(a => a.id).concat(blogPosts.map(p => 'BLOG-' + p.slug));
const checks = [];
const check = (name, pass) => { checks.push({ name, pass: Boolean(pass) }); if (!pass) console.error('FAIL', name); };
await fs.mkdir(output, { recursive: true });
for (const id of ids) {
  for (const story of [false, true]) {
    const url = `${base}/share/article/${encodeURIComponent(id)}?v=2${story ? '&format=story&download=1' : ''}`;
    const response = await request(url);
    check(`${id} ${story ? 'story' : 'social'} PNG response`, response.status === 200 && response.headers.get('content-type')?.includes('image/png'));
    const png = Buffer.from(await response.arrayBuffer());
    const { data, info } = await sharp(png).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
    check(`${id} dimensions`, info.width === (story ? 1080 : 1200) && info.height === (story ? 1920 : 630));
    check(`${id} transparent outer corner`, data[3] === 0);
    if (story) {
      const alpha = (x, y) => data[(y * info.width + x) * 4 + 3];
      check(`${id} frosted frame`, alpha(65, 220) > 0 && alpha(65, 220) < 255);
      check(`${id} frosted white panel`, alpha(110, 1350) > 0 && alpha(110, 1350) < 255);
      check(`${id} download filename`, response.headers.get('content-disposition') === `attachment; filename="${id}-story.png"`);
    }
    await fs.writeFile(path.join(output, `${id}-${story ? 'story' : 'social'}.png`), png);
  }
}
for (const id of ['UNKNOWN', 'G-MC-99']) {
  const response = await request(`${base}/share/article/${id}`);
  check(`${id} fails closed`, response.status === 404 && response.headers.get('x-robots-tag') === 'noindex');
}
const result = { base, passed: checks.filter(c => c.pass).length, failed: checks.filter(c => !c.pass).length, checks };
await fs.writeFile(path.join(output, 'checks.json'), JSON.stringify(result, null, 2));
console.log(JSON.stringify({ base, passed: result.passed, failed: result.failed }));
if (result.failed) process.exitCode = 1;
