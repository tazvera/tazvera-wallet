/* Tazvera wallet · explorer links come from NetworkRegistry, not from the raw NETS table.
   Run: node --test test/registry-explorer.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const reg = read("app/browser/networks/networks.js");
const files = ["app/js/22-wallets-help-backup.js", "app/js/20-faucet-security.js", "app/js/30-render-boot.js"];

test("no sheet or history file reads the explorer field of NETS directly", () => {
  for (const f of files) {
    const src = read(f);
    assert.doesNotMatch(src, /\bn\.exp\b|N\(\)\.exp\b/, f + " still reads .exp");
  }
});

test("those files take the explorer from NetworkRegistry", () => {
  for (const f of files) {
    assert.match(read(f), /NetworkRegistry\.explorerOf\(/, f + " does not use the registry");
  }
});

test("the registry returns the explorer of a network by key, empty when unknown", () => {
  const ctx = { document: { getElementById: () => null, querySelectorAll: () => [], addEventListener() {} }, localStorage: { getItem: () => null, setItem() {} }, console };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(reg, ctx);
  assert.equal(ctx.NetworkRegistry.explorerOf("shardeum"), "https://explorer.shardeum.org");
  assert.equal(ctx.NetworkRegistry.explorerOf("no-such-net"), "");
});
