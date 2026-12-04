#!/usr/bin/env node
"use strict";
/* The BNB network is called "BNB Smart Chain". The coin stays "BNB", the testnet and opBNB keep their names. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");

const net = fs.readFileSync("app/browser/networks/networks.js", "utf8");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(net + "\n;this.NETS=NETS;", ctx);
const N = ctx.NETS;

assert.equal(N.bsc.name, "BNB Smart Chain", "mainnet name");
assert.equal(N.bsc.sym, "BNB", "the coin is still BNB");
assert.equal(N.bsc.chainId, "0x38", "chain id unchanged");
assert.equal(N["bsc-testnet"].name, "BNB Testnet", "testnet name unchanged");
assert.equal(N.opbnb.name, "opBNB", "opBNB name unchanged");

const files = ["app/browser/browser.js", "app/browser/dapps/dapps.js", "app/browser/dapps/catalog.json"];
for (const f of files) {
  const s = fs.readFileSync(f, "utf8");
  assert.ok(!/"BNB Chain"|on BNB Chain|for BNB Chain/.test(s), f + " still says BNB Chain");
  assert.ok(s.includes("BNB Smart Chain"), f + " uses the new name");
}
console.log("bnb name tests: ok");
