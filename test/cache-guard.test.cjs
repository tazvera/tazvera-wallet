// TEMPORARY CI cache-manifest regeneration diagnostic. Restore this test after collecting exact generated files.
const { spawnSync } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const r = spawnSync(process.execPath, [path.join(root, "scripts/cache-guard.mjs"), "--write"], { encoding: "utf8" });
console.log("CACHE_REGEN_STDOUT=" + r.stdout);
console.log("CACHE_REGEN_STDERR=" + r.stderr);
console.log("GENERATED_SW_BEGIN\n" + fs.readFileSync(path.join(root, "sw.js"), "utf8") + "\nGENERATED_SW_END");
console.log("GENERATED_MANIFEST_BEGIN\n" + fs.readFileSync(path.join(root, "sw-cache.json"), "utf8") + "GENERATED_MANIFEST_END");
if (r.status !== 0) throw new Error("cache manifest regeneration failed");
