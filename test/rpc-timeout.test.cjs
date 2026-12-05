/* Tazvera wallet · every RPC call has a 15 s timeout (M10). Run with: node --test test/rpc-timeout.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");
const prov = src.slice(src.indexOf("function prov()"), src.indexOf("\n", src.indexOf("function prov()")));

test("prov() builds a FetchRequest with a timeout of 15 s or less", () => {
  assert.match(prov, /new E\.FetchRequest\(/);
  const m = prov.match(/rq\.timeout=(\d+)/);
  assert.ok(m, "timeout set");
  assert.ok(Number(m[1]) > 0 && Number(m[1]) <= 15000);
  assert.match(prov, /new E\.JsonRpcProvider\(rq,/);
});

test("with the bundled ethers, the timeout set on the request is the one the provider uses", () => {
  const fs2 = require("node:fs"), vm = require("node:vm");
  const ctx = { window: {}, console, setTimeout, clearTimeout, queueMicrotask, AbortController, fetch };
  ctx.globalThis = ctx; vm.createContext(ctx);
  vm.runInContext(fs2.readFileSync(path.join(__dirname, "..", "ethers.min.js"), "utf8"), ctx);
  const E = ctx.ethers || ctx.window.ethers;
  const rq = new E.FetchRequest("https://example.invalid"); rq.timeout = 15000;
  const p = new E.JsonRpcProvider(rq, 56, { staticNetwork: true });
  assert.equal(p._getConnection().timeout, 15000);
});
