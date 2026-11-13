import { backup } from 'node:sqlite';
import { existsSync, mkdirSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { parseArgs } from 'node:util';
import { AutomationStore } from '../../src/lib/esports/automation-store.mjs';
const {values}=parseArgs({options:{db:{type:'string'},out:{type:'string'}}});
const destination=resolve(values.out ?? `.local/esports/backups/state-${Date.now()}.sqlite`);
if(existsSync(destination))throw Error('Backup destination already exists. Choose a new filename.');
mkdirSync(dirname(destination),{recursive:true,mode:0o700});
const store=new AutomationStore(values.db);
try{await backup(store.db,destination);console.log(JSON.stringify({backup:destination}));}finally{store.close();}
