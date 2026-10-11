import { createServer } from 'node:http';
import { readFileSync } from 'node:fs';
import { confirmationEmail } from '../workers/notifications/confirmation-email.mjs';

const icons = new Set(['check-circle', 'bell-simple', 'discord', 'instagram', 'youtube', 'linkedin']);
createServer((request, response) => {
  const path = new URL(request.url, 'http://localhost').pathname;
  const match = path.match(/^\/assets\/email\/([a-z-]+)\.png$/);
  if (match && icons.has(match[1])) {
    response.setHeader('Content-Type', 'image/png');
    response.end(readFileSync(`public/assets/email/${match[1]}.png`));
    return;
  }
  if (path !== '/') { response.writeHead(404); response.end(); return; }
  response.setHeader('Content-Type', 'text/html; charset=utf-8');
  const { html } = confirmationEmail('https://infirals.in/notifications/confirm?token=preview-only', 'https://infirals.in/notifications/unsubscribe?token=preview-only');
  response.end(html.replaceAll('https://notifications.infirals.in/assets/email/v1/', '/assets/email/'));
}).listen(3094, '127.0.0.1');
console.log('Email preview: http://localhost:3094 (sample tokens only).');
