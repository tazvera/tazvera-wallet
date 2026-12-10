/* Add a token: address must be 0x + 40 hex; symbol and decimals are read from the chain; a token already in a
   built-in list or already saved is refused; identity is the address (same symbol, different address is allowed). */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const add = fs.readFileSync(path.join(root, "app/tokens/add-token.js"), "utf8");

test("address must be 0x + 40 hex, else refused before any call", () => {
  assert.match(add, /if\(!\/\^0x\[0-9a-fA-F\]\{40\}\$\/\.test\(a\)\)\{\$\("tE"\)\.textContent=t\("eAddr"\);return\}/);
});

test("symbol and decimals come from the chain (symbol() and decimals() calls)", () => {
  assert.match(add, /data:"0x95d89b41"/);
  assert.match(add, /data:"0x313ce567"/);
});

test("a token already in a built-in list, or already saved, is refused as duplicate", () => {
  assert.match(add, /EXTRA_TOKEN_LIST\[n\.chainId\]\|\|\[\],EXTRA_UNVERIFIED_LIST\[n\.chainId\]\|\|\[\],TOKEN_LIST\[n\.chainId\]\|\|\[\]/);
  assert.match(add, /if\(inList\|\|l\.some\(/);
});

test("the saved entry is keyed by address, not by symbol", () => {
  assert.match(add, /l\.some\(function\(x\)\{return String\(\(x&&x\.addr\)\|\|x\)\.toLowerCase\(\)===a\.toLowerCase\(\)/);
  assert.doesNotMatch(add, /x\.symbol===sym/);
});
