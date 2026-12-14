/* Tazvera wallet · api/bitcoin.js: read-only balance proxy. Run with: node --test test/api-bitcoin.test.cjs */
"use strict";
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.join(__dirname, "..");
const guardPath = path.join(root, "lib", "guard.js");
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: { originOk: () => true, check: async () => true } };
const handler = require(path.join(root, "api", "bitcoin.js"));

const ADDR = "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu"; // BIP84 test vector address
let calls, realFetch, reply;

function fakeRes() {
  return { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
}
async function run(body, method = "POST") {
  const res = fakeRes();
  await handler({ method, body, headers: {} }, res);
  return res;
}

beforeEach(() => {
  calls = [];
  reply = { status: 200, json: { chain_stats: { funded_txo_sum: 150000, spent_txo_sum: 50000 }, mempool_stats: { funded_txo_sum: 2000, spent_txo_sum: 500 } } };
  realFetch = global.fetch;
  global.fetch = async (url) => { calls.push(String(url)); return { status: reply.status, ok: reply.status < 300, json: async () => reply.json }; };
});
afterEach(() => { global.fetch = realFetch; });

test("GET is refused", async () => {
  assert.equal((await run(undefined, "GET")).statusCode, 405);
  assert.equal(calls.length, 0);
});

test("a real address gives the balance in satoshi (chain + mempool)", async () => {
  const r = await run({ address: ADDR });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.body, { sats: String(100000 + 1500) });
  assert.equal(calls.length, 1);
  assert.equal(calls[0], "https://blockstream.info/api/address/" + ADDR);
});

test("a bad address never reaches the data service", async () => {
  for (const bad of ["", "bc1", "../../etc/passwd", "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu?x=1", "0x" + "a".repeat(40), 42]) {
    const r = await run({ address: bad });
    assert.equal(r.statusCode, 400, JSON.stringify(bad));
  }
  assert.equal(calls.length, 0);
});

test("an unknown address is a 404, and an upstream failure is a 502", async () => {
  reply = { status: 404, json: {} };
  assert.equal((await run({ address: ADDR })).statusCode, 404);
  reply = { status: 500, json: {} };
  assert.equal((await run({ address: ADDR })).statusCode, 502);
});
