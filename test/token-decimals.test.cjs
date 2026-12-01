/* Tazvera wallet · token decimals. Run with: node --test test/token-decimals.test.cjs
   0 decimals is a valid value and must stay 0; unknown values use 18. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/02-core.js"), "utf8");
const m = src.match(/function tokDec\(v\)\{[^}]*\}/);

test("tokDec keeps 0 and whole numbers 0..36", () => {
  assert.ok(m, "tokDec is defined in 02-core.js");
  const ctx = {};
  vm.runInNewContext(m[0], ctx);
  assert.equal(ctx.tokDec(0), 0);
  assert.equal(ctx.tokDec(6), 6);
  assert.equal(ctx.tokDec(36), 36);
  assert.equal(ctx.tokDec(undefined), 18);
  assert.equal(ctx.tokDec(NaN), 18);
  assert.equal(ctx.tokDec(37), 18);
  assert.equal(ctx.tokDec(1.5), 18);
  assert.equal(ctx.tokDec("0"), 18, "a string is not a number of decimals here; callers parse it first");
});

test("no fallback of the form dec||18 remains in the wallet code", () => {
  const files = ["app/js/02-core.js", "app/js/10-send.js", "app/js/12-request.js", "app/js/30-render-boot.js"];
  for (const f of files) {
    const t = fs.readFileSync(path.join(__dirname, "..", f), "utf8");
    assert.doesNotMatch(t, /\.dec\s*\|\|\s*18/, f + " still uses dec||18");
  }
});
