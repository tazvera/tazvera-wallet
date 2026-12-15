/* Tron, native TRX send, server side: build an unsigned TRX transfer (amount in sun). Nothing is signed or broadcast here.
   Run with: node --test test/tron-native-send-api.test.cjs */
"use strict";
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");

const root = path.join(__dirname, "..");
const guardPath = path.join(root, "lib", "guard.js");
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: { originOk: () => true, check: async () => true } };
const handler = require(path.join(root, "api", "tron.js"));

const FROM = "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH";
const TO = "TCFLL5dx5ZJdKnWuesXxi1VPwjLVmWZZy9";
let calls, realFetch, reply;

function fakeRes() {
  return { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
}
async function run(body) {
  const res = fakeRes();
  await handler({ method: "POST", body, headers: {} }, res);
  return res;
}

beforeEach(() => {
  calls = [];
  reply = null;
  realFetch = global.fetch;
  global.fetch = async (url, init) => {
    calls.push({ url: String(url), body: init && init.body ? JSON.parse(init.body) : null });
    if (reply === "upstream") return { ok: false, status: 500, json: async () => { throw new Error("no json"); } };
    return { ok: true, status: 200, json: async () => reply };
  };
});
afterEach(() => { global.fetch = realFetch; });

test("a native transfer is built with createtransaction and returns the unsigned transaction", async () => {
  reply = { txID: "ab".repeat(32), raw_data_hex: "0a0b", raw_data: { contract: [] }, visible: true };
  const r = await run({ action: "nativebuild", from: FROM, to: TO, amount: "1500000" });
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.transaction.txID, "ab".repeat(32));
  assert.equal(r.body.transaction.raw_data_hex, "0a0b");
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.trongrid.io/wallet/createtransaction");
  assert.deepEqual(calls[0].body, { owner_address: FROM, to_address: TO, amount: 1500000, visible: true });
});

test("a native build refuses a bad amount or address before it calls the node", async () => {
  for (const amount of ["0", "1.5", "-1", "", "1e6", "9999999999999999999"]) {
    const r = await run({ action: "nativebuild", from: FROM, to: TO, amount });
    assert.equal(r.statusCode, 400, "amount " + amount);
  }
  const bad = await run({ action: "nativebuild", from: FROM, to: "TNOTVALID", amount: "1" });
  assert.equal(bad.statusCode, 400);
  assert.equal(calls.length, 0);
});

test("a refused native build is 422 with the node's reason, not a transaction", async () => {
  reply = { Error: "account does not exist" };
  const r = await run({ action: "nativebuild", from: FROM, to: TO, amount: "1500000" });
  assert.equal(r.statusCode, 422);
  assert.equal(r.body.error, "rejected");
  assert.equal(r.body.reason, "account does not exist");
  assert.equal(r.body.transaction, undefined);
});

test("a node outage on native build is 502", async () => {
  reply = "upstream";
  const r = await run({ action: "nativebuild", from: FROM, to: TO, amount: "1500000" });
  assert.equal(r.statusCode, 502);
});
