"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const m = require("../api/marketcap.js");

test("parseTokenCaps keeps only valid addresses with a positive market cap", () => {
  const good = "0x" + "a".repeat(40);
  const out = m._parseTokenCaps({ [good]: { usd: 1, usd_market_cap: 500 }, bad: { usd_market_cap: 9 }, [("0x" + "b".repeat(40))]: { usd_market_cap: 0 } });
  assert.deepEqual(out, { [good]: 500 });
});

test("tokenCapsFor asks CoinGecko once per uncached address and caches the answer", async () => {
  m._clear();
  const addr = "0x" + "c".repeat(40);
  let calls = 0;
  const fake = async () => { calls++; return { ok: true, json: async () => ({ [addr]: { usd_market_cap: 42 } }) }; };
  const a = await m._tokenCapsFor("binance-smart-chain", [addr], fake, 1000);
  const b = await m._tokenCapsFor("binance-smart-chain", [addr], fake, 2000);
  assert.deepEqual(a, { [addr]: 42 });
  assert.deepEqual(b, { [addr]: 42 });
  assert.equal(calls, 1);
});
