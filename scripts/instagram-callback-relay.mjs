import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';

export const callbackPath = '/api/member-profile/connections/instagram/callback';
const headers = {'Cache-Control':'no-store','Referrer-Policy':'no-referrer','X-Content-Type-Options':'nosniff','Content-Security-Policy':"default-src 'none'; frame-ancestors 'none'"};

// This is a redirect-only relay, never a proxy to Next.js, files, or other APIs.
export function callbackRelay(request, response) {
  let url;
  try { url = new URL(request.url,'http://127.0.0.1'); } catch { response.writeHead(400,headers).end(); return; }
  if (!['GET','HEAD'].includes(request.method) || !request.url.startsWith('/') || url.pathname !== callbackPath || request.url.length > 8192) {
    response.writeHead(404,headers).end(); return;
  }
  if (!url.search) { response.writeHead(200,headers).end('Instagram callback ready'); return; }
  const params = url.searchParams;
  const allowed = ['state','code','error','error_reason','error_description'];
  if ([...params.keys()].some(key=>!allowed.includes(key) || params.getAll(key).length !== 1) || !/^[A-Za-z0-9_-]{43}$/.test(params.get('state') ?? '') || !(params.has('code') || params.has('error')) || (params.get('code')?.length ?? 0) > 4096) {
    response.writeHead(400,headers).end(); return;
  }
  const target = new URL(callbackPath,'http://localhost:3001');
  target.search = params.toString();
  response.writeHead(303,{...headers,Location:target.href}).end();
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const server = createServer({maxHeaderSize:16384},callbackRelay);
  server.requestTimeout=5000;
  server.headersTimeout=5000;
  server.listen(3012,'127.0.0.1',()=>console.log('Instagram callback-only relay ready on 127.0.0.1:3012'));
  // Temporary testing exposure expires automatically after one hour.
  setTimeout(()=>server.close(()=>process.exit(0)),60*60*1000).unref();
  for (const signal of ['SIGINT','SIGTERM']) process.on(signal,()=>server.close(()=>process.exit(0)));
}
