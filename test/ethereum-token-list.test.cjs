/* Ethereum mainnet (0x1) token list: 49 tokens from the user's CSV that have a Trust Wallet logo. */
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

const ETH = ctx.TOKEN_LIST["0x1"] || [];

test("ethereum list exists and keeps the BSC list", () => {
  assert.ok(Array.isArray(ctx.TOKEN_LIST["0x38"]) && ctx.TOKEN_LIST["0x38"].length > 0);
  assert.equal(ETH.length, 49);
});

test("ethereum addresses are valid and unique", () => {
  const seen = new Set();
  for (const t of ETH) {
    assert.match(t.address, /^0x[0-9a-fA-F]{40}$/, t.symbol);
    const k = t.address.toLowerCase();
    assert.ok(!seen.has(k), "duplicate " + t.symbol);
    seen.add(k);
  }
});

test("ethereum entries have sane symbol, name and decimals", () => {
  for (const t of ETH) {
    assert.ok(t.symbol && t.name, "missing symbol/name");
    assert.ok(Number.isInteger(t.decimals) && t.decimals >= 0 && t.decimals <= 36, t.symbol);
  }
});

test("every ethereum token has a PNG logo file", () => {
  for (const t of ETH) {
    const f = path.join(ROOT, "app/assets/tokens", t.address.toLowerCase() + ".png");
    assert.ok(fs.existsSync(f), "missing logo for " + t.symbol);
    const head = fs.readFileSync(f).subarray(0, 8).toString("hex");
    assert.equal(head, "89504e470d0a1a0a", "not a PNG: " + t.symbol);
  }
});

test("RLUSD is left out because its logo is not in the Trust Wallet repo", () => {
  assert.ok(!ETH.some(t => t.symbol === "RLUSD"));
});

test("USDT on ethereum matches by address with 6 decimals", () => {
  const r = ctx.listedToken("0xdAC17F958D2ee523a2206206994597C13D831ec7", "0x1");
  assert.ok(r, "USDT not listed");
  assert.equal(r.symbol, "USDT");
  assert.equal(r.decimals, 6);
});

test("Manage tokens offers an Ethereum chip that reads the 0x1 list (chip comes from the NETS registry)", () => {
  const src = fs.readFileSync(path.join(ROOT, "app/tokens/add-token.js"), "utf8");
  const nets = fs.readFileSync(path.join(ROOT, "app/browser/networks/networks.js"), "utf8");
  assert.match(src, /ck=NETS\[key\]\.chainId/);
  assert.match(nets, /"ethereum":\{name:"Ethereum",chainId:"0x1"/);
});
