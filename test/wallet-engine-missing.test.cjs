/* Tazvera wallet · if the ethers library did not load, window.CPW still exists: it reports an empty,
   locked wallet and refuses real actions with a clear message (M2). Run: node --test test/wallet-engine-missing.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");

function load() {
  const sandbox = { window: {}, localStorage: { getItem: () => null, setItem() {}, removeItem() {} }, console };
  sandbox.window = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(src, sandbox);
  return sandbox;
}

test("CPW exists when ethers is missing and says the wallet is empty and locked", () => {
  const w = load();
  assert.equal(typeof w.CPW, "object");
  assert.equal(w.CPW.has(), false);
  assert.equal(w.CPW.unlocked(), false);
  assert.equal(w.CPW.address(), "");
});

test("real actions fail with the engine message, not an undefined error", async () => {
  const w = load();
  await assert.rejects(w.CPW.unlock("123456"), (e) => e.code === -32603 && /did not load/.test(e.message));
  await assert.rejects(w.CPW.create("123456"), (e) => /did not load/.test(e.message));
  assert.throws(() => w.CPW.approveTransaction({}, {}), (e) => /did not load/.test(e.message));
});

test("the provider exists and refuses requests", async () => {
  const w = load();
  assert.equal(w.tazveraProvider.isCpWallet, true);
  await assert.rejects(w.tazveraProvider.request({ method: "eth_sendTransaction", params: [] }), (e) => /did not load/.test(e.message));
});
