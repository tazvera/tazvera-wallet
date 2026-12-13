/* Tazvera wallet · the Solana screen shows the listed tokens (app/solana/tokens.json, bundled into 00-config.js).
   Balances come from the same getTokenAccountsByOwner call as USDC and are matched by mint. A token with no balance
   shows 0.00; a token without a price shows "—"; a token without a logo shows only its symbol.
   Run: node --test test/solana-token-app.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { execFileSync } = require("node:child_process");
const ROOT = path.join(__dirname, "..");
const sol = fs.readFileSync(path.join(ROOT, "app/js/features/solana.js"), "utf8");
const cfg = fs.readFileSync(path.join(ROOT, "app/js/00-config.js"), "utf8");
const json = JSON.parse(fs.readFileSync(path.join(ROOT, "app/solana/tokens.json"), "utf8"));

function bundled() {
  const m = cfg.match(/var SOL_TOKEN_LIST=(\[[\s\S]*?\n\]);/);
  assert.ok(m, "SOL_TOKEN_LIST block present in 00-config.js");
  return JSON.parse(JSON.stringify(vm.runInNewContext(m[1])));
}

test("the bundled list is the same as tokens.json (regenerate with scripts/build-sol-token-list.py)", () => {
  const out = execFileSync("python3", [path.join(ROOT, "scripts/build-sol-token-list.py"), "--check"], { encoding: "utf8" });
  assert.match(out, /up to date/);
  const b = bundled();
  assert.equal(b.length, json.tokens.length);
  json.tokens.forEach((t, i) => assert.deepEqual(b[i], { symbol: t.symbol, name: t.name, mint: t.mint, decimals: t.decimals, logo: t.logo, cmcId: t.cmcId }));
});

// the real function from solana.js, run on fake getTokenAccountsByOwner answers
const fnSrc = sol.slice(sol.indexOf("function solSumByMint(r)"), sol.indexOf("function solListRowId"));
const ctx = vm.createContext({ BigInt });
vm.runInContext(fnSrc, ctx);
const acct = (mint, amount, uiAmount) => ({ account: { data: { parsed: { info: { mint, tokenAmount: { amount, uiAmount } } } } } });
const USDC = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";

test("balances are matched by mint: USDC and a listed token from one answer", () => {
  const by = ctx.solSumByMint({ value: [acct(USDC, "18900000", 18.9), acct(json.tokens[1].mint, "2500000000", 2.5)] });
  assert.equal(by[USDC].sum, 18.9);
  assert.equal(by[USDC].base, 18900000n);
  assert.equal(by[json.tokens[1].mint].sum, 2.5);
});

test("a listed token with no account gets 0.00, and an unlisted mint is ignored", () => {
  const by = ctx.solSumByMint({ value: [acct("SomeOtherMint1111111111111111111111111111", "5", 5)] });
  const pyth = bundled().find((t) => t.symbol === "PYTH");
  assert.equal(by[pyth.mint], undefined, "no balance: the screen shows 0.00");
  assert.deepEqual(Object.keys(by), ["SomeOtherMint1111111111111111111111111111"]);
});

test("the same symbol on another mint is never counted for a listed token", () => {
  const fake = "Ha8pzMaX6shu6N3pCehkGZ1nNuryUn24qh14xr4cgvYR";
  const by = ctx.solSumByMint({ value: [acct(fake, "99", 99)] });
  bundled().forEach((t) => assert.equal(by[t.mint], undefined, t.symbol));
});

test("the screen has one row per shown token (like the other networks), with no logo image, and the price slot", () => {
  assert.match(sol, /function solListHTML\(\)\{return shownSolana\(\)\.map/);
  const fn = sol.slice(sol.indexOf("function solListHTML()"), sol.indexOf("\n", sol.indexOf("function solListHTML()")));
  assert.doesNotMatch(fn, /<img/, "no logo image in the row");
  assert.match(fn, /\\u2014|—/, "price placeholder");
  assert.match(sol, /solListHTML\(\)\+/, "rows are placed under USDC");
});

test("the send token list is unchanged: SOL and USDC only", () => {
  assert.match(sol, /var SOL_TOKENS=\[\{sym:"SOL",dec:9\},\{sym:"USDC",dec:6,/);
});
