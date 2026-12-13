/* Explore: the top row shows only the tokens turned on in Manage tokens, with network chips. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(ROOT, "app/js/24-explore.js"), "utf8");

test("the top row is placed under the search box", () => {
  assert.match(src, /<\/div>'\+\s*\n\s*expBlueHTML\(C\)\+/);
});

test("the top row reads the shown lists, not the whole token lists", () => {
  assert.match(src, /shownBuiltins\("0x38"\)/);
  assert.match(src, /shownBuiltins\("0x1"\)/);
  assert.match(src, /shownSolana\(\)/);
});

test("network chips exist for All, BNB, Ethereum and Solana and re-render on tap", () => {
  assert.match(src, /EX_NETS=\[\["all","All"\],\["0x38","BNB Chain"\],\["0x1","Ethereum"\],\["solana","Solana"\]\]/);
  assert.match(src, /closest\("\[data-exnet\]"\)/);
});

test("empty state tells the user where to turn tokens on", () => {
  assert.match(src, /Turn tokens on in Manage tokens\./);
});
