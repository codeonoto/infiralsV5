// Loopback-only durable feedback database. Never loads any hosted database configuration.
import fs from "node:fs/promises";
import path from "node:path";
import net from "node:net";
import { randomBytes } from "node:crypto";
import EmbeddedPostgres from "embedded-postgres";
import pg from "pg";

const root = path.resolve(import.meta.dirname, "..");
const folder = path.join(root, "output", "qa", "content-feedback");
await fs.mkdir(folder, { recursive: true });
const runtimePath = path.join(folder, "runtime.json");
let runtime;
try { runtime = JSON.parse(await fs.readFile(runtimePath, "utf8")); }
catch (error) {
  if (error.code !== "ENOENT") throw error;
  const socket = net.createServer();
  await new Promise(resolve => socket.listen(0, "127.0.0.1", resolve));
  const port = socket.address().port;
  await new Promise(resolve => socket.close(resolve));
  runtime = { port, adminPassword: randomBytes(32).toString("hex"), writerPassword: randomBytes(32).toString("hex"), secret: randomBytes(48).toString("hex") };
  await fs.writeFile(runtimePath, JSON.stringify(runtime), { mode: 0o600 });
}
if (!Number.isInteger(runtime.port) || runtime.port < 1024 || runtime.port > 65535) throw new Error("Invalid local database port");
const connection = { host: "127.0.0.1", port: runtime.port, user: "postgres", password: runtime.adminPassword, database: "postgres", connectionTimeoutMillis: 3000 };
let db = new pg.Client(connection);
let running = false;
try { await db.connect(); running = true; }
catch { await db.end().catch(() => {}); }
let postgres;
if (!running) {
  postgres = new EmbeddedPostgres({ databaseDir: path.join(folder, "database"), user: "postgres", password: runtime.adminPassword, port: runtime.port, persistent: true, initdbFlags: ["--encoding=UTF8"], postgresFlags: ["-c", "listen_addresses=127.0.0.1"], onLog: () => {}, onError: () => {} });
  try { await fs.access(path.join(folder, "database", "PG_VERSION")); }
  catch { await postgres.initialise(); }
  await postgres.start();
  db = new pg.Client(connection); await db.connect();
}
await db.query("do $$ begin if not exists(select from pg_roles where rolname='anon') then create role anon nologin; end if; if not exists(select from pg_roles where rolname='authenticated') then create role authenticated nologin; end if; end $$");
await db.query(await fs.readFile(path.join(root, "supabase", "migrations", "20261020092212_article_feedback.sql"), "utf8"));
if (!(await db.query("select 1 from pg_roles where rolname='content_feedback_local'")).rowCount) {
  // Password contains generated hex only, never user-provided SQL.
  await db.query("create role content_feedback_local login password '" + runtime.writerPassword + "' in role content_feedback_writer");
}
await db.end();
const writerUrl = "postgresql://content_feedback_local:" + runtime.writerPassword + "@127.0.0.1:" + runtime.port + "/postgres";
const values = { CONTENT_FEEDBACK_ENABLED: "true", CONTENT_FEEDBACK_DATABASE_URL: writerUrl, CONTENT_FEEDBACK_ORIGIN: "http://127.0.0.1:3001", CONTENT_FEEDBACK_SECRET: runtime.secret };
const envPath = path.join(root, ".env.local");
let env = await fs.readFile(envPath, "utf8").catch(error => { if (error.code === "ENOENT") return ""; throw error; });
for (const [name, value] of Object.entries(values)) {
  const pattern = new RegExp("^" + name + "=.*$", "m");
  env = pattern.test(env) ? env.replace(pattern, name + "=" + value) : env.trimEnd() + "\n" + name + "=" + value + "\n";
}
await fs.writeFile(envPath, env);
console.log("Local feedback database ready on loopback; port 3001 configuration updated. Hosted services untouched.");
if (postgres) {
  let stopping = false;
  async function stop() { if (stopping) return; stopping = true; await postgres.stop(); process.exit(0); }
  process.on("SIGINT", stop); process.on("SIGTERM", stop);
  setInterval(() => {}, 60_000);
}

