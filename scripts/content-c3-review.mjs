// Local-only review packet export. Never creates a public route or changes editorial state.
import { readFileSync, existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import path from 'node:path';
import vm from 'node:vm';
import ts from 'typescript';
import { pathToFileURL } from 'node:url';
const root = path.resolve(import.meta.dirname, '..');
const require = createRequire(import.meta.url);
export function editorialLoader() {
  const cache = new Map();
  function load(name, parent = root) {
    if (name === 'server-only') return {};
    if (!name.startsWith('.') && !name.startsWith('@/')) return require(name);
    let file = name.startsWith('@/') ? path.join(root, 'src', name.slice(2)) : path.resolve(parent, name);
    if (!existsSync(file)) file += '.ts';
    if (cache.has(file)) return cache.get(file).exports;
    const mod = { exports: {} }; cache.set(file, mod);
    const compiled = ts.transpileModule(readFileSync(file, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 } }).outputText;
    vm.runInThisContext(`(function(require,module,exports){${compiled}\n})`, { filename: file })(n => load(n, path.dirname(file)), mod, mod.exports);
    return mod.exports;
  }
  return load;
}
export function blockMarkdown(b) {
  switch (b.type) {
    case 'paragraph': return b.text.map(t => t.href ? `[${t.text}](${t.href})` : t.text).join('');
    case 'step': return `## ${b.title}\n\nAnchor: ${b.id}\n\n${b.text}`;
    case 'heading': return `${'#'.repeat(b.level)} ${b.title}`;
    case 'list': return b.items.map((v, i) => `${b.ordered ? `${i + 1}.` : '-'} ${v}`).join('\n');
    case 'code': return `${b.caption}\n\n\`\`\`${b.language}\n${b.text}\n\`\`\``;
    case 'callout': return `**${b.title}**\n\n${b.text}`;
    case 'table': return `${b.caption}\n\n| ${b.columns.join(' | ')} |\n| ${b.columns.map(() => '---').join(' | ')} |\n${b.rows.map(row => `| ${row.join(' | ')} |`).join('\n')}`;
    case 'source': return `Source reference: ${b.sourceId}`;
    case 'image': return `Media reference: ${b.mediaId}`;
  }
}
export async function exportReview() {
  const load = editorialLoader();
  const records = load('@/content/editorial/records').draftContentRecords.filter(r => r.kind === 'guide');
  const { contentFingerprint, createPublicRegistry } = load('@/lib/content/policy');
  const registry = createPublicRegistry(records);
  if (registry.paths.length) throw new Error('C3 must remain private');
  const dir = path.join(root, 'docs/content/c3-review');
  await mkdir(dir, { recursive: true });
  const manifest = [];
  for (const r of records) {
    const fingerprint = contentFingerprint(r);
    const text = `# ${r.title}\n\nPrivate owner review — ${r.id}, revision ${r.revision}\n\nFingerprint: \`${fingerprint}\`\n\nStatus: draft; contributor TBD; editorial approval pending; publishedAt null; release null.\n\n${r.summary}\n\n## Before you start\n\n${r.guide.prerequisites.map(v => `- ${v}`).join('\n')}\n\n${r.body.map(blockMarkdown).join('\n\n')}\n\n## Sources and evidence\n\n${r.evidence.disclosure}\n\n${r.sources.map(s => `- [${s.title}](${s.url}) — ${s.publisher}. Accessed ${s.accessedAt}. Supports: ${s.supports.join(', ')}. ${s.verificationNotes}`).join('\n')}\n\nRelated internal IDs: ${r.relatedIds.join(', ')}. Public related links remain hidden until eligible.\n\nOwner decision: pending for this exact revision/fingerprint. Attribution and AI-disclosure approval remain pending; editorial approval does not authorize publication or deployment.\n`;
    await writeFile(path.join(dir, `${r.id}.md`), text);
    manifest.push({ id: r.id, title: r.title, summary: r.summary, bodySentinel: r.body[0].type === 'paragraph' ? r.body[0].text[0].text : r.body[0].text, revision: r.revision, fingerprint, state: r.state, contributor: 'TBD — owner will assign after team meeting', approval: r.approval, release: r.release, publishedAt: r.publishedAt, evidence: r.evidence, sources: r.sources });
  }
  await writeFile(path.join(dir, 'manifest.json'), JSON.stringify({ generatedAt: new Date().toISOString(), approvalStatus: 'pending for every guide', guides: manifest }, null, 2) + '\n');
  console.log(`Exported ${records.length} private review files; ${registry.paths.length} eligible public paths.`);
}
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) await exportReview();




