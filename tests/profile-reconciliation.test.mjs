import test from "node:test";
import assert from "node:assert/strict";
import { spotifyReference, identityError, publicProfile } from "../src/components/account/profile-design/profile-save-model.ts";
import { validProfileLink } from "../src/components/account/profile-design/profile-link-model.ts";
import { friendAction } from "../src/components/account/profile-design/profile-friend-model.ts";

test("Spotify references canonicalize sharing parameters and reject malicious or unsupported destinations", () => {
  const url = "https://open.spotify.com/playlist/37i9dQZF1DZ06evO3eIivx?si=test";
  assert.equal(spotifyReference(url).url, url.split("?")[0]);
  for (const input of ["https://open.spotify.com.evil.test/playlist/37i9dQZF1DZ06evO3eIivx", "javascript:alert(1)", "https://open.spotify.com/artist/37i9dQZF1DZ06evO3eIivx", "https://secret@open.spotify.com/track/37i9dQZF1DZ06evO3eIivx"]) assert.equal(spotifyReference(input), null);
});
test("required identity rejects impossible/future birthdays while preserving optional private names", () => {
  const identity = { displayName:"Player", firstName:"", lastName:"", bio:"", dob:"2000-02-29", location:"" };
  assert.equal(identityError(identity,"2026-10-13"), "");
  for (const dob of ["2016-10-13", "2011-10-13", "2007-10-13"]) assert.equal(identityError({...identity,dob},"2026-10-13"), "");
  for (const dob of ["", "2001-02-29", "2026-10-14"]) assert.ok(identityError({...identity,dob},"2026-10-13"));
  assert.ok(identityError({...identity,displayName:" "},"2026-10-13"));
});
test("visitor projection strips private fields, unexpected provider fields, deleted and duplicate favourites", () => {
  const draft = { identity:{displayName:"Player",firstName:"SecretFirst",lastName:"SecretLast",dob:"2000-01-01",birthdayWishes:true,bio:"Hello",pronouns:"none",location:"",avatar:""}, theme:{start:"#ffffff",end:"#ffaaaa",text:"#111111",mode:"light"},character:{id:"none",name:"No character",category:"Others",src:null},socials:{github:{username:"player",url:"https://github.com/player",token:"SECRET"},unknown:{username:"secret",url:"https://x.test"}},gaming:{},favorites:["deleted","one","one"],spotify:"" };
  const projected = publicProfile(draft,["one"]);
  assert.deepEqual(projected.favorites,["one"]);
  for (const secret of ["SecretFirst","SecretLast","2000-01-01","SECRET","birthdayWishes","unknown"]) assert.equal(JSON.stringify(projected).includes(secret),false);
  assert.equal(draft.identity.firstName,"SecretFirst");
  draft.socials.github.verificationExample = true;
  assert.equal(publicProfile(draft,["one"]).socials.github.verificationExample,true);
  assert.equal(JSON.stringify(publicProfile(draft,["one"])).includes("SECRET"),false);
  draft.socials.github.verificationExample = "verified";
  assert.equal(publicProfile(draft,["one"]).socials.github.verificationExample,undefined);
});
test("platform links reject mismatched hosts, credentials and non-profile paths", () => {
  assert.equal(validProfileLink("twitch","https://www.twitch.tv/player"),true);
  assert.equal(validProfileLink("kick","https://kick.com/player"),true);
  assert.equal(validProfileLink("website","https://example.org/page?q=hello"),true);
  for (const link of ["https://github.com.evil.test/player","https://github.com/login","https://user:pass@github.com/player","https://instagram.com/player"]) assert.equal(validProfileLink("github",link),false);
});
test("friend requests cannot become friendship without incoming acceptance and blocking removes group memberships", () => {
  const empty = {friends:[],requests:[],blocked:[],groups:[]};
  const outgoing = friendAction(empty,"member","send");
  assert.deepEqual(outgoing.friends,[]);
  assert.equal(friendAction(outgoing,"member","accept"),outgoing);
  assert.equal(friendAction(outgoing,"member","send"),outgoing);
  const accepted = friendAction({...empty,requests:[{username:"member",direction:"incoming"}]},"member","accept");
  const blocked = friendAction({...accepted,groups:[{id:"group",name:"Friends",members:["member"]}]},"member","block");
  assert.deepEqual(blocked.friends,[]); assert.deepEqual(blocked.groups[0].members,[]);
  assert.equal(friendAction(blocked,"member","send"),blocked);
  const unblocked = friendAction(blocked,"member","unblock");
  assert.deepEqual(unblocked.friends,[]); assert.deepEqual(unblocked.blocked,[]);
});
