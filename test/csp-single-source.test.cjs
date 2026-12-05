/* Tazvera wallet · the connect-src list comes from one generator, and every network endpoint is in it (A).
   Run: node --test test/csp-single-source.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const connectOf = (text) => (text.match(/connect-src[^;"]*/) || [""])[0].split(/\s+/).slice(2);

test("index.html and vercel.json match the generator", () => {
  execFileSync(process.execPath, [path.join(root, "scripts/build-csp.mjs"), "--check"], { stdio: "pipe" });
});

test("both files list the same connect-src origins", () => {
  const html = connectOf(read("index.html"));
  const vercel = connectOf(read("vercel.json"));
  assert.deepEqual([...html].sort(), [...vercel].sort());
});

test("every network RPC, alternate and explorer is allowed", () => {
  const NETS = vm.runInNewContext(read("app/browser/networks/networks.js") + ";NETS", { CG: {}, SHMLOGO: "" });
  const allowed = new Set(connectOf(read("index.html")));
  const missing = [];
  for (const [k, n] of Object.entries(NETS)) {
    for (const u of [n.rpc, ...(n.alt || []), n.exp].filter(Boolean)) {
      if (!allowed.has(new URL(u).origin)) missing.push(k + " " + u);
    }
  }
  assert.deepEqual(missing, []);
});

test("Arbitrum has a second endpoint for fallback", () => {
  const NETS = vm.runInNewContext(read("app/browser/networks/networks.js") + ";NETS", { CG: {}, SHMLOGO: "" });
  assert.ok(Array.isArray(NETS.arbitrum.alt) && NETS.arbitrum.alt.length >= 1);
});
