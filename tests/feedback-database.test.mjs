import test from 'node:test';
import assert from 'node:assert/strict';
import {feedbackDatabaseURL} from '../src/lib/content/feedback-database.mjs';

const target='postgresql://content_feedback_app:synthetic@127.0.0.1:55432/postgres';
const production={NODE_ENV:'production'};
test('production feedback fixtures remain unavailable without explicit Oracle configuration',()=>{
 for(const host of ['127.0.0.1','localhost','[::1]'])assert.equal(feedbackDatabaseURL(`postgresql://fixture:synthetic@${host}:55432/postgres`,production),undefined);
 assert.equal(feedbackDatabaseURL(target,production),undefined);
 assert.equal(feedbackDatabaseURL('invalid',production),undefined);
});
test('Oracle production opt-in accepts only its dedicated loopback port, database and role',()=>{
 const env={...production,CONTENT_FEEDBACK_DATABASE_BACKEND:'oracle'};
 assert.equal(feedbackDatabaseURL(target,env),target);
 for(const value of [target.replace('55432','5432'),target.replace('content_feedback_app','postgres'),target.replace('127.0.0.1','localhost'),target.replace('/postgres','/fixture'),target.replace('postgresql:','https:'),target.replace(':synthetic','')])assert.equal(feedbackDatabaseURL(value,env),undefined);
});
test('hosted production and non-production connections retain their existing behavior',()=>{
 const hosted='postgresql://adapter:synthetic@aws-0-ap-south-1.pooler.supabase.com:6543/postgres';
 assert.equal(feedbackDatabaseURL(hosted,production),hosted);
 assert.equal(feedbackDatabaseURL(target,{NODE_ENV:'development'}),target);
 assert.equal(feedbackDatabaseURL(undefined,production),undefined);
});
