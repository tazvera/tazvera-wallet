// Only one place in the app shows a Solana address, and it is always derived from the unlocked words.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
function walk(dir, out) {
  for (const f of fs.readdirSync(path.join(ROOT, dir))) {
    const rel = dir + "/" + f;
    if (fs.statSync(path.join(ROOT, rel)).isDirectory()) walk(rel, out);
    else if (/\.(js|html|css)$/.test(f) && !rel.startsWith("app/solana/")) out.push(rel);
  }
  return out;
}
const files = walk("app", []);

test("the Solana address is rendered in one function only (the Solana sheet)", () => {
  const solana = read("app/js/features/solana.js");
  const shows = files.filter((f) => /class="sola"/.test(read(f)));
  assert.deepEqual(shows, ["app/js/features/solana.js"]);
  assert.equal((solana.match(/function solCardHTML\(/g) || []).length, 1);
  assert.equal((solana.match(/solCardHTML\(/g) || []).length, 2, "the definition, then one call from the receive-only solRecvSheet (the send page has no QR)");
});

test("a saved Solana address is never read back for display", () => {
  for (const f of files) assert.doesNotMatch(read(f), /solStored\(/, f + " must not read a saved address");
  for (const f of files) {
    if (f !== "app/js/features/solana.js") assert.doesNotMatch(read(f), /tz_sol_/, f + " must not touch the saved key");
  }
});

test("the address comes from the unlocked words (solNow derives it and overwrites any saved copy)", () => {
  const solana = read("app/js/features/solana.js");
  assert.match(solana, /function solNow\(\)/);
  assert.match(solana, /CPW\.solAddress\(\)/);
  assert.match(solana, /localStorage\.removeItem\(key\);\s*localStorage\.setItem\(key,a\)/);
  assert.match(read("wallet.js"), /solAddress:function\(\)\{inSync\(\);var sol=window\.TAZVERA_SOL,s=solSeedHex\(\);/);
});

test("no screen shows the old wrong address", () => {
  for (const f of files) assert.doesNotMatch(read(f), /96KIALEf/, f);
});
