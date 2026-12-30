/* Tazvera wallet · custom token decimals (M109). A token whose decimals are unknown is not shown, and a
   valid stored value is never replaced by 18. Run with: node --test test/custom-token-decimals.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/02-core.js"), "utf8");
const grab = (name) => { const i = src.indexOf(name); const j = src.indexOf("\n", i); return src.slice(i, j) };
const tokDecLine = src.match(/function tokDec\(v\)\{[^}]*\}/)[0];
const customsSrc = grab("function customs(){");
const loaderSrc = grab("async function loadCustoms(){");
const ADDR = "0x" + "a".repeat(40);

function run(stored, chainDec, chainFails) {
  const rpcCalls = [];
  const ctx = {
    BigInt, Math, Number, parseInt, EXTRA_TOKEN_LIST: {}, EXTRA_UNVERIFIED_LIST: {}, shownBuiltins: () => [], S: { net: "bsc", addr: "0x" + "1".repeat(40), cust: [] },
    N: () => ({ tzt: null, tzv: null, rpc: "x" }),
    ls: (k, d) => (k === "customTokens" ? stored : d),
    rpc: async (url, method, [call]) => {
      rpcCalls.push(call.data.slice(0, 10));
      if (call.data.startsWith("0x70a08231")) return "0x" + (1000000n).toString(16).padStart(64, "0");
      if (chainFails) throw new Error("rpc down");
      return chainDec;
    },
  };
  vm.createContext(ctx);
  /* PR 577: loadCustoms now decodes the decimals answer with the strict ABI readers from 02-core.js */
  const helpers = src.slice(src.indexOf("function readErc20Uint256(v)"), src.indexOf("/* Tazvera wallet"));
  vm.runInContext([tokDecLine, helpers, customsSrc, loaderSrc, ";this.loadCustoms=loadCustoms;"].join("\n"), ctx);
  return ctx.loadCustoms().then(() => ctx.S.cust);
}

test("the chain value is used when it is valid", async () => {
  const out = await run([{ addr: ADDR, symbol: "AAA", decimals: 18 }], "0x" + (6).toString(16).padStart(64, "0"), false);
  assert.equal(out.length, 1);
  assert.equal(out[0].dec, 6);
});

test("an invalid chain answer keeps the stored value instead of 18", async () => {
  const out = await run([{ addr: ADDR, symbol: "AAA", decimals: 6 }], "0x" + "ff".repeat(32), false);
  assert.equal(out[0].dec, 6);
});

test("a failed chain call keeps the stored value", async () => {
  const out = await run([{ addr: ADDR, symbol: "AAA", decimals: 8 }], null, true);
  assert.equal(out[0].dec, 8);
});

test("a token with no known decimals is not shown (no silent 18)", async () => {
  const out = await run([{ addr: ADDR, symbol: "AAA" }], "0xzz", true);
  assert.equal(out.length, 0);
});

test("static: the 18 fallback is gone from the custom-token loader", () => {
  assert.doesNotMatch(loaderSrc, /:18\b|\?dd:18|tokDec\(c\.decimals\)/);
});
