/* Tron, TRC-20 send, server side: build an unsigned transfer, broadcast a signed one, read its status.
   The server never signs and never sees a key. Run with: node --test test/tron-trc20-send-api.test.cjs */
"use strict";
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const crypto = require("crypto");

const root = path.join(__dirname, "..");
const guardPath = path.join(root, "lib", "guard.js");
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: { originOk: () => true, check: async () => true } };
const handler = require(path.join(root, "api", "tron.js"));

const USDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const FROM = "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH";
const TO = "TCFLL5dx5ZJdKnWuesXxi1VPwjLVmWZZy9";
const RAW = "0a0202002208aabbccddeeff001140";
const TXID = crypto.createHash("sha256").update(Buffer.from(RAW, "hex")).digest("hex");
const SIG = "ab".repeat(32) + "cd".repeat(32) + "1b";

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
  reply = {};
  realFetch = global.fetch;
  global.fetch = async (url, init) => {
    const body = init && init.body ? JSON.parse(init.body) : {};
    calls.push({ url: String(url), body });
    const r = reply[String(url).replace("https://api.trongrid.io", "")];
    if (r === "upstream") return { ok: false, status: 500, json: async () => ({}) };
    return { ok: true, status: 200, json: async () => r || {} };
  };
});
afterEach(() => { global.fetch = realFetch; });

/* ---- tokenbuild ---- */

test("tokenbuild asks the node for a USDT transfer with the fee cap and returns the unsigned transaction", async () => {
  reply["/wallet/triggersmartcontract"] = { result: { result: true }, transaction: { txID: TXID, raw_data_hex: RAW, raw_data: {} }, energy_used: 14000 };
  const r = await run({ action: "tokenbuild", from: FROM, contract: USDT, to: TO, amount: "1234567" });
  assert.equal(r.statusCode, 200);
  assert.equal(r.body.transaction.txID, TXID);
  assert.equal(r.body.energyUsed, 14000);
  const c = calls[0].body;
  assert.equal(c.owner_address, FROM);
  assert.equal(c.contract_address, USDT);
  assert.equal(c.function_selector, "transfer(address,uint256)");
  assert.equal(c.fee_limit, 50000000);
  assert.equal(c.call_value, 0);
  assert.equal(c.parameter.length, 128);
  assert.equal(BigInt("0x" + c.parameter.slice(64)), 1234567n);
});

test("tokenbuild refuses a bad amount or address before it calls the node", async () => {
  for (const amount of ["0", "1.5", "-1", "", "1e6", "9".repeat(40)]) {
    const r = await run({ action: "tokenbuild", from: FROM, contract: USDT, to: TO, amount });
    assert.equal(r.statusCode, 400, "amount " + amount);
  }
  const bad = await run({ action: "tokenbuild", from: FROM, contract: USDT, to: "TNOTVALID", amount: "1" });
  assert.equal(bad.statusCode, 400);
  assert.equal(calls.length, 0);
});

test("tokenbuild reports a rejected build as 422, not as a transaction", async () => {
  reply["/wallet/triggersmartcontract"] = { result: { result: false, message: "" } };
  const r = await run({ action: "tokenbuild", from: FROM, contract: USDT, to: TO, amount: "1" });
  assert.equal(r.statusCode, 422);
  assert.equal(r.body.error, "rejected");
  assert.equal(r.body.transaction, undefined);
});

test("tokenbuild maps a node outage to 502", async () => {
  reply["/wallet/triggersmartcontract"] = "upstream";
  const r = await run({ action: "tokenbuild", from: FROM, contract: USDT, to: TO, amount: "1" });
  assert.equal(r.statusCode, 502);
});

/* ---- broadcast ---- */

test("broadcast sends a transaction whose id is the hash of its raw data", async () => {
  reply["/wallet/broadcasttransaction"] = { result: true, txid: TXID };
  const r = await run({ action: "broadcast", transaction: { txID: TXID, raw_data_hex: RAW, raw_data: {} }, signature: [SIG] });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.body, { txid: TXID });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].body.txID, TXID);
  assert.deepEqual(calls[0].body.signature, [SIG]);
});

test("broadcast refuses an id that does not match the raw data, without sending", async () => {
  const r = await run({ action: "broadcast", transaction: { txID: "00".repeat(32), raw_data_hex: RAW, raw_data: {} }, signature: [SIG] });
  assert.equal(r.statusCode, 400);
  assert.equal(calls.length, 0);
});

test("broadcast refuses anything but exactly one 65-byte signature", async () => {
  const tx = { txID: TXID, raw_data_hex: RAW, raw_data: {} };
  for (const signature of [[], [SIG, SIG], [SIG.slice(2)], ["zz".repeat(65)], SIG]) {
    const r = await run({ action: "broadcast", transaction: tx, signature });
    assert.equal(r.statusCode, 400);
  }
  assert.equal(calls.length, 0);
});

test("broadcast reports a rejected transaction with the node's reason", async () => {
  const hex = Buffer.from("BANDWITH_ERROR").toString("hex");
  reply["/wallet/broadcasttransaction"] = { result: false, code: "BANDWITH_ERROR", message: hex };
  const r = await run({ action: "broadcast", transaction: { txID: TXID, raw_data_hex: RAW, raw_data: {} }, signature: [SIG] });
  assert.equal(r.statusCode, 400);
  assert.equal(r.body.error, "rejected");
  assert.match(r.body.reason, /BANDWITH_ERROR/);
});

/* ---- txinfo ---- */

test("txinfo reports an unknown id as not known", async () => {
  reply["/wallet/gettransactioninfobyid"] = {};
  const r = await run({ action: "txinfo", txid: TXID });
  assert.deepEqual(r.body, { known: false, confirmed: false, failed: false });
});

test("txinfo reports a confirmed success and a confirmed failure", async () => {
  reply["/wallet/gettransactioninfobyid"] = { id: TXID, blockNumber: 70000000, receipt: { result: "SUCCESS" } };
  let r = await run({ action: "txinfo", txid: TXID });
  assert.deepEqual(r.body, { known: true, confirmed: true, failed: false });
  reply["/wallet/gettransactioninfobyid"] = { id: TXID, blockNumber: 70000001, receipt: { result: "OUT_OF_ENERGY" } };
  r = await run({ action: "txinfo", txid: TXID });
  assert.deepEqual(r.body, { known: true, confirmed: true, failed: true });
});

test("txinfo refuses a malformed id without calling the node", async () => {
  const r = await run({ action: "txinfo", txid: "not-a-hash" });
  assert.equal(r.statusCode, 400);
  assert.equal(calls.length, 0);
});
