"use strict";
// Manage tokens: the network chips come from the NETS registry (mainnets only, with a token source).
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const src = fs.readFileSync(path.join(__dirname, "..", "app/tokens/add-token.js"), "utf8");
const start = src.indexOf("var MT_LOGOS=");
const end = src.indexOf("function mtRows(key)");
assert.ok(start > 0 && end > start, "mtNets block found");
const block = src.slice(start, end);

function netsFrom(NETS, TOKEN_LIST) {
  const ctx = { NETS, TOKEN_LIST };
  vm.createContext(ctx);
  vm.runInContext(block + ";this.out=mtNets().map(function(c){return c.key});", ctx);
  return ctx.out;
}

const NETS = {
  "shardeum-testnet": { name: "T", chainId: "0x1fb7", test: true },
  bsc: { name: "BNB Smart Chain", chainId: "0x38" },
  ethereum: { name: "Ethereum", chainId: "0x1" },
  shardeum: { name: "Shardeum Mainnet", chainId: "0x1fb6", alt: true },
  polygon: { name: "Polygon", chainId: "0x89" },
  beta1: { name: "Beta", chainId: "0x2", beta: true },
  solana: { name: "Solana", kind: "solana", chainId: "solana" },
  tron: { name: "Tron", kind: "tron", chainId: "tron" },
};
const TOKEN_LIST = { "0x38": [{ address: "0x1" }], "0x1": [{ address: "0x2" }] };

test("Manage tokens builds its chips from NETS, not a fixed three-network list", () => {
  assert.doesNotMatch(src.slice(start, end), /key:"bsc",name:"BNB Smart Chain",logo:null/);
});

test("testnets, beta networks and networks without a token source get no chip", () => {
  const keys = netsFrom(NETS, TOKEN_LIST);
  assert.ok(!keys.includes("shardeum-testnet"), "testnet excluded");
  assert.ok(!keys.includes("beta1"), "beta excluded");
  assert.ok(!keys.includes("polygon"), "no token list, no chip");
  assert.ok(keys.includes("tron"), "tron has a built-in token list, so it gets a chip");
});

test("keeps BNB, Ethereum, Solana and Tron chips in registry order", () => {
  assert.deepStrictEqual(Array.from(netsFrom(NETS, TOKEN_LIST)), ["bsc", "ethereum", "solana", "tron"]);
});
