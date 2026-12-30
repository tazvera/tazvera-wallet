/* Avalanche C-Chain (0xa86a) and Base (0x2105) token lists: from the Trust Wallet assets list, each with its logo. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const cfg = fs.readFileSync(path.join(ROOT, "app/js/00-config.js"), "utf8");
const block = cfg.slice(cfg.indexOf("/* BEGIN TOKEN_LIST"), cfg.indexOf("/* END TOKEN_LIST */") + "/* END TOKEN_LIST */".length);
const fnLine = cfg.split("\n").find(l => l.startsWith("function listedToken("));
const extraLine = cfg.split("\n").find(l => l.startsWith("var EXTRA_TOKEN_LIST"));
const ctx = {};
vm.createContext(ctx);
vm.runInContext(block + "\n" + extraLine + "\n" + fnLine + ";this.TOKEN_LIST=TOKEN_LIST;this.listedToken=listedToken;", ctx);

const AVAX = ctx.TOKEN_LIST["0xa86a"] || [];
const BASE = ctx.TOKEN_LIST["0x2105"] || [];

test("avalanche and base lists exist and keep the BSC and Ethereum lists", () => {
  assert.ok(Array.isArray(ctx.TOKEN_LIST["0x38"]) && ctx.TOKEN_LIST["0x38"].length > 0);
  assert.equal((ctx.TOKEN_LIST["0x1"] || []).length, 49);
  assert.equal(AVAX.length, 94);
  assert.equal(BASE.length, 254);
});

for (const [name, LIST] of [["avalanche", AVAX], ["base", BASE]]) {
  test(name + " addresses are valid and unique", () => {
    const seen = new Set();
    for (const t of LIST) {
      assert.match(t.address, /^0x[0-9a-fA-F]{40}$/, t.symbol);
      const k = t.address.toLowerCase();
      assert.ok(!seen.has(k), "duplicate " + t.symbol);
      seen.add(k);
    }
  });

  test(name + " entries have sane symbol, name and decimals", () => {
    for (const t of LIST) {
      assert.ok(t.symbol && t.name, "missing symbol/name");
      assert.ok(Number.isInteger(t.decimals) && t.decimals >= 0 && t.decimals <= 36, t.symbol);
    }
  });

  test("every " + name + " token has a PNG logo file", () => {
    for (const t of LIST) {
      const f = path.join(ROOT, "app/assets/tokens", t.address.toLowerCase() + ".png");
      assert.ok(fs.existsSync(f), "missing logo for " + t.symbol);
      const head = fs.readFileSync(f).subarray(0, 8).toString("hex");
      assert.equal(head, "89504e470d0a1a0a", "not a PNG: " + t.symbol);
    }
  });
}

test("USDC on avalanche matches by address with 6 decimals", () => {
  const r = ctx.listedToken("0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E", "0xa86a");
  assert.ok(r, "USDC not listed");
  assert.equal(r.symbol, "USDC");
  assert.equal(r.decimals, 6);
});

test("USDC on base matches by address with 6 decimals", () => {
  const r = ctx.listedToken("0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", "0x2105");
  assert.ok(r, "USDC not listed");
  assert.equal(r.symbol, "USDC");
  assert.equal(r.decimals, 6);
});

test("a token from one chain is not listed on the other", () => {
  assert.equal(ctx.listedToken("0xB97EF9Ef8734C71904D8002F8b6Bc66Dd9c48a6E", "0x2105"), null);
  assert.equal(ctx.listedToken("0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", "0xa86a"), null);
});
