import { readdir, readFile, stat } from "node:fs/promises";
import { execFileSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

// Read-only inventory. Never load .env files, credentials or application records.
const root = fileURLToPath(new URL("../../", import.meta.url));
const relative = value => path.relative(root, value).replaceAll("\\", "/");

async function files(directory) {
  const entries = await readdir(directory, { withFileTypes: true }).catch(error => {
    if (error.code === "ENOENT") return [];
    throw error;
  });
  const result = [];
  for (const entry of entries) {
    if (entry.isSymbolicLink() || entry.name.startsWith(".")) continue;
    const filename = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await files(filename));
    else if (entry.isFile()) result.push(filename);
  }
  return result;
}

async function diskInventory(directory) {
  const names = await files(path.join(root, directory));
  let bytes = 0;
  const extensions = {};
  for (const filename of names) {
    const size = (await stat(filename)).size;
    bytes += size;
    const extension = path.extname(filename).toLowerCase() || "(none)";
    const group = extensions[extension] ??= { files: 0, bytes: 0 };
    group.files++;
    group.bytes += size;
  }
  return { directory, files: names.length, bytes, gib: Number((bytes / 2 ** 30).toFixed(3)), extensions };
}

const sourceFiles = (await files(path.join(root, "src"))).filter(filename => /\.(?:ts|tsx|mjs|js)$/.test(filename));
const workers = (await files(path.join(root, "workers"))).filter(filename => /\.(?:ts|mjs|js)$/.test(filename));
const environmentNames = new Set();
for (const filename of [...sourceFiles, ...workers]) {
  const source = await readFile(filename, "utf8");
  for (const match of source.matchAll(/\bprocess\.env\.([A-Z][A-Z0-9_]*)/g)) environmentNames.add(match[1]);
}
const migrations = (await files(path.join(root, "supabase/migrations"))).filter(filename => filename.endsWith(".sql"));
const authDependencies = [];
for (const filename of migrations) {
  const source = await readFile(filename, "utf8");
  if (/auth\.(?:users|sessions|uid)\b/.test(source)) authDependencies.push(relative(filename));
}
const profileServer = await readFile(path.join(root, "src/lib/member-profile/server.ts"), "utf8");
const status = execFileSync("git", ["status", "--porcelain=v1", "-z"], { cwd: root, encoding: "utf8", maxBuffer: 16 * 1024 * 1024 });
const counts = {};
const statusEntries = status.split("\0");
for (let index = 0; index < statusEntries.length; index++) {
  const entry = statusEntries[index];
  if (!entry) continue;
  const code = entry.slice(0, 2);
  counts[code] = (counts[code] ?? 0) + 1;
  if (/[RC]/.test(code)) index++; // The next NUL field is the original path.
}

console.log(JSON.stringify({
  generatedAt: new Date().toISOString(),
  mode: "read-only-local-inventory",
  remoteResourcesCreated: false,
  proposedFreeCompute: { region: "ap-mumbai-1", shape: "VM.Standard.A1.Flex", totalOcpus: 2, totalMemoryGb: 12, initialBootVolumeGb: 100, totalBootAndBlockVolumeCeilingGb: 200 },
  localDisk: await Promise.all([diskInventory("public"), diskInventory("assets")]),
  sourceFiles: sourceFiles.length,
  database: { migrationFiles: migrations.length, migrationsReferencingSupabaseAuth: authDependencies, profileHasHostedPoolerGuard: profileServer.includes(".pooler.supabase.com") },
  environmentNamesFromDirectSourceReferences: [...environmentNames].sort(),
  environmentInventoryLimitation: "Names only; excludes dynamic lookups and Worker binding declarations. Does not inspect configured values or live availability.",
  gitChangesByStatus: counts,
  gates: {
    oracleProvisioning: "PENDING: browser connection reports Local browser use disabled; no VM or cost estimate verified this turn",
    releaseSource: "PENDING: use a reviewed production baseline; current checkout contains existing work and private previews",
    databaseMigration: "PENDING: preserve Supabase Auth, roles, session verification and storage authorization",
    credentials: "PENDING: configure target secrets privately; do not copy them into reports or Git",
    architecture: "PENDING: verify every selected container has a working ARM64 image",
    restore: "PENDING: independent backup and isolated restore verification",
    zeroCost: "PENDING: review every resource and external service against free quotas",
    cutover: "PENDING: staging functional, access-control and performance checks"
  }
}, null, 2));
