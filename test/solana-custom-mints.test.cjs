/* Phase 4: Solana mints added by address are saved per network and join the Solana token list. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
const store = {};
const ctx = {
  ls: (k, d) => (k in store ? store[k] : d),
  lss: (k, v) => { store[k] = JSON.parse(JSON.stringify(v)); },
  SOL_NET: "mainnet",
  SOL_TOKEN_LIST: [{ symbol: "JUP", name: "Jupiter", mint: "JUPyiwrYJFskUPiHa7hkeRgUdvJqEVb3dJXwSKBzYNsDvCN", decimals: 6, logo: "x.png", cmcId: 29210 }],
  L: { en: {}, hi: {} },
  AbortSignal, fetch: () => { throw new Error("no network in tests"); },
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(ROOT, "app/solana/custom-mints.js"), "utf8") + "\nthis.SolCustomMints=SolCustomMints;this.solAllTokens=solAllTokens;this.solMintInfo=solMintInfo;", ctx);
const M = ctx.SolCustomMints;
const MINT = "So11111111111111111111111111111111111111112";

test("a mint address is checked by shape (base58, 32 to 44 characters)", () => {
  assert.equal(M.valid(MINT), true);
  assert.equal(M.valid("0x1234"), false);
  assert.equal(M.valid("O".repeat(40)), false);
});

test("an added mint is saved and joins the Solana list", () => {
  M.add({ mint: MINT, decimals: 9 });
  assert.equal(M.list().length, 1);
  const all = ctx.solAllTokens();
  assert.equal(all.length, 2);
  const mine = all.find(x => x.mint === MINT);
  assert.equal(mine.decimals, 9);
  assert.equal(mine.cmcId, null);
  assert.equal(mine.name, "Unknown token");
});

test("adding the same mint twice keeps one entry", () => {
  M.add({ mint: MINT, decimals: 9 });
  assert.equal(M.list().length, 1);
});

test("the verified list is not changed by user mints", () => {
  const jup = ctx.solAllTokens().find(x => x.symbol === "JUP");
  assert.equal(jup.cmcId, 29210);
});

test("the mint lookup helper exists", () => {
  assert.equal(typeof ctx.solMintInfo, "function");
});
