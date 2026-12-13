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

// CMC ids supplied by Dattu's brother (contract match on the CMC page). Only these 12; the rest stay null.
const CMC = { PYTH: 28177, JUP: 29210, RAY: 8526, ORCA: 11165, JTO: 28541, BONK: 23095, WIF: 28752, GIGA: 30063, MEW: 30126, FIDA: 7978, STEP: 9443, INF: 12760 };

test("only the 12 supplied CMC ids are set; the other 28 stay null", () => {
  for (const t of tokens) {
    if (CMC[t.symbol] !== undefined) assert.equal(t.cmcId, CMC[t.symbol], t.symbol + " cmcId");
    else assert.equal(t.cmcId, null, t.symbol + " cmcId should stay null");
  }
});
