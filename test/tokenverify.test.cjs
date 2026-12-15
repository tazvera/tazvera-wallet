"use strict";
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const tv = require(path.join(ROOT, "api/tokenverify.js"));

const USDT_SOL = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";
const USDT_ETH = "0xdAC17F958D2ee523a2206206994597C13D831ec7";
const cgUsdt = { id: "tether", symbol: "usdt", platforms: { ethereum: USDT_ETH, solana: USDT_SOL } };
const good = { symbol: "USDT", quote: { USD: { price: 1.0, volume_24h: 5e9 } } };

test("USDT on Solana is verified when CoinGecko lists it there and CMC quotes it", () => {
  assert.deepStrictEqual(tv._decide("solana", USDT_SOL, cgUsdt, good), { verified: true, reason: "ok", marketCap: null });
});
test("USDT on Ethereum is verified the same way", () => {
  assert.strictEqual(tv._decide("ethereum", USDT_ETH, cgUsdt, good).verified, true);
});
test("an address that CoinGecko does not list on that chain is refused", () => {
  assert.strictEqual(tv._decide("bsc", USDT_ETH, cgUsdt, good).reason, "address_not_listed");
  assert.strictEqual(tv._decide("solana", "Fake1111111111111111111111111111111111111", cgUsdt, good).reason, "address_not_listed");
});
test("EVM addresses match ignoring case, Solana does not", () => {
  assert.strictEqual(tv._decide("ethereum", USDT_ETH.toLowerCase(), cgUsdt, good).verified, true);
  assert.strictEqual(tv._decide("solana", USDT_SOL.toLowerCase(), cgUsdt, good).verified, false);
});
test("no CMC quote for the same coin means no tick", () => {
  assert.strictEqual(tv._decide("solana", USDT_SOL, cgUsdt, null).reason, "no_quote");
  assert.strictEqual(tv._decide("solana", USDT_SOL, cgUsdt, { symbol: "BTC", quote: { USD: { price: 1, volume_24h: 1 } } }).reason, "no_quote");
});
test("zero price is refused", () => {
  assert.strictEqual(tv._decide("solana", USDT_SOL, cgUsdt, { symbol: "USDT", quote: { USD: { price: 0, volume_24h: 1 } } }).reason, "no_price");
});
test("zero volume is refused", () => {
  assert.strictEqual(tv._decide("solana", USDT_SOL, cgUsdt, { symbol: "USDT", quote: { USD: { price: 1, volume_24h: 0 } } }).reason, "no_volume");
});
test("unknown chain is refused", () => {
  assert.strictEqual(tv._decide("shardeum", USDT_SOL, cgUsdt, good).reason, "chain_not_supported");
});

test("verifyToken: no CMC key means no tick and no network call", async () => {
  tv._clear();
  let called = false;
  const r = await tv._verifyToken("solana", USDT_SOL, "", async () => { called = true; return {}; });
  assert.deepStrictEqual(r, { verified: false, reason: "no_key" });
  assert.strictEqual(called, false);
});

function fakeFetch(routes, calls) {
  return async (url) => {
    calls.push(url);
    for (const [needle, body] of routes) {
      if (url.includes(needle)) return { ok: true, status: 200, json: async () => body };
    }
    return { ok: false, status: 404, json: async () => ({}) };
  };
}

test("verifyToken: CoinGecko by address, then CMC by slug; cached after that", async () => {
  tv._clear();
  const calls = [];
  const f = fakeFetch([
    ["/coins/solana/contract/", cgUsdt],
    ["quotes/latest?slug=tether", { data: { "825": good } }],
  ], calls);
  const a = await tv._verifyToken("solana", USDT_SOL, "k", f, 1000);
  const b = await tv._verifyToken("solana", USDT_SOL, "k", f, 2000);
  assert.strictEqual(a.verified, true);
  assert.deepStrictEqual(b, a);
  assert.strictEqual(calls.length, 2, "second answer must come from cache");
  assert.ok(calls[0].includes("api.coingecko.com/api/v3/coins/solana/contract/"));
});

test("verifyToken: an address CoinGecko does not know is never a tick", async () => {
  tv._clear();
  const calls = [];
  const r = await tv._verifyToken("solana", "Fake1111111111111111111111111111111111111", "k", fakeFetch([], calls), 1);
  assert.strictEqual(r.verified, false);
  assert.strictEqual(r.reason, "address_not_listed");
});

test("verifyToken: a CMC error is never a tick", async () => {
  tv._clear();
  const f = fakeFetch([["/coins/solana/contract/", cgUsdt]], []);
  const r = await tv._verifyToken("solana", USDT_SOL, "k", f, 1);
  assert.strictEqual(r.verified, false);
  assert.strictEqual(r.reason, "upstream", "a CMC failure is not an answer");
});

test("verifyToken: an upstream failure is not cached, the next try asks again", async () => {
  tv._clear();
  let n = 0;
  const f = async () => { n++; throw new Error("network down"); };
  const a = await tv._verifyToken("solana", USDT_SOL, "k", f, 1);
  const b = await tv._verifyToken("solana", USDT_SOL, "k", f, 2);
  assert.strictEqual(a.reason, "upstream");
  assert.strictEqual(b.reason, "upstream");
  assert.strictEqual(n, 2, "no cache for an upstream error");
});

test("verifyToken: CoinGecko 404 (no such coin on that chain) is cached as a real answer", async () => {
  tv._clear();
  let n = 0;
  const f = async () => { n++; return { ok: false, status: 404, json: async () => ({}) }; };
  await tv._verifyToken("solana", USDT_SOL, "k", f, 1);
  const b = await tv._verifyToken("solana", USDT_SOL, "k", f, 2);
  assert.strictEqual(b.reason, "address_not_listed");
  assert.strictEqual(n, 1, "404 is cached");
});
