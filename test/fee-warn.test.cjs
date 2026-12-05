/* The high-fee warning compares the fee in money (₹50 or $1), not in coins, so it means the same on
   every chain. Runs the real highFee() from app/js/10-send.js. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const src = fs.readFileSync(path.join(__dirname, "../app/js/10-send.js"), "utf8");
const feeWarnLine = src.split("\n").find(l => l.startsWith("var FEE_WARN="));
const highFeeLine = src.split("\n").find(l => l.startsWith("function highFee("));
assert.ok(feeWarnLine && highFeeLine, "FEE_WARN / highFee not found");

function run({ fee, price, cur }) {
  const ctx = { S: { snd: { fee: fee } }, npx: () => price, curC: () => cur };
  vm.createContext(ctx);
  vm.runInContext(feeWarnLine + "\n" + highFeeLine + ";this.highFee=highFee;", ctx);
  return ctx.highFee();
}

test("INR: a fee above ₹50 warns, a fee below does not", () => {
  assert.equal(run({ fee: 5, price: 20, cur: "inr" }), true);   // 5 SHM at ₹20 = ₹100
  assert.equal(run({ fee: 0.001, price: 300000, cur: "inr" }), true); // 0.001 ETH at ₹3,00,000 = ₹300
  assert.equal(run({ fee: 5, price: 1, cur: "inr" }), false);    // 5 AVAX at ₹1 = ₹5
});

test("the same coin amount means different money on each chain", () => {
  assert.equal(run({ fee: 5, price: 1, cur: "inr" }), false);    // 5 CELO: no warning
  assert.equal(run({ fee: 5, price: 20, cur: "inr" }), true);    // 5 SHM: warning
});

test("USD: a fee above $1 warns", () => {
  assert.equal(run({ fee: 0.01, price: 3000, cur: "usd" }), true);  // $30
  assert.equal(run({ fee: 0.0001, price: 3000, cur: "usd" }), false); // $0.30
});

test("no price or no fee: no warning (cannot judge)", () => {
  assert.equal(run({ fee: 5, price: null, cur: "inr" }), false);
  assert.equal(run({ fee: null, price: 20, cur: "inr" }), false);
});
