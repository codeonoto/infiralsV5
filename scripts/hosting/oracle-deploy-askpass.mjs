#!/usr/local/bin/node
// Installed root-only outside the source checkout. ssh-add reads this pipe; the
// credential is never supplied as a command-line argument or written in a log.
import {readFileSync} from 'node:fs';
if(process.getuid?.()!==0||!process.env.CREDENTIALS_DIRECTORY?.startsWith('/run/credentials/'))process.exit(1);
process.stdout.write(readFileSync(process.env.CREDENTIALS_DIRECTORY+'/git-passphrase'));
