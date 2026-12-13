/* Phase 3 (EVM any token): where a token comes from, and the lookalike check (same symbol, different address). */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
const cfg = fs.readFileSync(path.join(ROOT, "app/js/00-config.js"), "utf8");
const block = cfg.slice(cfg.indexOf("/* BEGIN TOKEN_LIST"), cfg.indexOf("/* END TOKEN_LIST */") + "/* END TOKEN_LIST */".length);
const extra = cfg.split("\n").find(l => l.startsWith("var EXTRA_TOKEN_LIST"));
const unv = cfg.slice(cfg.indexOf("var EXTRA_UNVERIFIED_LIST"), cfg.indexOf("/* END EXTRA_UNVERIFIED_LIST */"));
const ctx = { L: { en: {}, hi: {} } };
vm.createContext(ctx);
vm.runInContext(block + "\n" + extra + "\n" + unv + "\n" + fs.readFileSync(path.join(ROOT, "app/tokens/token-trust.js"), "utf8") + "\nthis.TokenTrust=TokenTrust;this.L=L;", ctx);
const T = ctx.TokenTrust;
const USDT = "0xdAC17F958D2ee523a2206206994597C13D831ec7";
const FAKE = "0x1111111111111111111111111111111111111111";

test("a token from the verified list is verified", () => {
  assert.equal(T.source(USDT, "0x1"), "verified");
});

test("an address nobody listed is a user token", () => {
  assert.equal(T.source(FAKE, "0x1"), "user");
});

test("a verified symbol at a different address is a lookalike", () => {
  const hit = T.lookalike("USDT", FAKE, "0x1");
  assert.ok(hit);
  assert.equal(hit.symbol, "USDT");
});

test("the verified token itself is not a lookalike", () => {
  assert.equal(T.lookalike("USDT", USDT, "0x1"), null);
});

test("an unknown symbol is not a lookalike", () => {
  assert.equal(T.lookalike("ZZZZ", FAKE, "0x1"), null);
});

test("the lookalike message exists in English and Hindi", () => {
  const pin = fs.readFileSync(path.join(ROOT, "app/js/features/pin-change-wallets.js"), "utf8");
  assert.match(pin, /Object\.assign\(L\.en,\{tokLook:/);
  assert.match(pin, /Object\.assign\(L\.hi,\{tokLook:/);
});
