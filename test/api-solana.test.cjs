/* Tazvera wallet · api/solana.js: read-only RPC proxy. Run with: node --test test/api-solana.test.cjs */
"use strict";
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.join(__dirname, "..");
const guardPath = path.join(root, "lib", "guard.js");
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: { originOk: () => true, check: async () => true } };
const handler = require(path.join(root, "api", "solana.js"));

const ADDR = "So11111111111111111111111111111111111111112"; // valid base58 public key shape (43 chars)
let calls, realFetch, oldDevnet;

function fakeRes() {
  return { statusCode: 200, body: null, headers: {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; }, setHeader(k, v) { this.headers[k] = v; } };
}
async function run(body, method = "POST") {
  const res = fakeRes();
  await handler({ method, body, headers: {} }, res);
  return res;
}

beforeEach(() => {
  calls = [];
  oldDevnet = process.env.SOLANA_DEVNET;
  delete process.env.SOLANA_DEVNET;
  realFetch = global.fetch;
  global.fetch = async (url, opts) => { calls.push({ url, body: JSON.parse(opts.body) }); return { json: async () => ({ result: { context: { slot: 1 }, value: 1500000000 } }) }; };
});
afterEach(() => {
  global.fetch = realFetch;
  if (oldDevnet === undefined) delete process.env.SOLANA_DEVNET; else process.env.SOLANA_DEVNET = oldDevnet;
});

test("GET is refused", async () => {
  const r = await run(undefined, "GET");
  assert.equal(r.statusCode, 405);
  assert.equal(calls.length, 0);
});

test("getBalance goes to mainnet and returns the result", async () => {
  const r = await run({ method: "getBalance", params: [ADDR] });
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.result.value, 1500000000);
  assert.equal(calls[0].url, "https://api.mainnet-beta.solana.com");
  assert.equal(calls[0].body.method, "getBalance");
  assert.deepEqual(calls[0].body.params, [ADDR, { commitment: "confirmed" }]);
  assert.equal(r.headers["Cache-Control"], "no-store");
});

test("a bad address is refused before any RPC call", async () => {
  for (const bad of ["", "0x4be603B19668D3F4124445F9224A6C83EC84BC86", "O".repeat(40), "short", 12]) {
    const r = await run({ method: "getBalance", params: [bad] });
    assert.equal(r.statusCode, 400, JSON.stringify(bad));
  }
  assert.equal(calls.length, 0);
});

test("sendTransaction is not allowed in step 2", async () => {
  const r = await run({ method: "sendTransaction", params: ["AAAA"] });
  assert.equal(r.statusCode, 400);
  assert.equal(calls.length, 0);
});

test("devnet is refused unless the server setting is on", async () => {
  const r = await run({ net: "devnet", method: "getBalance", params: [ADDR] });
  assert.equal(r.statusCode, 404);
  assert.equal(calls.length, 0);
});

test("devnet works only with SOLANA_DEVNET=1", async () => {
  process.env.SOLANA_DEVNET = "1";
  const r = await run({ net: "devnet", method: "getBalance", params: [ADDR] });
  assert.equal(r.statusCode, 200);
  assert.equal(calls[0].url, "https://api.devnet.solana.com");
});

test("an RPC error becomes 502 and nothing else leaks", async () => {
  global.fetch = async () => { throw new Error("boom with secret detail"); };
  const r = await run({ method: "getBalance", params: [ADDR] });
  assert.equal(r.statusCode, 502);
  assert.equal(r.body.error, "rpc_unreachable");
  assert.ok(!JSON.stringify(r.body).includes("secret"));
});

const SIGNATURE = "5".repeat(88); // shape-valid base58 signature
const TX = "AQAB".repeat(40);      // shape-valid base64 (160 chars)

test("sendTransaction forwards the signed transaction as base64 to mainnet", async () => {
  const r = await run({ method: "sendTransaction", params: [TX] });
  assert.equal(r.statusCode, 200);
  assert.equal(calls[0].body.method, "sendTransaction");
  assert.deepEqual(calls[0].body.params, [TX, { encoding: "base64", preflightCommitment: "confirmed", maxRetries: 3 }]);
});

test("sendTransaction refuses anything that is not a base64 transaction", async () => {
  for (const bad of ["", "not base64!", "A".repeat(2000), 123, ["AQAB"]]) {
    const r = await run({ method: "sendTransaction", params: [bad] });
    assert.equal(r.statusCode, 400, JSON.stringify(bad).slice(0, 40));
  }
  assert.equal(calls.length, 0);
});

test("getSignatureStatuses takes exactly one valid signature", async () => {
  const ok = await run({ method: "getSignatureStatuses", params: [[SIGNATURE]] });
  assert.equal(ok.statusCode, 200);
  assert.deepEqual(calls[0].body.params, [[SIGNATURE], { searchTransactionHistory: false }]);
  for (const bad of [[], ["short"], [SIGNATURE, SIGNATURE], SIGNATURE]) {
    const r = await run({ method: "getSignatureStatuses", params: [bad] });
    assert.equal(r.statusCode, 400);
  }
});
