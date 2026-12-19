/* Tazvera devnet adapter, read-only part: GET /chain, /balance/<addr>, /pending/<addr>. Run: node --test test/tazvera-chain-readonly.test.cjs
   The real-node test runs only when TAZ_NODE_URL is set (for example http://127.0.0.1:8001). */
"use strict";
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(root, "app", "tazvera", "tazvera-chain.js"), "utf8");
const ctx = { fetch: null, AbortSignal: { timeout: () => undefined }, BigInt, Number, String, Object, Array, JSON, Promise, Error };
vm.createContext(ctx);
vm.runInContext(src, ctx);
const T = ctx;

const NODE = "http://127.0.0.1:8001";
const ADDR = "0123456789abcdef0123456789abcdef01234567";
let calls, reply;

beforeEach(() => {
  calls = [];
  reply = {};
  ctx.fetch = async (url) => {
    calls.push(String(url));
    const r = reply[String(url).replace(NODE, "")];
    if (r instanceof Error) throw r;
    if (!r) return { ok: false, status: 404, json: async () => ({ error: "not_found" }) };
    return { ok: r.status === undefined || (r.status >= 200 && r.status < 300), status: r.status || 200, json: async () => r.body };
  };
});

test("chain: returns the chain id, protocol, fee and height", async () => {
  reply["/chain"] = { body: { chain_id: "tazvera-local-prototype-v1", protocol_version: 4, transfer_fee: "1000", height: "12" } };
  const r = await T.tzChain(NODE);
  assert.deepEqual(r, { ok: true, chainId: "tazvera-local-prototype-v1", protocol: 4, fee: "1000", height: "12" });
  assert.equal(calls[0], NODE + "/chain");
});

test("chain: a different chain id is refused", async () => {
  reply["/chain"] = { body: { chain_id: "something-else", protocol_version: 4, transfer_fee: "1000", height: "1" } };
  assert.deepEqual(await T.tzChain(NODE), { ok: false, reason: "wrong_chain" });
});

test("balance: adds the fee to a send check, amounts stay strings", async () => {
  reply[`/balance/${ADDR}`] = { body: { balance: "5000000", nonce: "3" } };
  const r = await T.tzBalance(NODE, ADDR);
  assert.deepEqual(r, { ok: true, balance: "5000000", nonce: "3" });
  assert.equal(T.tzCanSend(r.balance, "4000000", "1000"), true, "4,001,000 fits in 5,000,000");
  assert.equal(T.tzCanSend(r.balance, "4999500", "1000"), false, "amount + fee is more than the balance");
});

test("balance: an address with 0x, or not 40 hex characters, is refused before any call", async () => {
  assert.deepEqual(await T.tzBalance(NODE, "0x" + ADDR), { ok: false, reason: "bad_address" });
  assert.deepEqual(await T.tzBalance(NODE, "abc"), { ok: false, reason: "bad_address" });
  assert.equal(calls.length, 0);
});

test("pending: returns the pending count and the next nonce", async () => {
  reply[`/pending/${ADDR}`] = { body: { address: ADDR, pending: "1", next_nonce: "4" } };
  assert.deepEqual(await T.tzPending(NODE, ADDR), { ok: true, pending: "1", nextNonce: "4" });
});

test("pending: a standalone node (no producer API) gives a clear reason, not a crash", async () => {
  reply[`/pending/${ADDR}`] = { status: 405, body: { error: "method_not_allowed" } };
  assert.deepEqual(await T.tzPending(NODE, ADDR), { ok: false, reason: "http_405" });
});

test("node is off: a clear 'could not reach the node' reason, never a throw", async () => {
  reply["/chain"] = new TypeError("fetch failed");
  reply[`/balance/${ADDR}`] = new TypeError("fetch failed");
  const a = await T.tzChain(NODE), b = await T.tzBalance(NODE, ADDR);
  assert.deepEqual(a, { ok: false, reason: "node_offline" });
  assert.deepEqual(b, { ok: false, reason: "node_offline" });
  assert.match(T.tzMessage(a.reason), /नोड से नहीं जुड़ पाए/);
});

test("a slow node is treated as offline too (timeout)", async () => {
  const e = new Error("timeout"); e.name = "TimeoutError";
  reply["/chain"] = e;
  assert.deepEqual(await T.tzChain(NODE), { ok: false, reason: "node_offline" });
});

test("amounts are shown in TZV with 6 decimals, exactly (no floating point)", () => {
  assert.equal(T.tzFmt("5000000"), "5");
  assert.equal(T.tzFmt("1000"), "0.001");
  assert.equal(T.tzFmt("123456789012345678901234"), "123456789012345678.901234");
  assert.equal(T.tzFmt("0"), "0");
});

const REAL = process.env.TAZ_NODE_URL;
test("real node: reads chain and balance from the running local node", { skip: REAL ? false : "set TAZ_NODE_URL to run against a running node" }, async () => {
  ctx.fetch = fetch; // the real one, for this test only
  const c = await T.tzChain(REAL);
  assert.equal(c.ok, true, "chain answered: " + JSON.stringify(c));
  assert.equal(c.chainId, "tazvera-local-prototype-v1");
  const b = await T.tzBalance(REAL, ADDR);
  assert.equal(b.ok, true, "balance answered: " + JSON.stringify(b));
});
