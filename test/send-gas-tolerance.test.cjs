/* Shardeum sends: the gas is re-quoted at send time. A re-quote within 20% of the approved price and limit
   is the same approval, and the approved numbers are what goes out. Run: node --test test/send-gas-tolerance.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const wallet = fs.readFileSync(path.join(ROOT, "wallet.js"), "utf8");

function loadGasClose() {
  const i = wallet.indexOf("function gasClose(");
  assert.ok(i > 0, "gasClose is defined in wallet.js");
  const j = wallet.indexOf("\nfunction ", i + 10);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(wallet.slice(i, j) + ";this.gasClose=gasClose;", ctx);
  return ctx.gasClose;
}
const gasClose = loadGasClose();

test("a re-quote 10% up or down is still the same approval", () => {
  assert.equal(gasClose("110000000000", "100000000000"), true);
  assert.equal(gasClose("90000000000", "100000000000"), true);
  assert.equal(gasClose("100000000000", "100000000000"), true);
});

test("a re-quote more than 20% away needs a new approval", () => {
  assert.equal(gasClose("125000000000", "100000000000"), false);
  assert.equal(gasClose("70000000000", "100000000000"), false);
});

test("exactly 20% is allowed; zero approved is never allowed", () => {
  assert.equal(gasClose("120000000000", "100000000000"), true);
  assert.equal(gasClose("1", "0"), false);
});

test("the approval keeps the approved price and limit", () => {
  assert.match(wallet, /SEND_PERMIT=\{base:txKey\(tx,""\),gp:gp,gl:gl,until:Date\.now\(\)\+30000\}/);
});

test("the send checks price and limit with gasClose and sends the approved numbers", () => {
  assert.match(wallet, /!gasClose\(gs\[0\],pm\.gp\)\|\|!gasClose\(gs\[1\],pm\.gl\)/);
  assert.match(wallet, /gasPrice:BigInt\(pm\.gp\),gasLimit:BigInt\(pm\.gl\)/);
  assert.ok(!/pm\.key!==/.test(wallet), "the old exact-match check is gone");
});
