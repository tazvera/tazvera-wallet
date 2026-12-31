/* Solana Receive sheet: lists only the Solana tokens that are on (like the other networks), keyed by mint. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/features/solana.js"), "utf8");

test("the send page lists SOL, USDC and the shown tokens, not the whole Solana list", () => {
  const fn = src.slice(src.indexOf("function solPgKeys("), src.indexOf("function solPgKeys(") + 300);
  assert.match(fn, /shownSolana\(\)\.forEach/);
  assert.ok(!/SOL_TOKEN_LIST\.map/.test(fn));
});

test("row ids use the mint, so custom tokens (same symbol) do not clash", () => {
  assert.ok(!/solListRowId\(k\.symbol\)/.test(src));
  assert.match(src, /solListRowId\(k\.mint\)/);
});
