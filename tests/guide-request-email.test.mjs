import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import ts from 'typescript';
import { brandEmail } from '../workers/email/brand-email.mjs';

const source = readFileSync(new URL('../src/components/dev/content-c1/guide-request-email.ts', import.meta.url), 'utf8');
const fixture = { exports: {} };
vm.runInNewContext(ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText, { exports: fixture.exports, module: fixture, require: () => ({ brandEmail }) });
const { renderGuideRequestEmail } = fixture.exports;
const request = {
  name: '[Member name]', email: '[Account email]', topic: 'Minecraft',
  title: 'Guide request', description: 'Question about permissions.\nA second line.',
};

test('request template escapes all member-controlled text and retains line breaks', () => {
  const html = renderGuideRequestEmail({ ...request, name: '<script>alert(1)</script>', email: '"<mail>&', topic: '<topic>', title: '<img src=x onerror=alert(1)>', description: '<a href="javascript:alert(1)">click</a>\nSecond line' });
  assert.doesNotMatch(html, /<script|onerror=alert\(1\)>|<img src=x|href="javascript:|<a href="javascript:/);
  assert.match(html, /&lt;script&gt;/);
  assert.match(html, /&quot;&lt;mail&gt;&amp;/);
  assert.match(html, /&lt;topic&gt;/);
  assert.match(html, /&lt;\/a&gt;<br>Second line/);
});

test('profile links use the fixed public origin and a validated username', () => {
  const html = renderGuideRequestEmail({ ...request, username: 'sample_member' });
  assert.match(html, /href="https:\/\/infirals\.in\/u\/sample_member"/);
  for (const username of ['../account', 'javascript:alert(1)', 'bad" onclick="x', 'https://evil.example', '', 'a'.repeat(33)]) {
    const invalid = renderGuideRequestEmail({ ...request, username });
    assert.doesNotMatch(invalid, /href="https:\/\/infirals\.in\/u\//);
    assert.match(invalid, /Member profile link will appear here after sign-in/);
  }
});

test('design sample identifies its proposed inbox and never claims a successful send', () => {
  const html = renderGuideRequestEmail(request);
  assert.match(html, /ideas@infirals\.in/);
  assert.match(html, /No request was sent/);
  assert.match(html, /role="presentation"/);
  assert.match(html, /infirals-logo\.png/);
  assert.match(html, /bgcolor="#171715"/);
  assert.match(html, /\[Member name\]/);
  assert.match(html, /Question about permissions\.<br>A second line\./);
  assert.doesNotMatch(html, /<script|<form|fetch\(/);
});

function requestFormHost() {
  const source = readFileSync(new URL('../src/components/dev/content-c1/guide-request-preview.tsx', import.meta.url), 'utf8');
  const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX } }).outputText;
  const fixture = { exports: {} }, states = [];
  let cursor = 0;
  const jsx = (type, props) => ({ type, props });
  vm.runInNewContext(compiled, { exports: fixture.exports, module: fixture, require(name) {
    if (name === 'react/jsx-runtime') return { jsx, jsxs: jsx };
    if (name === 'react') return { useState(initial) { const slot = cursor++; states[slot] ??= initial; return [states[slot], next => { states[slot] = next; }]; } };
    if (name === './guide-request-email') return { renderGuideRequestEmail };
    return new Proxy({}, { get: (_, key) => String(key) });
  } });
  function nodes(node, found = []) {
    if (!node || typeof node !== 'object') return found;
    if (Array.isArray(node)) { node.forEach(child => nodes(child, found)); return found; }
    found.push(node); nodes(node.props?.children, found); return found;
  }
  function render() { cursor = 0; return nodes(fixture.exports.GuideRequestPreview()); }
  return {
    find(predicate) { const node = render().find(predicate); assert.ok(node); return node; },
    selectedTopics() { return render().filter(node => node.props?.['aria-pressed'] === true); },
  };
}

test('topic buttons keep one selection and update the local email preview', () => {
  const host = requestFormHost();
  assert.equal(host.selectedTopics().length, 1);
  assert.ok(host.selectedTopics()[0].props.children.includes('Minecraft'));
  host.find(node => node.type === 'button' && node.props.children?.includes('Creator')).props.onClick();
  assert.equal(host.selectedTopics().length, 1);
  assert.ok(host.selectedTopics()[0].props.children.includes('Creator'));
  assert.match(host.find(node => node.type === 'iframe').props.srcDoc, /suggested a guide in Creator/);
});

test('editing the request mirrors escaped text in the email while submission stays disconnected', () => {
  const host = requestFormHost();
  host.find(node => node.props?.id === 'request-title').props.onChange({ target: { value: '<script>topic</script>' } });
  host.find(node => node.props?.id === 'request-description').props.onChange({ target: { value: 'Tried recording.\nAudio is missing.' } });
  const html = host.find(node => node.type === 'iframe').props.srcDoc;
  assert.match(html, /&lt;script&gt;topic&lt;\/script&gt;/);
  assert.match(html, /Tried recording\.<br>Audio is missing\./);
  const email = host.find(node => node.props?.id === 'request-email').props;
  assert.equal(email.disabled, true);
  assert.equal(email.readOnly, true);
  assert.equal(host.find(node => node.type === 'button' && node.props.children?.[0] === 'Send request ').props.disabled, true);
  let prevented = false;
  host.find(node => node.type === 'form').props.onSubmit({ preventDefault() { prevented = true; } });
  assert.equal(prevented, true);
});
