/* A Tron token that copies a built-in symbol at another address must be refused, as on EVM. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

test("tronLookalike flags a built-in symbol at a different address only", () => {
  const src = fs.readFileSync("app/tron/tron-tokens.js", "utf8");
  const list = fs.readFileSync("app/tron/tron-token-list.js", "utf8");
  const ctx = { console, ls: () => ({}), lss() {}, L: undefined };
  vm.createContext(ctx);
  vm.runInContext(list + "\n" + src + "\n;this.tronLookalike=tronLookalike;this.TRON_BUILTIN=TRON_BUILTIN;", ctx);
  const b = ctx.TRON_BUILTIN[0];
  assert.equal(ctx.tronLookalike(b.symbol, b.address), null, "the real token is not a lookalike");
  assert.ok(ctx.tronLookalike(b.symbol, "TFakeAddressxxxxxxxxxxxxxxxxxxxxxx"), "same symbol, other address is flagged");
  assert.equal(ctx.tronLookalike("NOPE_NOT_A_TOKEN", "TFakeAddressxxxxxxxxxxxxxxxxxxxxxx"), null);
});

test("the add flow refuses a lookalike with the existing message", () => {
  const src = fs.readFileSync("app/tron/tron-tokens.js", "utf8");
  assert.match(src, /tronLookalike\(sym,a\)[\s\S]{0,120}tokLook/);
});
