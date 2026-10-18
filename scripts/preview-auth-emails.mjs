import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
const manifest = JSON.parse(readFileSync('docs/accounts/emails/manifest.json', 'utf8'));
const extraPreviews = ['deletion-schedule','deletion-delete_now','account-scheduled','account-cancelled','account-deleted','set-first-password','change-password'];
createServer((request, response) => {
  const id = new URL(request.url, 'http://localhost').pathname.slice(1) || 'confirm-sign-up';
  if (!manifest.some(template => template.id === id) && !extraPreviews.includes(id)) { response.writeHead(404); response.end(); return; }
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  response.setHeader('Cache-Control', 'no-store');
  response.end(readFileSync(`docs/accounts/emails/${id}-preview.html`));
}).listen(3095, '127.0.0.1');
console.log('Auth email previews: http://localhost:3095 (inactive sample codes only).');
