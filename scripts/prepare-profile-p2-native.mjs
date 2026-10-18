// Narrow startup-only adjustments in ignored upstream sources, never product/Auth/RLS code.
import fs from 'node:fs/promises';
const auth=new URL('../output/qa/p2-services/auth/cmd/serve_cmd.go',import.meta.url);
let go=await fs.readFile(auth,'utf8');
go=go.replace('\n\t"syscall"','').replace('\n\t"golang.org/x/sys/unix"','');
const begin=go.indexOf('\tlc := net.ListenConfig{');
const end=go.indexOf('\n\tlistener, err := lc.Listen',begin);
if(begin<0||end<0)throw new Error('Upstream socket startup changed; review required.');
go=go.slice(0,begin)+'\tlc := net.ListenConfig{}'+go.slice(end);
await fs.writeFile(auth,go);
const backend=new URL('../output/qa/p2-services/storage/src/storage/backend/index.ts',import.meta.url);
let ts=(await fs.readFile(backend,'utf8')).replaceAll('\r\n','\n');
ts=ts.replace("import { FileBackend } from './file'\n",'').replace("export * from './file'\n",'').replace('storageBackend = new FileBackend()',"throw new Error('Portable P2 tests require the real S3 backend; file backend is unavailable on Windows')");
await fs.writeFile(backend,ts);
console.log('Prepared Windows socket startup and disabled unused unsupported file backend; JWT/RLS/S3 service logic unchanged.');
