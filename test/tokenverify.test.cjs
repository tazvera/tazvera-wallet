"use strict";
const test = require("node:test");
const assert = require("node:assert");
const path = require("path");
const ROOT = path.join(__dirname, "..");
const tv = require(path.join(ROOT, "api/tokenverify.js"));

const USDT_SOL = "Es9vMFrzaCERmJfrF4H2FYD4KCoNkY11McCe8BenwNYB";
const info = { id: 825, contract_address: [{ contract_address: USDT_SOL, platform: { name: "Solana" } }] };
const good = { quote: { USD: { price: 1.0, volume_24h: 5e9 } } };

test("listed address with price and volume is verified", () => {
  assert.deepStrictEqual(tv._decide("solana", USDT_SOL, info, good), { verified: true, reason: "ok" });
});
test("same address on another chain is not verified", () => {
  assert.strictEqual(tv._decide("ethereum", USDT_SOL, info, good).verified, false);
});
test("EVM addresses match ignoring case, Solana does not", () => {
  const evm = { id: 1, contract_address: [{ contract_address: "0xAbC0000000000000000000000000000000000001", platform: { name: "Ethereum" } }] };
  assert.strictEqual(tv._decide("ethereum", "0xabc0000000000000000000000000000000000001", evm, good).verified, true);
  assert.strictEqual(tv._decide("solana", USDT_SOL.toLowerCase(), info, good).verified, false);
});
test("zero price is refused even when the address is listed", () => {
  assert.deepStrictEqual(tv._decide("solana", USDT_SOL, info, { quote: { USD: { price: 0, volume_24h: 1 } } }), { verified: false, reason: "no_price" });
});
test("zero volume is refused", () => {
  assert.deepStrictEqual(tv._decide("solana", USDT_SOL, info, { quote: { USD: { price: 1, volume_24h: 0 } } }), { verified: false, reason: "no_volume" });
});
test("no quote at all is refused", () => {
  assert.strictEqual(tv._decide("solana", USDT_SOL, info, null).verified, false);
});
test("unknown chain is refused", () => {
  assert.strictEqual(tv._decide("shardeum", USDT_SOL, info, good).reason, "chain_not_supported");
});

test("verifyToken: no key means no tick, and no network call", async () => {
  tv._clear();
  let called = false;
  const r = await tv._verifyToken("solana", USDT_SOL, "", async () => { called = true; return {}; });
  assert.deepStrictEqual(r, { verified: false, reason: "no_key" });
  assert.strictEqual(called, false);
});

test("verifyToken: asks CMC twice and caches the answer", async () => {
  tv._clear();
  let n = 0;
  const fake = async (url) => {
    n++;
    if (url.includes("/info")) return { ok: true, status: 200, json: async () => ({ data: { "825": info } }) };
    return { ok: true, status: 200, json: async () => ({ data: { "825": good } }) };
  };
  const a = await tv._verifyToken("solana", USDT_SOL, "k", fake, 1000);
  const b = await tv._verifyToken("solana", USDT_SOL, "k", fake, 2000);
  assert.strictEqual(a.verified, true);
  assert.deepStrictEqual(b, a);
  assert.strictEqual(n, 2, "second call must come from cache");
});

test("verifyToken: a CMC error is never a tick", async () => {
  tv._clear();
  const fake = async () => ({ ok: false, status: 401, json: async () => ({}) });
  const r = await tv._verifyToken("solana", "NotAMint1111111111111111111111111111111", "k", fake, 1);
  assert.strictEqual(r.verified, false);
});
