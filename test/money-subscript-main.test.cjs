/* Tazvera wallet · money() without a unit (₹ or $): a tiny amount writes its zeros as a subscript count.
   Token quantities (with a unit) are not changed. Run: node --test test/money-subscript-main.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const core = fs.readFileSync(path.join(ROOT, "app/js/02-core.js"), "utf8");

// pxMoney and money are loaded from the real source (no copy), with only the currency getter provided.
function load(currency) {
  const start = core.indexOf("function pxMoney(p)");
  const end = core.indexOf("function ago(ts)");
  assert.ok(start > 0 && end > start, "pxMoney and money are in 02-core.js");
  const ctx = { curC: () => currency };
  vm.createContext(ctx);
  vm.runInContext(core.slice(start, end), ctx);
  return ctx.money;
}
const inr = load("inr");
const usd = load("usd");

test("a tiny money amount (no unit) writes its zeros as a subscript count", () => {
  assert.equal(inr(0.000005), "₹ 0.0₅5");
  assert.equal(usd(0.000005), "$0.0₅5");
});

test("zero stays 0.00", () => {
  assert.equal(inr(0), "₹ 0.00");
  assert.equal(usd(0), "$0.00");
});

test("a token quantity with a unit is not changed", () => {
  assert.equal(inr(5, "SHM"), "5.00 SHM");
  assert.equal(inr(0.000005, "SHM"), "0.000005 SHM");
});

test("an amount of 1 or more keeps normal money format", () => {
  assert.equal(inr(5), "₹ 5.00");
});
