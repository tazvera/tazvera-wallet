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
  global.fetch = async (url) => { calls.push(String(url)); return { status: reply.status, ok: reply.status < 300, json: async () => reply.json, text: async () => JSON.stringify(reply.json) }; };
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


test("address validation: checksum-invalid bech32 and base58 addresses are rejected", async () => {
  const bad = [
    "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyz", // one-character checksum mutation
    "1BoatSLRHtKNngkdXEeobR76b53LETtpyU", // base58 checksum mutation
    "bc1QCR8TE4KR609GCAWUTMRZA0J4XV80JYZ8G6Y4", // mixed-case bech32
  ];
  for (const address of bad) {
    const r = await run({ address });
    assert.equal(r.statusCode, 400, address);
  }
  assert.equal(calls.length, 0);
});

test("address validation: valid legacy base58check and uppercase bech32 are accepted", async () => {
  for (const address of [ "1BoatSLRHtKNngkdXEeobR76b53LETtpyT", ADDR.toUpperCase() ]) {
    reply = { status: 200, json: { chain_stats: { funded_txo_sum: 1000, spent_txo_sum: 0 }, mempool_stats: { funded_txo_sum: 0, spent_txo_sum: 0 } } };
    const r = await run({ address });
    assert.equal(r.statusCode, 200, address);
  }
  assert.equal(calls.length, 2);
});

test("an unknown address is a 404, and an upstream failure is a 502", async () => {
  reply = { status: 404, json: {} };
  assert.equal((await run({ address: ADDR })).statusCode, 404);
  reply = { status: 500, json: {} };
  assert.equal((await run({ address: ADDR })).statusCode, 502);
});

/* ---- utxo, fees, broadcast (phase 5c) ---- */
const TXID = "ab".repeat(32);
test("utxo: returns only clean coins, never more than 200", async () => {
  reply = { status: 200, json: [
    { txid: TXID, vout: 0, value: 5000, status: { confirmed: true } },
    { txid: "nothex", vout: 0, value: 5000, status: {} },
    { txid: TXID, vout: 1, value: 0, status: {} },
  ] };
  const res = await run({ action: "utxo", address: ADDR });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.utxos, [{ txid: TXID, vout: 0, value: 5000, confirmed: true }]);
  assert.match(calls[0], /\/address\/.+\/utxo$/);
});


test("utxo: malformed confirmation flags are never coerced to confirmed", async () => {
  reply = { status: 200, json: [
    { txid: TXID, vout: 0, value: 5000, status: { confirmed: true } },
    { txid: TXID, vout: 1, value: 6000, status: { confirmed: false } },
    { txid: TXID, vout: 2, value: 7000, status: { confirmed: "false" } },
    { txid: TXID, vout: 3, value: 8000, status: { confirmed: 0 } },
    { txid: TXID, vout: 4, value: 9000, status: {} },
    { txid: TXID, vout: 5, value: 10000 }
  ] };
  const res = await run({ action: "utxo", address: ADDR });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body.utxos, [
    { txid: TXID, vout: 0, value: 5000, confirmed: true },
    { txid: TXID, vout: 1, value: 6000, confirmed: false }
  ]);
});

test("utxo: a bad address is refused before any call", async () => {
  const res = await run({ action: "utxo", address: "bc1qnope" });
  assert.equal(res.statusCode, 400);
  assert.equal(calls.length, 0);
});

test("fees: maps blocks to sat/vB, rounded up", async () => {
  reply = { status: 200, json: { "1": 9.2, "3": 5.1, "6": 3.0, "12": 2.1 } };
  const res = await run({ action: "fees" });
  assert.deepEqual(res.body, { fast: 10, normal: 6, slow: 3 });
});

test("fees: no usable numbers is an upstream error, not a guess", async () => {
  reply = { status: 200, json: {} };
  const res = await run({ action: "fees" });
  assert.equal(res.statusCode, 502);
});

test("broadcast: a valid hex goes to /tx and the txid comes back", async () => {
  const hex = "02000000" + "00".repeat(60);
  global.fetch = async (url, init) => { calls.push({ url: String(url), body: init && init.body, method: init && init.method }); return { ok: true, status: 200, text: async () => TXID, json: async () => ({}) }; };
  const res = await run({ action: "broadcast", hex });
  assert.equal(res.statusCode, 200);
  assert.deepEqual(res.body, { txid: TXID });
  assert.equal(calls[0].method, "POST");
  assert.match(calls[0].url, /\/tx$/);
});

test("broadcast: a rejected transaction returns the network's short reason", async () => {
  global.fetch = async () => ({ ok: false, status: 400, text: async () => "min relay fee not met" + " ".repeat(5), json: async () => ({}) });
  const res = await run({ action: "broadcast", hex: "02000000" + "00".repeat(60) });
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error, "rejected");
  assert.equal(res.body.reason, "min relay fee not met");
});


test("broadcast: non-400 HTTP failures are ambiguous and keep the pending signed transaction", async () => {
  const hex = "02000000" + "00".repeat(60);
  for (const status of [401, 403, 408, 409, 425, 429, 500, 502, 503]) {
    global.fetch = async () => ({
      ok: false,
      status,
      text: async () => "upstream response",
      json: async () => ({})
    });
    const res = await run({ action: "broadcast", hex });
    assert.equal(res.statusCode, 504, "HTTP " + status);
    assert.deepEqual(res.body, { error: "unknown" }, "HTTP " + status);
  }
});

test("broadcast: anything that is not hex is refused before any call", async () => {
  const res = await run({ action: "broadcast", hex: "zz" + "00".repeat(60) });
  assert.equal(res.statusCode, 400);
  assert.equal(calls.length, 0);
});


test("status: accepts only a boolean confirmed field from upstream", async () => {
  reply = { status: 200, json: { confirmed: true } };
  let r = await run({ action: "status", txid: TXID });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.body, { confirmed: true, known: true });

  reply = { status: 200, json: { confirmed: false } };
  r = await run({ action: "status", txid: TXID });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.body, { confirmed: false, known: true });

  for (const malformed of [{ confirmed: "false" }, { confirmed: 0 }, {}, null, []]) {
    reply = { status: 200, json: malformed };
    r = await run({ action: "status", txid: TXID });
    assert.equal(r.statusCode, 502, JSON.stringify(malformed));
    assert.deepEqual(r.body, { error: "upstream" });
  }
});

test("status: an unknown transaction remains unconfirmed", async () => {
  reply = { status: 404, json: {} };
  const r = await run({ action: "status", txid: TXID });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.body, { confirmed: false, known: false });
});

test("history: returns only address-owned values after validating safe satoshi integers", async () => {
  reply = { status: 200, json: [{
    txid: TXID,
    status: { confirmed: true, block_time: 1700000000 },
    vout: [
      { scriptpubkey_address: ADDR, value: 9000 },
      { scriptpubkey_address: "other", value: 7000 },
    ],
    vin: [
      { prevout: { scriptpubkey_address: ADDR, value: 12000 } },
      { prevout: { scriptpubkey_address: "other", value: 4000 } },
    ],
  }] };
  const r = await run({ action: "history", address: ADDR });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.body.txs, [{ txid: TXID, confirmed: true, time: 1700000000, received: 9000, sent: 12000 }]);
});

test("history: unsafe, negative, malformed, or overflowing output values fail closed", async () => {
  const tx = { txid: TXID, status: {}, vout: [], vin: [] };
  for (const value of [Number.MAX_SAFE_INTEGER + 1, -1, "1000", 2100000000000001]) {
    reply = { status: 200, json: [{ ...tx, vout: [{ scriptpubkey_address: ADDR, value }] }] };
    assert.equal((await run({ action: "history", address: ADDR })).statusCode, 502, String(value));
  }
  reply = { status: 200, json: [{ ...tx, vout: [
    { scriptpubkey_address: ADDR, value: 2100000000000000 },
    { scriptpubkey_address: ADDR, value: 1 },
  ] }] };
  assert.equal((await run({ action: "history", address: ADDR })).statusCode, 502);
  reply = { status: 200, json: [{ ...tx, vin: [{ prevout: { scriptpubkey_address: ADDR, value: Number.MAX_SAFE_INTEGER + 1 } }] }] };
  assert.equal((await run({ action: "history", address: ADDR })).statusCode, 502);
});

test("history: malformed transaction records are not silently converted into empty history", async () => {
  reply = { status: 200, json: [{ txid: "bad", vout: [], vin: [], status: {} }] };
  assert.equal((await run({ action: "history", address: ADDR })).statusCode, 502);
  reply = { status: 200, json: { txs: [] } };
  assert.equal((await run({ action: "history", address: ADDR })).statusCode, 502);
});

test("utxo: duplicate outpoints and values above Bitcoin's supply limit are refused", async () => {
  const duplicate = { txid: TXID, vout: 2, value: 5000, status: { confirmed: true } };
  reply = { status: 200, json: [
    duplicate,
    { ...duplicate, value: 9000 },
    { txid: "cd".repeat(32), vout: 0, value: 2100000000000001, status: { confirmed: true } },
    { txid: "ef".repeat(32), vout: -1, value: 1000, status: { confirmed: true } },
  ] };
  const r = await run({ action: "utxo", address: ADDR });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.body.utxos, [{ txid: TXID, vout: 2, value: 5000, confirmed: true }]);
});

test("balance: malformed, unsafe, or over-supply upstream monetary totals fail closed", async () => {
  reply = { status: 200, json: {
    chain_stats: { funded_txo_sum: Number.MAX_SAFE_INTEGER + 1, spent_txo_sum: 0 },
    mempool_stats: { funded_txo_sum: 0, spent_txo_sum: 0 },
  } };
  assert.equal((await run({ address: ADDR })).statusCode, 502);
  reply = { status: 200, json: {
    chain_stats: { funded_txo_sum: 2100000000000000, spent_txo_sum: 0 },
    mempool_stats: { funded_txo_sum: 1, spent_txo_sum: 0 },
  } };
  assert.equal((await run({ address: ADDR })).statusCode, 502);
  reply = { status: 200, json: {
    chain_stats: { funded_txo_sum: 1000, spent_txo_sum: 2000 },
    mempool_stats: { funded_txo_sum: 0, spent_txo_sum: 0 },
  } };
  assert.equal((await run({ address: ADDR })).statusCode, 502);
});

test("an unknown action is refused", async () => {
  const res = await run({ action: "sign", address: ADDR });
  assert.equal(res.statusCode, 400);
  assert.equal(res.body.error, "bad_action");
});

test("balance while a send is pending: the mempool side is negative but the total is returned", async () => {
  // 100000 confirmed. A pending send spends 100000 and returns 10000 change: mempool net is -90000.
  reply = { status: 200, json: { chain_stats: { funded_txo_sum: 100000, spent_txo_sum: 0 }, mempool_stats: { funded_txo_sum: 10000, spent_txo_sum: 100000 } } };
  const res = await run({ action: "balance", address: ADDR });
  assert.equal(res.statusCode, 200);
  assert.equal(res.body.sats, "10000");
});

test("balance: a negative confirmed (chain) side still fails closed", async () => {
  reply = { status: 200, json: { chain_stats: { funded_txo_sum: 100, spent_txo_sum: 200 }, mempool_stats: { funded_txo_sum: 0, spent_txo_sum: 0 } } };
  const res = await run({ action: "balance", address: ADDR });
  assert.equal(res.statusCode, 502);
});

test("history with an uppercase bech32 address matches the lowercase owner address in the output", async () => {
  // The data service answers with lowercase addresses; an uppercase request must still match its own outputs.
  const tx = { txid: TXID, status: { confirmed: true, block_time: 1700000000 }, vin: [], vout: [{ scriptpubkey_address: ADDR, value: 9000 }] };
  reply = { status: 200, json: [tx] };
  const r = await run({ action: "history", address: ADDR.toUpperCase() });
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.txs[0].received, 9000);
});
