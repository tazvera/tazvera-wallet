/* Speed up a pending transaction: same nonce, higher price (at least +10% and at least current x 1.3).
   The approval is bound to the nonce. Run: node --test test/speed-up.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(ROOT, p), "utf8");
const hw = read("app/js/22-wallets-help-backup.js");
const core = read("app/js/02-core.js");
const handler = read("app/js/30-render-boot.js");
const wallet = read("wallet.js");
const i18n = read("app/js/01-i18n.js");

function loadSpeedPrice() {
  const i = hw.indexOf("function speedPrice(");
  assert.ok(i > 0, "speedPrice is defined");
  const j = hw.indexOf("\n", i);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(hw.slice(i, j) + ";this.speedPrice=speedPrice;", ctx);
  return ctx.speedPrice;
}
const speedPrice = loadSpeedPrice();
const B = BigInt;

test("the speed-up price is at least 10% above the old price", () => {
  assert.equal(speedPrice(B(1000), B(500)), 1101n); // old*1.1 + 1 beats current*1.3 = 650
});

test("the speed-up price is at least the current price x 1.3", () => {
  assert.equal(speedPrice(B(1000), B(2000)), 2600n); // current*1.3 = 2600 beats old*1.1
});

test("a Speed up button is on pending rows only, and its tap goes to speedUp, not the explorer", () => {
  assert.match(core, /x\.st==="pending"&&x\.hash\?'<button data-speed="'/);
  assert.match(handler, /\[data-speed\]/);
  assert.match(handler, /if\(d\.speed\)\{speedUp\(d\.speed\);return\}/);
});

test("the approval is bound to the nonce, and the send passes it", () => {
  assert.match(wallet, /String\(t\.nonce==null\?"":t\.nonce\)\]\.join\("\|"\)/);
  assert.match(wallet, /nonce:t\.nonce==null\?BigInt\(await prov\(\)\.send\("eth_getTransactionCount",\[W\.address,"latest"\]\)\):BigInt\(t\.nonce\)/);
});

test("the speed-up strings exist in English and Hindi", () => {
  for (const k of ["speedUp", "speedConfirm", "speedGone", "speedSent"]) {
    assert.match(i18n, new RegExp(k + ':"[^"]+"'));
  }
  assert.match(i18n, /speedUp:"Speed up"/);
  assert.match(i18n, /speedUp:"तेज़ करें"/);
});
