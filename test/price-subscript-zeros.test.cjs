/* Tazvera wallet · small prices in Explore: 0.00000003 shows as 0.0₇3, never 0.00; 0 and 1+ use money().
   Run: node --test test/price-subscript-zeros.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ROOT = path.join(__dirname, "..");
const core = fs.readFileSync(path.join(ROOT, "app/js/02-core.js"), "utf8");
const explore = fs.readFileSync(path.join(ROOT, "app/js/24-explore.js"), "utf8");

function load(currency) {
  const src = core.slice(core.indexOf("function pxMoney(p)"), core.indexOf("function money(n,unit)"));
  const ctx = { curC: () => currency, money: (n) => "MONEY:" + n };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return ctx.pxMoney;
}
const inr = load("inr");
const usd = load("usd");

test("a tiny price writes its zeros as a subscript count, with 3 significant digits", () => {
  assert.equal(inr(0.00000003), "₹ 0.0₇3");
  assert.equal(inr(0.0000333), "₹ 0.0₄333");
  assert.equal(usd(0.00000003), "$0.0₇3");
});

test("a price that is not tiny keeps normal decimals", () => {
  assert.equal(inr(0.0333), "₹ 0.0333");
  assert.equal(inr(0.0001), "₹ 0.0001");
  assert.equal(inr(0.00012345), "₹ 0.000123");
});

test("a small negative keeps its sign", () => {
  assert.equal(inr(-0.00000003), "₹ -0.0₇3");
});

test("zero, 1 and above use money(), and a missing price is not 0.00", () => {
  assert.equal(inr(0), "MONEY:0");
  assert.equal(inr(1234.5), "MONEY:1234.5");
  assert.equal(inr(null), "MONEY:null");
});

test("Explore's market rows use pxMoney for the price", () => {
  assert.match(explore, /\(p\?esc\(pxMoney\(p\)\):pxSlot\(\)\)/);
});

test("the Shardeum row reads its own price, not the active network's coin (S.inr is ETH on Ethereum)", () => {
  assert.match(explore, /shmP=\(C==="usd"\?shm\.usd:shm\.inr\)>0/);
  assert.doesNotMatch(explore, /\["SHM",dpx\(\)/, "the SHM row must not use dpx()");
});

test("when the Shardeum price arrives, the Explore screen is drawn again", () => {
  assert.match(core, /S\.shm=q;if\(S\.tab==="exp"&&typeof render==="function"\)render\(\);/);
});

// money() without a unit (₹ or $ amounts: prices, totals, rows) uses the same rule; a unit (token quantity) does not change.
function loadMoney(currency) {
  const src = core.slice(core.indexOf("function money(n,unit)"), core.indexOf("\n", core.indexOf("return unit===\"\"?q:q+\" \"+unit}")));
  const ctx = { curC: () => currency, pxMoney: (p) => inrOrUsdPx(p, currency) };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return ctx.money;
}
// the real pxMoney from 02-core.js, for the same currency
function inrOrUsdPx(p, currency) {
  const src = core.slice(core.indexOf("function pxMoney(p)"), core.indexOf("function money(n,unit)"));
  const ctx = { curC: () => currency, money: (n) => loadMoney(currency)(n) };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return ctx.pxMoney(p);
}
test("money() with no unit: 0 is 0.00, tiny amounts get the subscript, 1 and above are unchanged", () => {
  const m = loadMoney("inr");
  assert.equal(m(0), "₹ 0.00");
  assert.equal(m(0.000005), "₹ 0.0₅5");
  assert.equal(m(0.00000614), "₹ 0.0₅614");
  assert.equal(m(1234.5), "₹ 1,234.50");
});
test("money() with a unit (token quantity) keeps its own rule", () => {
  const m = loadMoney("inr");
  assert.equal(m(0.5, "PYTH"), "0.50 PYTH");
  assert.equal(m(0.000005, "PYTH"), "0.000005 PYTH");
});
