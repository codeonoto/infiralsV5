#!/usr/bin/env node
// A separate agent lifetime for this operation; the build never inherits it.
import {spawnSync} from 'node:child_process';
import {readFileSync,lstatSync} from 'node:fs';
import {assertTrustedParents} from './oracle-deploy-lib.mjs';
if(process.getuid?.()!==0)throw Error('GIT_ACCESS_REQUIRES_ROOT');
assertTrustedParents('/etc/infirals/git');
for(const filename of ['id_ed25519','known_hosts']) {
  const info=lstatSync('/etc/infirals/git/'+filename);
  if(!info.isFile()||info.isSymbolicLink()||info.nlink!==1||info.uid!==0||(info.mode&0o077)!==0)throw Error('GIT_ACCESS_FILE_UNSAFE');
}
const keyText=readFileSync('/etc/infirals/git/id_ed25519','utf8');
const encoded=/^-----BEGIN OPENSSH PRIVATE KEY-----\s+([\s\S]+?)\s+-----END OPENSSH PRIVATE KEY-----\s*$/.exec(keyText)?.[1];
if(!encoded)throw Error('GIT_KEY_FORMAT_INVALID');
const key=Buffer.from(encoded.replace(/\s/g,''),'base64'),magic=Buffer.from('openssh-key-v1\0');
if(!key.subarray(0,magic.length).equals(magic)||key.length<magic.length+4)throw Error('GIT_KEY_FORMAT_INVALID');
const cipherLength=key.readUInt32BE(magic.length);
if(cipherLength>128||key.length<magic.length+4+cipherLength||key.subarray(magic.length+4,magic.length+4+cipherLength).toString()==='none')throw Error('GIT_KEY_MUST_BE_ENCRYPTED');
const argumentsAllowed=['--status','--rollback','--retry'];
if(process.argv.slice(2).some(value=>!argumentsAllowed.includes(value)))throw Error('GIT_ACCESS_ARGUMENT_INVALID');
const opened=spawnSync('/usr/bin/ssh-agent',['-s'],{encoding:'utf8'});
const socket=/SSH_AUTH_SOCK=([^;\r\n]+);/.exec(opened.stdout??'')?.[1];
const pid=/SSH_AGENT_PID=(\d+);/.exec(opened.stdout??'')?.[1];
if(opened.status!==0||!socket||!pid)throw Error('GIT_AGENT_START_FAILED');
const env={...process.env,SSH_AUTH_SOCK:socket,SSH_AGENT_PID:pid,SSH_ASKPASS:'/usr/local/lib/infirals/oracle-deploy-askpass.mjs',SSH_ASKPASS_REQUIRE:'force',DISPLAY:'infirals-deploy',GIT_TERMINAL_PROMPT:'0',GIT_SSH_COMMAND:'/usr/bin/ssh -i /etc/infirals/git/id_ed25519 -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes -o UserKnownHostsFile=/etc/infirals/git/known_hosts -o PasswordAuthentication=no -o KbdInteractiveAuthentication=no'};
try {
  const added=spawnSync('/usr/bin/ssh-add',['-t','1800','/etc/infirals/git/id_ed25519'],{env,stdio:['ignore','ignore','ignore'],timeout:15000});
  if(added.status!==0)throw Error('GIT_AGENT_UNLOCK_FAILED');
  const result=spawnSync(process.execPath,['/usr/local/lib/infirals/oracle-deploy.mjs',...process.argv.slice(2)],{env,stdio:'inherit'});
  process.exitCode=result.status??1;
} finally {
  spawnSync('/usr/bin/ssh-agent',['-k'],{env,stdio:'ignore'});
}
