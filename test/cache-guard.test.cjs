// The service-worker cache name must change whenever a precached file changes (scripts/cache-guard.mjs).
const test = require("node:test");
const assert = require("node:assert/strict");
const { spawnSync } = require("node:child_process");
const path = require("node:path");

test("sw.js CACHE matches the precached files (run: node scripts/cache-guard.mjs --write)", () => {
  const r = spawnSync(process.execPath, [path.join(__dirname, "..", "scripts", "cache-guard.mjs"), "--check"], { encoding: "utf8" });
  assert.equal(r.status, 0, r.stdout + r.stderr);
});
