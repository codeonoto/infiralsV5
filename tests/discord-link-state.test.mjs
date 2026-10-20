import test from 'node:test';
import assert from 'node:assert/strict';
import {createDiscordLinkState,readDiscordLinkState,canUnlinkDiscord} from '../src/lib/accounts/discord-link-state.mjs';
const owner='10000000-0000-4000-8000-000000000001';
test('link callback binding requires signed, unexpired owner state and preserves the PKCE flow ID',()=>{
 const value=createDiscordLinkState(owner,'secret',1000,'pkce-flow');
 assert.equal(readDiscordLinkState(value,'secret',1001).owner,owner);
 assert.equal(readDiscordLinkState(value,'secret',1001).flowId,'pkce-flow');
 for(const bad of [value+'x',value.split('.')[0]+'.'+'a'.repeat(43),'',undefined]) assert.equal(readDiscordLinkState(bad,'secret',1001),null);
 assert.equal(readDiscordLinkState(value,'other',1001),null);
 assert.equal(readDiscordLinkState(value,'secret',601001),null);
 assert.equal(readDiscordLinkState(value,'secret',-1000),null);
});
test('unlink never removes the only usable login method',()=>{
 assert.equal(canUnlinkDiscord({identities:[{provider:'discord'}]}),false);
 assert.equal(canUnlinkDiscord({identities:[{provider:'discord'},{provider:'email'}]}),false);
 assert.equal(canUnlinkDiscord({identities:[{provider:'discord'},{provider:'email'}],email_confirmed_at:'2026-10-15'}),true);
 assert.equal(canUnlinkDiscord({identities:[{provider:'discord'},{provider:'google'}]}),true);
 assert.equal(canUnlinkDiscord({identities:[{provider:'google'}]}),false);
});
test('the requested provider is signed with the owner binding and unsupported providers are refused',()=>{
 const google=createDiscordLinkState(owner,'secret',1000,'google-flow','google');
 assert.equal(readDiscordLinkState(google,'secret',1001).provider,'google');
 assert.equal(readDiscordLinkState(google,'secret',1001).flowId,'google-flow');
 const [payload,signature]=google.split('.');
 const altered=JSON.parse(Buffer.from(payload,'base64url').toString());
 altered.provider='discord';
 assert.equal(readDiscordLinkState(Buffer.from(JSON.stringify(altered)).toString('base64url')+'.'+signature,'secret',1001),null);
 assert.throws(()=>createDiscordLinkState(owner,'secret',1000,null,'other'));
});
