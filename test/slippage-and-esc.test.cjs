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

test("the saved slippage is loaded only when it is one of the choices", () => {
  const src = read("app/swap/swap-panel.js");
  assert.match(src, /var SLIP_CHOICES=\[10n,50n,100n\];/);
  // load runs after the choices list is defined, and compares numbers (the choices are BigInt)
  const iChoices = src.indexOf("var SLIP_CHOICES=");
  const iLoad = src.indexOf('localStorage.getItem("cp3_swap_slip")');
  assert.ok(iLoad > iChoices, "load comes after the choices list");
  assert.match(src, /SLIP_CHOICES\.map\(Number\)\.indexOf\(savedSlip\)>=0/);
});

test("picking a slippage saves it", () => {
  const src = read("app/swap/swap-panel.js");
  assert.match(src, /localStorage\.setItem\("cp3_swap_slip",String\(Number\(SLIP_BPS\)\)\)/);
});
