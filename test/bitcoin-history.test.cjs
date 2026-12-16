/* Bitcoin activity: incoming and past transactions of the wallet address. Run: node --test test/bitcoin-history.test.cjs */
"use strict";
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const guardPath = path.join(root, "lib", "guard.js");
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: { originOk: () => true, check: async () => true } };
const handler = require(path.join(root, "api", "bitcoin.js"));
const ADDR = "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu";
const OTHER = "bc1qxy2kgdygjrsqtzq2n0yrf2493p83kkfjhx0wlh";

let calls, realFetch, reply;
function fakeRes() { return { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; }
async function run(body) { const res = fakeRes(); await handler({ method: "POST", body, headers: {} }, res); return res; }

beforeEach(() => {
  calls = [];
  reply = [
    // received 0.0015 BTC from someone else (confirmed)
    { txid: "a".repeat(64), status: { confirmed: true, block_time: 1700000000 },
      vin: [{ prevout: { scriptpubkey_address: OTHER, value: 2000000 } }],
      vout: [{ scriptpubkey_address: ADDR, value: 150000 }, { scriptpubkey_address: OTHER, value: 1850000 }] },
    // we sent 0.0005 BTC; change came back, fee is inside the difference (unconfirmed)
    { txid: "b".repeat(64), status: { confirmed: false },
      vin: [{ prevout: { scriptpubkey_address: ADDR, value: 100000 } }],
      vout: [{ scriptpubkey_address: OTHER, value: 50000 }, { scriptpubkey_address: ADDR, value: 45000 }] },
  ];
  realFetch = global.fetch;
  global.fetch = async (url) => { calls.push(String(url)); return { status: 200, ok: true, json: async () => reply, text: async () => JSON.stringify(reply) }; };
});
afterEach(() => { global.fetch = realFetch; });

test("history action reads the address transactions from the data service", async () => {
  const r = await run({ action: "history", address: ADDR });
  assert.equal(r.statusCode, 200);
  assert.ok(calls.some(u => u.endsWith("/address/" + ADDR + "/txs")), "calls /address/<addr>/txs");
});

test("history returns only txid, confirmed, block time and the amounts for our address", async () => {
  const r = await run({ action: "history", address: ADDR });
  assert.deepEqual(r.body, { txs: [
    { txid: "a".repeat(64), confirmed: true, time: 1700000000, received: 150000, sent: 0 },
    { txid: "b".repeat(64), confirmed: false, time: 0, received: 45000, sent: 100000 },
  ] });
  assert.doesNotMatch(JSON.stringify(r.body), /scriptpubkey|prevout|bc1q/, "no other addresses in the answer");
});

test("history refuses a bad address before calling anything", async () => {
  const r = await run({ action: "history", address: "not-an-address" });
  assert.equal(r.statusCode, 400);
  assert.equal(calls.length, 0);
});

/* ---- the app side: btcTxRows turns the answer into activity rows (same shape as a saved send) ---- */
const walletSrc = fs.readFileSync(path.join(root, "app", "bitcoin", "btc-wallet.js"), "utf8");
const sendSrc = fs.readFileSync(path.join(root, "app", "bitcoin", "btc-send.js"), "utf8");
const fmt = sendSrc.match(/function btcFmtSats\(n\)\{[^\n]*\}/)[0];
const fn = walletSrc.slice(walletSrc.indexOf("function btcTxRows("), walletSrc.indexOf("\n}", walletSrc.indexOf("function btcTxRows(")) + 2);
function rows(list) {
  const ctx = { Date: { now: () => 1234 } };
  vm.createContext(ctx);
  vm.runInContext(fmt + "\n" + fn + "\n;this.out = btcTxRows(this.list);", Object.assign(ctx, { list }));
  return JSON.parse(JSON.stringify(ctx.out));
}

test("an incoming transaction is an in row with the received amount, confirmed", () => {
  const [r] = rows([{ txid: "a".repeat(64), confirmed: true, time: 1700000000, received: 150000, sent: 0 }]);
  assert.deepEqual(r, { hash: "a".repeat(64), type: "in", amt: "0.0015", symbol: "BTC", time: 1700000000000, net: "bitcoin", st: "ok" });
});

test("an outgoing transaction is an out row with the amount we lost, pending until confirmed", () => {
  const [r] = rows([{ txid: "b".repeat(64), confirmed: false, time: 0, received: 45000, sent: 100000 }]);
  assert.equal(r.type, "out");
  assert.equal(r.amt, "0.00055");
  assert.equal(r.st, "pending");
  assert.equal(r.time, 1234, "unconfirmed rows use the current time");
});

test("a transaction that does not change our balance is left out", () => {
  assert.deepEqual(rows([{ txid: "c".repeat(64), confirmed: true, time: 5, received: 7, sent: 7 }]), []);
});

test("loadRemote no longer skips Bitcoin; it loads the Bitcoin history", () => {
  const core = fs.readFileSync(path.join(root, "app", "js", "02-core.js"), "utf8");
  const line = core.split("\n").find(l => l.startsWith("async function loadRemote("));
  assert.ok(line, "loadRemote exists");
  assert.doesNotMatch(line, /n\.kind==="bitcoin"\|\|n\.kind==="tron"\)return/, "tron still skipped, bitcoin not");
  assert.match(line, /btcLoadHistory\(\)/);
});
