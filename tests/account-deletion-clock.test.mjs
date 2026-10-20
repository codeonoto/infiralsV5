import test from 'node:test';
import assert from 'node:assert/strict';
import {accountDeletionTime} from '../src/components/account/profile-design/account-deletion-clock.ts';
test('countdown follows the persisted backend deadline across refresh, clock skew and expiry',()=>{
 const start=Date.parse('2026-10-15T12:00:00Z'),due=new Date(start+86400000).toISOString();
 assert.equal(accountDeletionTime(due,start).label,'24:00:00');
 assert.equal(accountDeletionTime(due,start+3600000).label,'23:00:00');
 assert.equal(accountDeletionTime(due,start-600000,600000).label,'24:00:00');
 assert.equal(accountDeletionTime(due,start+86400000+1).label,'00:00:00');
 assert.equal(accountDeletionTime(null,start).remaining,0);
});
