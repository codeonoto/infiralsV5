import test from 'node:test';
import assert from 'node:assert/strict';
import {createDeletionProof,validDeletionProof} from '../src/lib/accounts/account-deletion-proof.mjs';
test('deletion proof binds owner, email, stage, lifetime and browser cookie signature',()=>{
 const value=createDeletionProof('owner','one@example.test','verified','secret',1000);
 assert.equal(validDeletionProof(value,'owner','one@example.test','verified','secret',1001),true);
 for(const args of [['other','one@example.test','verified','secret',1001],['owner','other@example.test','verified','secret',1001],['owner','one@example.test','sent','secret',1001],['owner','one@example.test','verified','wrong',1001],['owner','one@example.test','verified','secret',601001],['owner','one@example.test','verified','secret',-1]])assert.equal(validDeletionProof(value,...args),false);
 assert.equal(validDeletionProof(value+'x','owner','one@example.test','verified','secret',1001),false);
});
