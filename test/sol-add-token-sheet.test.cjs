// Solana "add token by mint": one Add button at a time, and the unverified warning is shown before adding.
// Run: node --test test/sol-add-token-sheet.test.cjs
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/tokens/add-token.js"), "utf8");
const block = src.slice(src.indexOf("function solAddSheet()"), src.indexOf("/* ---- wallet_watchAsset"));

test("a second Find removes the old Add button before it draws a new one", () => {
  assert.match(block, /var old=document\.getElementById\("solMintAdd"\);if\(old\)old\.remove\(\);/);
  assert.ok(block.indexOf("old.remove()") < block.indexOf('go.id="solMintAdd"'), "removal happens before the new button");
});

test("the unverified warning is drawn in the sheet before the Add button exists", () => {
  assert.match(block, /esc\(t\("solMintUnv"\)\)/);
  assert.ok(block.indexOf('esc(t("solMintUnv"))') < block.indexOf('go.id="solMintAdd"'));
});

test("the warning text exists in English and Hindi", () => {
  assert.match(src, /L\.en,\{solMintUnv:"Tazvera has not verified this token/);
  assert.match(src, /L\.hi,\{solMintUnv:"Tazvera ने इस टोकन की पुष्टि नहीं की है/);
});

test("a new Find removes the Add button from the last mint before it looks anything up", () => {
  const src = fs.readFileSync(path.join(__dirname, "..", "app", "tokens", "add-token.js"), "utf8");
  const start = src.indexOf('var m=$("solMintA").value.trim()');
  assert.ok(start > -1, "find handler present");
  const removeAt = src.indexOf('getElementById("solMintAdd");if(old0)old0.remove()', start);
  const lookupAt = src.indexOf("solFindMint", start) > -1 ? src.indexOf("solFindMint", start) : src.indexOf("await", start);
  assert.ok(removeAt > start && removeAt < lookupAt, "stale button removed before the lookup");
});
