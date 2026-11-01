import test from 'node:test';
import assert from 'node:assert/strict';
import sharp from 'sharp';
import {normalizeArticleUploads,webpArticleImage} from '../src/lib/admin/article-media.ts';

const png = await sharp({create:{width:64,height:48,channels:3,background:{r:240,g:80,b:40}}}).png().toBuffer();
const pngData = `data:image/png;base64,${png.toString('base64')}`;

test('article uploads normalise nested PNG data URLs to WebP in file workspaces', async () => {
  const previous = process.env.ARTICLE_DATABASE_URL;
  delete process.env.ARTICLE_DATABASE_URL;
  try {
    const command = {action:'save', article:{title:'Upload test', banner:{src:pngData,alt:'Red cover'}, sections:[{blocks:[{type:'image',image:{src:pngData,alt:'Inline'}}]}]}};
    const result = await normalizeArticleUploads(command);
    assert.match(result.article.banner.src, /^data:image\/webp;base64,/);
    assert.match(result.article.sections[0].blocks[0].image.src, /^data:image\/webp;base64,/);
    const bytes = Buffer.from(result.article.banner.src.split(',')[1], 'base64');
    const metadata = await sharp(bytes).metadata();
    assert.equal(metadata.format, 'webp');
    assert.equal(metadata.width, 64);
    assert.equal(metadata.height, 48);
    // Already-WebP data URLs are not re-encoded.
    const second = await normalizeArticleUploads({action:'save', article:{banner:{src:result.article.banner.src}}});
    assert.equal(second.article.banner.src, result.article.banner.src);
  } finally {
    if (previous === undefined) delete process.env.ARTICLE_DATABASE_URL;
    else process.env.ARTICLE_DATABASE_URL = previous;
  }
});

test('webpArticleImage caps very large originals at 2400px', async () => {
  const wide = await sharp({create:{width:3000,height:100,channels:3,background:{r:10,g:20,b:30}}}).png().toBuffer();
  const output = await webpArticleImage(wide);
  const metadata = await sharp(output).metadata();
  assert.equal(metadata.format, 'webp');
  assert.equal(metadata.width, 2400);
  assert.equal(metadata.height, 80);
});
