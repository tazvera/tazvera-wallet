// Keeps the service-worker cache name in step with the files it precaches.
//
//   node scripts/cache-guard.mjs --check   fails if a precached file changed but CACHE in sw.js did not
//   node scripts/cache-guard.mjs --write   run after changing a precached file: bumps CACHE in sw.js
//                                          (e.g. tazvera-v9-107 -> tazvera-v9-108) and updates sw-cache.json
//
// The precache list is CORE in sw.js. Every file in it is hashed (path and bytes), except "/" which is a page route.
import { readFileSync, writeFileSync, existsSync } from "node:fs";
import { createHash } from "node:crypto";
import vm from "node:vm";
import { fileURLToPath } from "node:url";
import path from "node:path";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const swPath = path.join(root, "sw.js");
const manifestPath = path.join(root, "sw-cache.json");

function swInfo() {
  const sw = readFileSync(swPath, "utf8");
  const cache = /var CACHE = "([^"]+)";/.exec(sw);
  const core = /var CORE = (\[[\s\S]*?\]);/.exec(sw);
  if (!cache || !core) throw new Error("sw.js: CACHE or CORE not found");
  const list = vm.runInNewContext("(" + core[1] + ")", {});
  return { sw, cache: cache[1], files: list.filter((p) => p !== "/") };
}

function hashFiles(files) {
  const h = createHash("sha256");
  for (const p of [...files].sort()) {
    const abs = path.join(root, p);
    h.update(p + "\0");
    h.update(existsSync(abs) ? readFileSync(abs) : Buffer.from("<missing>"));
    h.update("\0");
  }
  return h.digest("hex");
}

function bump(version) {
  const m = /^(.*-)(\d+)$/.exec(version);
  if (!m) throw new Error("CACHE name must end in a number: " + version);
  return m[1] + (Number(m[2]) + 1);
}

const mode = process.argv[2];
const { sw, cache, files } = swInfo();
const hash = hashFiles(files);
console.log("cache hash diagnostic: " + hash);
const manifest = existsSync(manifestPath) ? JSON.parse(readFileSync(manifestPath, "utf8")) : null;

if (mode === "--write") {
  let version = cache;
  if (manifest && manifest.hash !== hash) {
    version = bump(cache);
    writeFileSync(swPath, sw.replace(/var CACHE = "[^"]+";/, `var CACHE = "${version}";`));
    console.log(`CACHE ${cache} -> ${version}`);
  } else {
    console.log(`CACHE stays ${cache}`);
  }
  writeFileSync(manifestPath, JSON.stringify({ version, hash, files: files.length }, null, 2) + "\n");
  process.exit(0);
}

// --check (default)
const ok = manifest && manifest.hash === hash && manifest.version === cache;
if (ok) {
  console.log(`cache guard OK: ${cache} matches ${files.length} precached files`);
  process.exit(0);
}
if (!manifest) console.log("sw-cache.json is missing. Run: node scripts/cache-guard.mjs --write");
else if (manifest.hash !== hash) console.log(`A precached file changed, but the cache name did not. Run: node scripts/cache-guard.mjs --write (CACHE is ${cache})`);
else console.log(`sw-cache.json says ${manifest.version} but sw.js says ${cache}. Run: node scripts/cache-guard.mjs --write`);
process.exit(1);
