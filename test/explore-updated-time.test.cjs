"use strict";
/* Explore: the BTC, ETH, BNB and USDT rows show the time their prices were loaded,
   the same way the Shardeum row already shows its own time. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "..", "app/js/24-explore.js"), "utf8");

test("Explore builds one shared 'updated' text from the market load time", () => {
  assert.match(src, /var MT=\(S\.mkt&&mk\.bitcoin\)\?t\("upd"\)\+" "\+ago\(S\.mkt\):"";/);
});

test("each market row passes that text as its extra line", () => {
  for (const sym of ["Bitcoin", "Ethereum", "BNB", "Tether"]) {
    const re = new RegExp('\\[CG\\.[A-Z]+,"' + sym + '",[\\s\\S]*?,MT\\]');
    assert.match(src, re, sym + " row should end with MT");
  }
});

test("the Shardeum row keeps its own time", () => {
  assert.match(src, /S\.pt\?t\("upd"\)\+" "\+ago\(S\.pt\):""\]/);
});
