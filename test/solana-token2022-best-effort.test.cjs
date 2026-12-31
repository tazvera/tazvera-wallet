/* Token-2022 is best effort: a failed Token-2022 call must not hide the classic SPL balances.
   Run: node --test test/solana-token2022-best-effort.test.cjs */
"use strict";
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.join(__dirname, "..");
const guardPath = path.join(root, "lib", "guard.js");
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: { originOk: () => true, check: async () => true } };
const handler = require(path.join(root, "api", "solana.js"));

const ADDR = "So11111111111111111111111111111111111111112";
const CLASSIC = "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA";
let realFetch;

function fakeRes() {
  return { statusCode: 200, body: null, headers: {}, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; }, setHeader(k, v) { this.headers[k] = v; } };
}
async function run(body) {
  const res = fakeRes();
  await handler({ method: "POST", body, headers: {} }, res);
  return res;
}
// program id decides the answer: classic answers with one account; Token-2022 answers as the test says
function fetchWith(t22Reply) {
  return async (url, opts) => {
    const req = JSON.parse(opts.body);
    const isClassic = req.params[1].programId === CLASSIC;
    if (isClassic) return { ok: true, json: async () => ({ jsonrpc: "2.0", id: 1, result: { context: { slot: 9 }, value: [{ pubkey: "a" }] } }) };
    return t22Reply();
  };
}

beforeEach(() => { realFetch = global.fetch; });
afterEach(() => { global.fetch = realFetch; });

test("when the Token-2022 call returns HTTP 500, the classic accounts are still returned", async () => {
  global.fetch = fetchWith(async () => ({ ok: false, status: 500, json: async () => ({}) }));
  const r = await run({ method: "getTokenAccountsByOwner", params: [ADDR] });
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.result.value.length, 1);
});

test("when the Token-2022 call throws, the classic accounts are still returned", async () => {
  global.fetch = fetchWith(async () => { throw new Error("network down"); });
  const r = await run({ method: "getTokenAccountsByOwner", params: [ADDR] });
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.result.value.length, 1);
});

test("when the classic call fails, the whole request fails", async () => {
  global.fetch = async (url, opts) => {
    const req = JSON.parse(opts.body);
    if (req.params[1].programId === CLASSIC) return { ok: false, status: 503, json: async () => ({}) };
    return { ok: true, json: async () => ({ jsonrpc: "2.0", id: 1, result: { context: { slot: 9 }, value: [] } }) };
  };
  const r = await run({ method: "getTokenAccountsByOwner", params: [ADDR] });
  assert.equal(r.statusCode, 502);
  assert.equal(r.body.error, "rpc_error");
});
