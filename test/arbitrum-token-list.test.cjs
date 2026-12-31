/* Arbitrum One (0xa4b1) token list: 255 tokens from the Trust Wallet assets list, each with its logo. */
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

const ARB = ctx.TOKEN_LIST["0xa4b1"] || [];

test("arbitrum list exists and keeps the BSC and Ethereum lists", () => {
  assert.ok(Array.isArray(ctx.TOKEN_LIST["0x38"]) && ctx.TOKEN_LIST["0x38"].length > 0);
  assert.equal((ctx.TOKEN_LIST["0x1"] || []).length, 49);
  assert.equal(ARB.length, 255);
});

test("arbitrum addresses are valid and unique", () => {
  const seen = new Set();
  for (const t of ARB) {
    assert.match(t.address, /^0x[0-9a-fA-F]{40}$/, t.symbol);
    const k = t.address.toLowerCase();
    assert.ok(!seen.has(k), "duplicate " + t.symbol);
    seen.add(k);
  }
});

test("arbitrum entries have sane symbol, name and decimals", () => {
  for (const t of ARB) {
    assert.ok(t.symbol && t.name, "missing symbol/name");
    assert.ok(Number.isInteger(t.decimals) && t.decimals >= 0 && t.decimals <= 36, t.symbol);
  }
});

test("every arbitrum token has a PNG logo file", () => {
  for (const t of ARB) {
    const f = path.join(ROOT, "app/assets/tokens", t.address.toLowerCase() + ".png");
    assert.ok(fs.existsSync(f), "missing logo for " + t.symbol);
    const head = fs.readFileSync(f).subarray(0, 8).toString("hex");
    assert.equal(head, "89504e470d0a1a0a", "not a PNG: " + t.symbol);
  }
});

test("USDT on arbitrum matches by address with 6 decimals", () => {
  const r = ctx.listedToken("0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", "0xa4b1");
  assert.ok(r, "USDT not listed");
  assert.equal(r.symbol, "USDT");
  assert.equal(r.decimals, 6);
});

test("the same address on another chain is not the arbitrum token", () => {
  assert.equal(ctx.listedToken("0xFd086bC7CD5C481DCC9C85ebE478A1C0b69FCbb9", "0x38"), null);
});
