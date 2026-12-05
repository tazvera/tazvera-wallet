/* Tazvera wallet · app requests have a timeout (M19). Run with: node --test test/fetch-timeout.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const cfg = fs.readFileSync(path.join(root, "app/js/00-config.js"), "utf8");
const helper = cfg.slice(cfg.indexOf("function tzFetch("), cfg.indexOf("\n", cfg.indexOf("function tzFetch(")));

test("tzFetch passes an abort signal and aborts a request that never answers", async () => {
  const ctx = { AbortController, setTimeout, clearTimeout, Object, fetch: (url, o) => new Promise((res, rej) => { o.signal.addEventListener("abort", () => rej(new Error("aborted"))) }) };
  vm.createContext(ctx);
  vm.runInContext(helper + "\n;this.tzFetch=tzFetch;", ctx);
  await assert.rejects(ctx.tzFetch("/api/price", {}, 30), /aborted/);
});

test("tzFetch clears its timer when the request answers", async () => {
  let cleared = 0;
  const ctx = { AbortController, setTimeout, clearTimeout: (t) => { cleared++; clearTimeout(t) }, Object, fetch: async () => ({ ok: true }) };
  vm.createContext(ctx);
  vm.runInContext(helper + "\n;this.tzFetch=tzFetch;", ctx);
  const r = await ctx.tzFetch("/api/price");
  assert.equal(r.ok, true);
  assert.equal(cleared, 1);
});

test("the assistant and voice requests get the longer 30 s limit", () => {
  assert.match(helper, /\/\\\/api\\\/\(ai\|tts\)\/\.test\(String\(url\)\)\?30000:15000/);
});

test("no app file calls fetch() directly any more, except the assistant request owned by its own change", () => {
  const files = ["app/js/02-core.js", "app/js/20-faucet-security.js", "app/js/26-v8-trust.js", "app/js/27-ai.js", "app/js/30-render-boot.js", "app/js/features/chart.js", "app/browser/dapps/dapps.js"];
  for (const f of files) {
    const t = fs.readFileSync(path.join(root, f), "utf8");
    assert.doesNotMatch(t, /(^|[^\w.])fetch\(/m, f + " still calls fetch() directly");
  }
});
