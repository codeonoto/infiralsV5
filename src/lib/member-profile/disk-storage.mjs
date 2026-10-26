import 'server-only';
import {constants} from 'node:fs';
import {mkdir,lstat,realpath,open,readdir,unlink,statfs} from 'node:fs/promises';
import path from 'node:path';

const uuid = '[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}';
const ownerPattern = new RegExp('^'+uuid+'$');
const objectPattern = new RegExp('^'+uuid+'\\.webp$');
const maxBytes = 15 * 1024 * 1024;
const unavailable = () => ({data:null,error:{message:'STORAGE_UNAVAILABLE'}});

// The API must authorize every read before calling this private storage adapter.
// Never expose this directory through nginx, a public bucket, or Next's public/.
export class DiskProfileStorage {
  constructor(root,{minimumFreeBytes=2*1024**3}={}) {
    if (!root || !path.isAbsolute(root) || path.parse(root).root===path.resolve(root)) throw Error('MEDIA_ROOT_REQUIRED');
    this.root=path.resolve(root);
    if (!Number.isSafeInteger(minimumFreeBytes) || minimumFreeBytes<0) throw Error('MEDIA_RESERVE_INVALID');
    this.minimumFreeBytes=minimumFreeBytes;
  }
  key(value) {
    const parts=typeof value==='string'?value.split('/'):[];
    if(parts.length!==2 || !ownerPattern.test(parts[0]) || !objectPattern.test(parts[1])) throw Error('MEDIA_KEY_INVALID');
    return parts;
  }
  async directory(owner,create=false) {
    if(!ownerPattern.test(owner))throw Error('MEDIA_OWNER_INVALID');
    if(create)await mkdir(this.root,{recursive:true,mode:0o700});
    const rootInfo=await lstat(this.root);
    if(!rootInfo.isDirectory() || rootInfo.isSymbolicLink() || await realpath(this.root)!==this.root)throw Error('MEDIA_ROOT_UNSAFE');
    const folder=path.join(this.root,owner);
    if(create)await mkdir(folder,{mode:0o700}).catch(error=>{if(error.code!=='EEXIST')throw error;});
    const info=await lstat(folder);
    if(!info.isDirectory() || info.isSymbolicLink())throw Error('MEDIA_DIRECTORY_UNSAFE');
    return folder;
  }
  async upload(key,bytes,options={}) {
    let handle,filename;
    try {
      const [owner,name]=this.key(key);
      if(options.upsert || options.contentType!=='image/webp' || !Buffer.isBuffer(bytes) || !bytes.length || bytes.length>maxBytes)throw Error('MEDIA_UPLOAD_INVALID');
      // Media.process performs full decode and moderation before this call.
      if(bytes.length<12 || bytes.toString('ascii',0,4)!=='RIFF' || bytes.toString('ascii',8,12)!=='WEBP')throw Error('MEDIA_TYPE_INVALID');
      const folder=await this.directory(owner,true),disk=await statfs(this.root,{bigint:true});
      if(disk.bavail*disk.bsize<BigInt(this.minimumFreeBytes+bytes.length))throw Error('MEDIA_DISK_FULL');
      filename=path.join(folder,name);
      handle=await open(filename,constants.O_WRONLY|constants.O_CREAT|constants.O_EXCL|constants.O_NOFOLLOW,0o600);
      await handle.writeFile(bytes);
      await handle.sync();
      await handle.close();handle=null;
      return {data:{path:key},error:null};
    } catch {
      // Only remove a partial file if this invocation created it exclusively.
      if(handle){await handle.close().catch(()=>{});await unlink(filename).catch(()=>{});}
      return unavailable();
    }
  }
  async download(key) {
    let handle;
    try {
      const [owner,name]=this.key(key),folder=await this.directory(owner);
      const filename=path.join(folder,name),before=await lstat(filename);
      if(!before.isFile() || before.isSymbolicLink() || before.nlink!==1)throw Error('MEDIA_FILE_INVALID');
      handle=await open(filename,constants.O_RDONLY|constants.O_NOFOLLOW);
      const info=await handle.stat();
      if(!info.isFile() || info.nlink!==1 || info.size<1 || info.size>maxBytes)throw Error('MEDIA_FILE_INVALID');
      const data=await handle.readFile();
      return {data:new Blob([data],{type:'image/webp'}),error:null};
    } catch { return unavailable(); }
    finally {if(handle)await handle.close().catch(()=>{});}
  }
  async remove(keys) {
    try {
      if(!Array.isArray(keys) || keys.length>100)throw Error('MEDIA_MANIFEST_INVALID');
      const validated=keys.map(key=>this.key(key));
      for(const [owner,name] of validated) {
        let folder;
        try{folder=await this.directory(owner);}catch(error){if(error.code==='ENOENT')continue;throw error;}
        const filename=path.join(folder,name);
        try {
          const info=await lstat(filename);
          if(!info.isFile() || info.isSymbolicLink() || info.nlink!==1)throw Error('MEDIA_FILE_INVALID');
          await unlink(filename);
        }catch(error){if(error.code!=='ENOENT')throw error;}
      }
      return {data:[],error:null};
    }catch{return unavailable();}
  }
  async list(owner,{limit=1000,offset=0,sortBy}={}) {
    try {
      if(!ownerPattern.test(owner) || !Number.isInteger(limit) || limit<1 || limit>1000 || !Number.isInteger(offset) || offset<0 || offset>10000 || (sortBy && (sortBy.column!=='name'||sortBy.order!=='asc')))throw Error('MEDIA_LIST_INVALID');
      let folder;
      try{folder=await this.directory(owner);}catch(error){if(error.code==='ENOENT')return {data:[],error:null};throw error;}
      const names=await readdir(folder,{withFileTypes:true});
      if(names.length>10000 || names.some(entry=>!entry.isFile() || entry.isSymbolicLink() || !objectPattern.test(entry.name)))throw Error('MEDIA_MANIFEST_INVALID');
      return {data:names.map(entry=>entry.name).sort().slice(offset,offset+limit).map(name=>({name})),error:null};
    }catch{return unavailable();}
  }
}
