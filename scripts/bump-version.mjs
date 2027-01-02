// Bumps the patch part of APP_VERSION in app/js/00-config.js by one.
//
//   node scripts/bump-version.mjs
//
// Run by .github/workflows/version.yml after every merge into main, so the version
// grows on its own (0.1.0 -> 0.1.1 -> 0.1.2 ...) and nobody types it by hand.
// The APK versionCode follows the same number (android/app/build.gradle):
//   versionCode = major * 10000 + minor * 100 + patch.
//
// The file is the only place the version lives (test/version.test.cjs checks that).
// After the bump, run `node scripts/cache-guard.mjs --write`, because 00-config.js is
// in the service-worker precache list (CORE in sw.js).
import { readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), "..");
const cfgPath = path.join(root, "app/js/00-config.js");

const cfg = readFileSync(cfgPath, "utf8");
const m = /var APP_VERSION="(\d+)\.(\d+)\.(\d+)";/.exec(cfg);
if (!m) throw new Error("APP_VERSION not found in app/js/00-config.js");

const major = m[1];
const minor = m[2];
const patch = Number(m[3]);
const next = `${major}.${minor}.${patch + 1}`;

writeFileSync(cfgPath, cfg.replace(m[0], `var APP_VERSION="${next}";`));
console.log(`APP_VERSION ${major}.${minor}.${patch} -> ${next}`);
