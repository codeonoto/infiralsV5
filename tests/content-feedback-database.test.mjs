// Requires: node scripts/run-content-feedback-local.mjs. Uses only its loopback database.
import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs/promises";
import path from "node:path";
import { randomBytes } from "node:crypto";
import pg from "pg";
import { FeedbackRepository } from "../src/lib/content/feedback-repository.mjs";
const runtime = JSON.parse(await fs.readFile(path.resolve("output/qa/content-feedback/runtime.json"), "utf8"));
const config = { host: "127.0.0.1", port: runtime.port, database: "postgres", user: "postgres", password: runtime.adminPassword };
const admin = new pg.Client(config); await admin.connect();
const repository = new FeedbackRepository("postgresql://content_feedback_local:" + runtime.writerPassword + "@127.0.0.1:" + runtime.port + "/postgres");
const ids = [], voters = [];
function sample() { const article = "TEST-" + randomBytes(10).toString("hex"), voter = randomBytes(32).toString("hex"); ids.push(article); voters.push(voter); return { article, voter }; }
test.after(async () => {
  await admin.query("delete from content_feedback.votes where article_id = any($1::text[])", [ids]);
  await admin.query("delete from content_feedback.write_limits where voter_hash = any($1::text[])", [voters]);
  await repository.close(); await admin.end();
});
test("32 simultaneous identical requests produce exactly one durable answer", async () => {
  const { article, voter } = sample();
  assert.deepEqual(await Promise.all(Array.from({ length: 32 }, () => repository.save(article, voter, "yes"))), Array(32).fill("yes"));
  assert.equal((await admin.query("select count(*)::int as n from content_feedback.votes where article_id=$1", [article])).rows[0].n, 1);
  assert.equal((await admin.query("select writes from content_feedback.write_limits where voter_hash=$1", [voter])).rows[0].writes, 1);
  assert.equal(await repository.read(article, voter), "yes");
  assert.equal(await repository.save(article, voter, "no"), "no");
  assert.equal((await admin.query("select count(*)::int as n from content_feedback.votes where article_id=$1", [article])).rows[0].n, 1);
  assert.equal(await repository.save(article, voter, null), null);
  assert.equal(await repository.read(article, voter), null);
});
test("new connections preserve answers and different browser identities are independent", async () => {
  const { article, voter } = sample(), other = sample().voter;
  await repository.save(article, voter, "yes"); await repository.save(article, other, "no");
  const client = new pg.Client({ ...config, user: "content_feedback_local", password: runtime.writerPassword }); await client.connect();
  try {
    assert.equal((await client.query("select content_feedback.read_vote($1,$2) as answer", [article, voter])).rows[0].answer, 1);
    assert.equal((await client.query("select content_feedback.read_vote($1,$2) as answer", [article, other])).rows[0].answer, 0);
  } finally { await client.end(); }
});
test("public roles cannot query votes or functions; writer has functions only", async () => {
  for (const role of ["anon", "authenticated", "content_feedback_local"]) {
    await admin.query("set role " + role);
    try {
      await assert.rejects(admin.query("select * from content_feedback.votes"), error => error.code === "42501");
      await assert.rejects(admin.query("select * from content_feedback.write_limits"), error => error.code === "42501");
      if (role !== "content_feedback_local") await assert.rejects(admin.query("select content_feedback.read_vote('TEST','" + "a".repeat(64) + "')"), error => error.code === "42501");
    } finally { await admin.query("reset role"); }
  }
});
test("change budget is enforced atomically and identical retries remain valid", async () => {
  const { article, voter } = sample(); await repository.save(article, voter, "yes");
  await admin.query("update content_feedback.write_limits set minute=floor(extract(epoch from clock_timestamp())/60)::bigint,writes=30 where voter_hash=$1", [voter]);
  assert.equal(await repository.save(article, voter, "yes"), "yes");
  await assert.rejects(repository.save(article, voter, "no"), /feedback_rate_limited/);
  assert.equal(await repository.read(article, voter), "yes");
});
