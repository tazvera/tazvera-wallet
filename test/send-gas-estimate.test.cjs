/* Tazvera wallet · no guessed gas limit. Run with: node --test test/send-gas-estimate.test.cjs
   If eth_estimateGas fails, the send must not use a fixed 21,000 or 65,000 limit. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/10-send.js"), "utf8");

test("no fixed gas limit is used when the estimate fails", () => {
  assert.doesNotMatch(src, /21000:65000/, "the 21,000/65,000 fallback is back");
});

test("a failed estimate throws, so the fee is cleared and the send is refused", () => {
  assert.match(src, /if\(gas==null\)throw new Error\("fee estimate failed"\)/);
});
