/* The verified token list (BSC, from the Trust Wallet assets list) and the address-only match. */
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
const ctx = {};
vm.createContext(ctx);
const extraLine = cfg.split("\n").find(l => l.startsWith("var EXTRA_TOKEN_LIST"));
vm.runInContext(block + "\n" + extraLine + "\n" + fnLine + ";this.TOKEN_LIST=TOKEN_LIST;this.listedToken=listedToken;", ctx);
const LIST = ctx.TOKEN_LIST["0x38"];
const WBNB = "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c";

test("BSC list: non-empty, valid addresses, unique, decimals present", () => {
  assert.ok(LIST.length >= 60, "list too short");
  const seen = new Set();
  for (const t of LIST) {
    assert.match(t.address, /^0x[0-9a-fA-F]{40}$/, t.symbol);
    assert.ok(!seen.has(t.address.toLowerCase()), "duplicate " + t.address);
    seen.add(t.address.toLowerCase());
    assert.ok(t.symbol && t.name, "missing name/symbol at " + t.address);
    assert.ok(Number.isInteger(t.decimals) && t.decimals >= 0 && t.decimals <= 36, t.symbol);
  }
});

test("every listed token has its logo file in the app", () => {
  for (const t of LIST) {
    const f = path.join(ROOT, "app/assets/tokens", t.address.toLowerCase() + ".png");
    assert.ok(fs.existsSync(f), "missing logo for " + t.symbol);
  }
});

test("match is by address, case-insensitive, on the same chain only", () => {
  assert.equal(ctx.listedToken(WBNB, "0x38").symbol, "WBNB");
  assert.equal(ctx.listedToken(WBNB.toLowerCase(), "0x38").symbol, "WBNB");
  assert.equal(ctx.listedToken(WBNB, "0x1"), null);
  assert.equal(ctx.listedToken(WBNB, undefined), null);
});

test("a fake token with the same symbol (different address) is NOT listed", () => {
  assert.equal(ctx.listedToken("0x1111111111111111111111111111111111111111", "0x38"), null);
});
