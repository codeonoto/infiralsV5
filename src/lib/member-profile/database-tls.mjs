import 'server-only';
import {readFileSync} from 'node:fs';

// Hosting receives the CA as a server-only setting; local work may use a file.
export function profileDatabaseTLS(env = process.env) {
  const ca = env.MEMBER_PROFILE_DATABASE_CA_PEM?.replaceAll('\\n', '\n')
    || (env.MEMBER_PROFILE_DATABASE_CA_FILE ? readFileSync(env.MEMBER_PROFILE_DATABASE_CA_FILE, 'utf8') : '');
  if (!ca.trim()) throw new Error('Database CA is required.');
  return {ca, rejectUnauthorized: true};
}
