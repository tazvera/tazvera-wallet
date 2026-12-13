/* Solana Receive sheet: lists only the Solana tokens that are on (like the other networks), keyed by mint. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/features/solana.js"), "utf8");

test("the sheet lists shown tokens, not the whole Solana list", () => {
  const fn = src.slice(src.indexOf("function solListHTML("), src.indexOf("function solListHTML(") + 300);
  assert.match(fn, /shownSolana\(\)\.map/);
  assert.ok(!/SOL_TOKEN_LIST\.map/.test(fn));
});

test("row ids use the mint, so custom tokens (same symbol) do not clash", () => {
  assert.ok(!/solListRowId\(k\.symbol\)/.test(src));
  assert.match(src, /solListRowId\(k\.mint\)/);
});
