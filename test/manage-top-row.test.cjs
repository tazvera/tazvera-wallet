/* Manage tokens: the top row is a card per token that is on (all networks), above the network chips. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/tokens/add-token.js"), "utf8");

test("the sheet puts the top cards above the network chips", () => {
  const sheetLine = src.split("\n").find(l => l.includes("esc(t(\"manTok\"))"));
  assert.ok(sheetLine, "sheet line not found");
  assert.ok(sheetLine.indexOf("mtTopHTML()") < sheetLine.indexOf("+chips+"), "cards must come before chips");
});

test("the top cards read only the shown lists for BNB, Ethereum and Solana", () => {
  const fn = src.slice(src.indexOf("function mtTopHTML("));
  assert.match(fn, /shownBuiltins\("0x38"\)/);
  assert.match(fn, /shownBuiltins\("0x1"\)/);
  assert.match(fn, /shownSolana\(\)/);
});

test("the empty state uses the existing Manage tokens note", () => {
  const fn = src.slice(src.indexOf("function mtTopHTML("));
  assert.match(fn, /t\("manTokNote"\)/);
});
