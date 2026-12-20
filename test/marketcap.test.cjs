"use strict";
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const mc = require(path.join(ROOT, "api/marketcap.js"));
const tv = require(path.join(ROOT, "api/tokenverify.js"));

test("parseCaps keeps the USD market cap per symbol and drops empty ones", () => {
  const caps = mc._parseCaps({
    "1027": { symbol: "ETH", quote: { USD: { market_cap: 300 } } },
    "1839": { symbol: "BNB", quote: { USD: { market_cap: 0 } } },
    "5426": [{ symbol: "SOL", quote: { USD: { market_cap: 90 } } }],
  });
  assert.deepStrictEqual(caps, { ETH: 300, SOL: 90 });
});

test("parseCaps drops a market cap that is not finite, and a symbol that is not A-Z0-9", () => {
  const caps = mc._parseCaps({
    "1": { symbol: "BIG", quote: { USD: { market_cap: 1e999 } } },
    "2": { symbol: "NAN", quote: { USD: { market_cap: "abc" } } },
    "3": { symbol: "OK", quote: { USD: { market_cap: 7 } } },
    "4": { symbol: "a<b>", quote: { USD: { market_cap: 9 } } },
  });
  assert.deepStrictEqual(caps, { OK: 7 });
});

test("capsFor: no key means no answer and no network call", async () => {
  mc._clear();
  let called = false;
  const r = await mc._capsFor(["ETH"], "", async () => { called = true; return {}; }, 1);
  assert.deepStrictEqual(r, {});
  assert.strictEqual(called, false);
});

test("capsFor: asks once, then answers from memory for an hour", async () => {
  mc._clear();
  let n = 0;
  const f = async () => { n++; return { ok: true, json: async () => ({ data: { "1027": { symbol: "ETH", quote: { USD: { market_cap: 300 } } } } }) }; };
  const a = await mc._capsFor(["ETH"], "k", f, 1000);
  const b = await mc._capsFor(["ETH"], "k", f, 2000);
  assert.deepStrictEqual(a, { ETH: 300 });
  assert.deepStrictEqual(b, { ETH: 300 });
  assert.strictEqual(n, 1);
});

test("a failed CMC call gives no answer and is not remembered", async () => {
  mc._clear();
  let n = 0;
  const f = async () => { n++; throw new Error("down"); };
  await mc._capsFor(["BNB"], "k", f, 1);
  await mc._capsFor(["BNB"], "k", f, 2);
  assert.strictEqual(n, 2);
});

test("tokenverify verdicts carry the market cap when CMC gives one", () => {
  const cg = { id: "tether", symbol: "usdt", platforms: { solana: "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB" } };
  const q = { symbol: "USDT", quote: { USD: { price: 1, volume_24h: 5, market_cap: 1000 } } };
  const r = tv._decide("solana", "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB", cg, q);
  assert.strictEqual(r.verified, true);
  assert.strictEqual(r.marketCap, 1000);
});
