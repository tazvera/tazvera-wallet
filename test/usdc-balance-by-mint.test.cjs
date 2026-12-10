/* Tazvera wallet · the USDC balance is read from one call for all token accounts, then matched by the USDC mint.
   Run: node --test test/usdc-balance-by-mint.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..");
const sol = fs.readFileSync(path.join(ROOT, "app/js/features/solana.js"), "utf8");
const api = fs.readFileSync(path.join(ROOT, "api/solana.js"), "utf8");

test("the server asks for all SPL token accounts with one programId filter, not a mint filter", () => {
  assert.match(api, /const SPL_TOKEN_PROGRAM = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"/);
  assert.match(api, /rpcParams = \[params\[0\], \{ programId: SPL_TOKEN_PROGRAM \}/);
  assert.doesNotMatch(api, /\{ mint: USDC\[net\] \}/);
});

test("the page matches each account to the USDC mint of the current network", () => {
  assert.match(sol, /um=solToken\("USDC"\)\.mint\[SOL_NET\]/);
  assert.match(sol, /if\(!info\|\|info\.mint!==um\)return;/);
});

test("the page still makes one getTokenAccountsByOwner call for the balance", () => {
  const body = sol.slice(sol.indexOf("function solUsdcBalance(a)"), sol.indexOf("/* The note under USDC"));
  assert.equal((body.match(/solApi\("getTokenAccountsByOwner"/g) || []).length, 1);
});
