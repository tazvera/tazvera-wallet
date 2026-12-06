"use strict";
/* api/market.js: CoinMarketCap is the first source for price and 24h change; exchanges and CoinGecko are the fallback. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const ROOT = path.join(__dirname, "..");

test("CoinMarketCap wins for price, 24h change and INR when it answers", () => {
  const { _shape } = require(path.join(ROOT, "api/market.js"));
  const ex = [{ bitcoin: { usd: 50, chg: 1 } }, {}, {}];
  const out = _shape(ex, {}, 83, { bitcoin: { usd: 100, usdChg: -2.5, inr: 8300 } });
  assert.equal(out.bitcoin.usd, 100);
  assert.equal(out.bitcoin.inr, 8300);
  assert.equal(out.bitcoin.usd_24h_change, -2.5);
  assert.equal(out.bitcoin.inr_24h_change, -2.5);
});

test("without CoinMarketCap, the exchange median and average are used as before", () => {
  const { _shape } = require(path.join(ROOT, "api/market.js"));
  const ex = [{ bitcoin: { usd: 100, chg: 2 } }, { bitcoin: { usd: 200, chg: 4 } }, {}];
  const out = _shape(ex, {}, 80, {});
  assert.equal(out.bitcoin.usd, 150);
  assert.equal(out.bitcoin.inr, Math.round(150 * 80 * 100) / 100);
  assert.equal(out.bitcoin.usd_24h_change, 3);
});

test("a coin CoinMarketCap does not know still gets the exchange price", () => {
  const { _shape } = require(path.join(ROOT, "api/market.js"));
  const ex = [{ solana: { usd: 20, chg: 1 } }, {}, {}];
  const out = _shape(ex, {}, 80, { bitcoin: { usd: 100, usdChg: 1, inr: 8000 } });
  assert.equal(out.solana.usd, 20);
  assert.equal(out.solana.usd_24h_change, 1);
});

test("the CoinMarketCap key is read from the server environment and never placed in the answer", () => {
  const src = require("fs").readFileSync(path.join(ROOT, "api/market.js"), "utf8");
  assert.match(src, /process\.env\.CMC_API_KEY/);
  assert.doesNotMatch(src, /CMC_API_KEY\s*=\s*["'][^"']+["']/);
});
