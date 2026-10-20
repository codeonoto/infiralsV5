import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';

test('email connect delegates all operations to the shared OTP-protected password route',()=>{
 const source=readFileSync(new URL('../src/app/api/account/email/route.ts',import.meta.url),'utf8');
 assert.match(source,/export \{ POST \} from "\.\.\/password\/route"/);
 assert.doesNotMatch(source,/auth\.updateUser/);
});
