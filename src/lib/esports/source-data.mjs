import { parseExpressionAt } from 'acorn';
import { decode } from 'turbo-stream';

const limit = 8 * 1024 * 1024;
export function sourceScripts(html) {
  if (typeof html !== 'string' || html.length > limit) throw Error('Source page exceeds the size limit.');
  return [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script\s*>/gi)].map(m => m[1]);
}

// Deserialize Nuxt's literal-only IIFE without executing the page or any calls.
export function literalData(node, bindings = new Map(), depth = 0) {
  if (!node || depth > 80) throw Error('Unsupported source serialization.');
  const read = child => literalData(child, bindings, depth + 1);
  if (node.type === 'Literal' && !node.regex && typeof node.value !== 'bigint') return node.value;
  if (node.type === 'Identifier' && bindings.has(node.name)) return bindings.get(node.name);
  if (node.type === 'Identifier' && node.name === 'undefined') return null;
  if (node.type === 'UnaryExpression' && node.operator === 'void' && node.argument.type === 'Literal' && node.argument.value === 0) return null;
  if (node.type === 'UnaryExpression' && node.operator === '-' && node.argument.type === 'Literal' && typeof node.argument.value === 'number') return -node.argument.value;
  if (node.type === 'ArrayExpression') return node.elements.map(read);
  if (node.type === 'ObjectExpression') {
    const value = {};
    for (const property of node.properties) {
      if (property.type !== 'Property' || property.kind !== 'init' || property.method || property.computed) throw Error('Unsupported source property.');
      const key = property.key.name ?? property.key.value;
      if (['__proto__', 'constructor', 'prototype'].includes(key)) throw Error('Unsafe source property.');
      value[key] = read(property.value);
    }
    return value;
  }
  if (node.type === 'CallExpression' && node.callee.type === 'FunctionExpression') {
    const fn = node.callee;
    if (fn.async || fn.generator || fn.params.some(p => p.type !== 'Identifier') || fn.body.body.length !== 1 || fn.body.body[0].type !== 'ReturnStatement' || fn.params.length !== node.arguments.length) throw Error('Unsupported source wrapper.');
    const args = node.arguments.map(read), local = new Map(bindings);
    fn.params.forEach((p, i) => local.set(p.name, args[i]));
    return literalData(fn.body.body[0].argument, local, depth + 1);
  }
  throw Error('Executable code is not accepted as source data.');
}

export function nuxtData(html) {
  const script = sourceScripts(html).find(s => s.startsWith('window.__NUXT__='));
  if (!script) throw Error('Nuxt event data is unavailable.');
  return literalData(parseExpressionAt(script, 'window.__NUXT__='.length, { ecmaVersion: 2020 }));
}

export function flightData(html) {
  const chunks = [];
  for (const script of sourceScripts(html)) {
    if (!script.startsWith('self.__next_f.push(')) continue;
    const node = parseExpressionAt(script, 'self.__next_f.push('.length, { ecmaVersion: 2020 });
    const row = literalData(node);
    if (Array.isArray(row) && row[0] === 1 && typeof row[1] === 'string') chunks.push(row[1]);
  }
  const records = [];
  for (const line of chunks.join('').split('\n')) {
    const separator = line.indexOf(':'); if (separator < 0) continue;
    try { records.push(JSON.parse(line.slice(separator + 1))); } catch { /* Non-JSON Flight text and imports are never executed. */ }
  }
  if (!records.length) throw Error('Serialized event data is unavailable.');
  return records;
}

export async function remixData(html) {
  const chunks = [];
  for (const script of sourceScripts(html)) {
    const marker = 'window.__reactRouterContext.streamController.enqueue(', offset = script.indexOf(marker);
    if (offset < 0) continue;
    const node = parseExpressionAt(script, offset + marker.length, { ecmaVersion: 2020 }), value = literalData(node);
    if (typeof value !== 'string') throw Error('Unexpected source transport.');
    chunks.push(value);
  }
  if (!chunks.length) throw Error('Tournament transport is unavailable.');
  const stream = new ReadableStream({ start(controller) { controller.enqueue(new TextEncoder().encode(chunks.join(''))); controller.close(); } });
  const decoded = await decode(stream);
  // turbo-stream v2 resolves deferred fields after `done`. No source code runs.
  if (decoded?.done) await decoded.done;
  const root = decoded?.value ?? decoded;
  const seen = new WeakSet();
  async function settle(value, depth = 0) {
    if (depth > 60) throw Error('Source nesting exceeds the limit.');
    if (value && typeof value.then === 'function') return settle(await value, depth + 1);
    if (!value || typeof value !== 'object' || value instanceof Date || seen.has(value)) return value;
    seen.add(value);
    for (const key of Object.keys(value)) value[key] = await settle(value[key], depth + 1);
    return value;
  }
  return settle(root);
}

export function* walkData(root) {
  const pending = [root], seen = new WeakSet(); let count = 0;
  while (pending.length) {
    const value = pending.pop();
    if (!value || typeof value !== 'object' || seen.has(value)) continue;
    if (++count > 200000) throw Error('Source data exceeds the item limit.');
    seen.add(value);
    if (!Array.isArray(value)) yield value;
    pending.push(...Object.values(value).filter(v => v && typeof v === 'object'));
  }
}

export function safeDate(value) {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(value) || !Number.isFinite(Date.parse(value))) return null;
  return value.slice(0, 10);
}
