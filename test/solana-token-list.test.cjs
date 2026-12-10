/* Tazvera wallet · app/solana/tokens.json: every token has a valid mint, a unique mint, a symbol, integer decimals,
   and logo/cmcId that are null or set. Run: node --test test/solana-token-list.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const list = JSON.parse(fs.readFileSync(path.join(__dirname, "..", "app/solana/tokens.json"), "utf8"));
const B58 = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;

test("every token has a base58 mint, a symbol, and integer decimals", () => {
  assert.ok(Array.isArray(list.tokens) && list.tokens.length > 0);
  for (const t of list.tokens) {
    assert.match(t.mint, B58, t.symbol + " mint");
    assert.ok(t.symbol && typeof t.symbol === "string", "symbol");
    assert.ok(Number.isInteger(t.decimals) && t.decimals >= 0 && t.decimals <= 18, t.symbol + " decimals");
  }
});

test("mints are unique, so a symbol shared by several tokens never picks the wrong one", () => {
  const mints = list.tokens.map((t) => t.mint);
  assert.equal(new Set(mints).size, mints.length);
});

test("logo and cmcId are null until they are verified", () => {
  for (const t of list.tokens) {
    assert.ok(t.logo === null || typeof t.logo === "string", t.symbol + " logo");
    assert.ok(t.cmcId === null || Number.isInteger(t.cmcId), t.symbol + " cmcId");
  }
});

test("the three tokens checked so far are present with their checked sources", () => {
  const want = { PYTH: "HZ1JovNiVvGrGNiiYvEozEVgZ58xaU3RKwX8eACQBCt3", JUP: "JUPyiwrYJFskUPiHa7hkeR8VUtAeFoSYbKedZNsDvCN", RAY: "4k3Dyjzvzp8eMZWUXbBCjEvwSkkk59S5iCNLY3QrkX6R" };
  for (const [sym, mint] of Object.entries(want)) {
    const t = list.tokens.find((x) => x.symbol === sym);
    assert.ok(t, sym); assert.equal(t.mint, mint); assert.equal(t.decimals, 6);
    assert.ok(t.checked && t.checked.mint, sym + " has a mint source");
  }
});
