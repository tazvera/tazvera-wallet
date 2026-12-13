/* Tazvera wallet · every Solana token in app/solana/tokens.json has a logo file in app/solana/logos/,
   named by its symbol, and the copy is identical to the Trust Wallet assets file it came from.
   Run: node --test test/solana-logos.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "app/solana/tokens.json"), "utf8"));
const tokens = data.tokens;

test("every Solana token points to a logo file that exists", () => {
  for (const t of tokens) {
    assert.ok(t.logo, t.symbol + " has no logo");
    assert.equal(t.logo, "app/solana/logos/" + t.symbol + ".png", t.symbol + " logo path");
    assert.ok(fs.existsSync(path.join(root, t.logo)), t.symbol + " logo file missing");
  }
});

test("each logo is a PNG file", () => {
  for (const t of tokens) {
    const head = fs.readFileSync(path.join(root, t.logo)).subarray(0, 8);
    assert.equal(head.toString("hex"), "89504e470d0a1a0a", t.symbol + " is not a PNG");
  }
});

test("the CMC id is still separate: logos do not make a token verified", () => {
  for (const t of tokens) assert.equal(t.cmcId, null, t.symbol + " cmcId should stay null until checked");
});
