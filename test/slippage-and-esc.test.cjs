// Two small fixes: esc() escapes single quotes, and the swap slippage is saved across restarts.
// Run: node --test test/slippage-and-esc.test.cjs
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

function loadEsc() {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(read("app/js/02-core.js").match(/function esc\(x\)\{[^\n]*\}/)[0] + ";this.esc=esc;", ctx);
  return ctx.esc;
}

test("esc escapes single quotes as well as & < > \"", () => {
  const esc = loadEsc();
  assert.equal(esc("it's"), "it&#39;s");
  assert.equal(esc('<a href="x" data-q=\'y\'>&</a>'), "&lt;a href=&quot;x&quot; data-q=&#39;y&#39;&gt;&amp;&lt;/a&gt;");
  assert.equal(esc(null), "");
  assert.equal(esc(12), "12");
});

test("the saved slippage is loaded only when it is a whole value from 0.01 % to 5 %", () => {
  const src = read("app/swap/swap-panel.js");
  assert.match(src, /var SLIP_CHOICES=\[10n,50n,100n\];/);
  assert.match(src, /var SLIP_MIN_BPS=1,SLIP_MAX_BPS=500;/);
  // load runs after the limits are defined
  const iLimits = src.indexOf("var SLIP_MIN_BPS=");
  const iLoad = src.indexOf('localStorage.getItem("cp3_swap_slip")');
  assert.ok(iLoad > iLimits, "load comes after the limits");
  assert.match(src, /Number\.isInteger\(savedSlip\)&&savedSlip>=SLIP_MIN_BPS&&savedSlip<=SLIP_MAX_BPS/);
});

test("a custom slippage is checked against the same limits before it is saved", () => {
  const src = read("app/swap/swap-panel.js");
  assert.match(src, /id="tzSlipApply"/);
  assert.match(src, /bp<SLIP_MIN_BPS\|\|bp>SLIP_MAX_BPS/);
});

test("picking a slippage saves it", () => {
  const src = read("app/swap/swap-panel.js");
  assert.match(src, /localStorage\.setItem\("cp3_swap_slip",String\(Number\(SLIP_BPS\)\)\)/);
});
