/* Bitcoin: late responses from a previous wallet must not replace the selected wallet's balance or activity. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "app", "bitcoin", "btc-wallet.js"), "utf8");
function extract(name) {
  const start = source.indexOf("function " + name + "(");
  assert.notEqual(start, -1, name + " exists");
  const end = source.indexOf("\n}", start);
  assert.notEqual(end, -1, name + " closes");
  return source.slice(start, end + 2);
}
function deferred() {
  let resolve;
  const promise = new Promise(r => { resolve = r; });
  return { promise, resolve };
}
function response(body) {
  return { ok: true, json: async () => body };
}
async function tick() { await Promise.resolve(); await Promise.resolve(); }

test("a slow balance response from the previous wallet cannot overwrite the selected wallet", async () => {
  const pending = {};
  const ctx = {
    BTC_STATE: { addr: "", sats: null }, BTC_BALANCE_LOAD: 0,
    S: { balErr: false, balDone: false },
    N: () => ({ kind: "bitcoin" }), safeRerender: () => true, render() {},
    btcAddrNow: (() => { const a = ["wallet-A", "wallet-B"]; return () => Promise.resolve(a.shift()); })(),
    loadMk: () => Promise.resolve(), btcResendPending() {}, btcCheckRows() {},
    AbortSignal: { timeout: () => 1 },
    fetch: async (_url, options) => {
      const address = JSON.parse(options.body).address;
      const d = deferred(); pending[address] = d; return d.promise;
    }
  };
  vm.createContext(ctx);
  vm.runInContext(extract("btcHomeLoad"), ctx);
  const first = ctx.btcHomeLoad();
  await tick();
  const second = ctx.btcHomeLoad();
  await tick();
  pending["wallet-B"].resolve(response({ sats: "222" }));
  await second;
  pending["wallet-A"].resolve(response({ sats: "111" }));
  await first;
  assert.equal(ctx.BTC_STATE.addr, "wallet-B");
  assert.equal(ctx.BTC_STATE.sats, 222);
  assert.equal(ctx.S.balErr, false);
});

test("a slow activity response from the previous wallet cannot replace the selected wallet's history", async () => {
  const pending = {};
  const ctx = {
    BTC_HISTORY_LOAD: 0, S: { net: "bitcoin", tab: "act" }, REMOTE: { bitcoin: [] },
    btcAddrNow: (() => { const a = ["wallet-A", "wallet-B"]; return () => Promise.resolve(a.shift()); })(),
    btcTxRows: txs => txs, render() {},
    AbortSignal: { timeout: () => 1 },
    fetch: async (_url, options) => {
      const address = JSON.parse(options.body).address;
      const d = deferred(); pending[address] = d; return d.promise;
    }
  };
  vm.createContext(ctx);
  vm.runInContext(extract("btcLoadHistory"), ctx);
  const first = ctx.btcLoadHistory();
  await tick();
  const second = ctx.btcLoadHistory();
  await tick();
  pending["wallet-B"].resolve(response({ txs: ["history-B"] }));
  await second;
  pending["wallet-A"].resolve(response({ txs: ["history-A"] }));
  await first;
  assert.deepEqual(Array.from(ctx.REMOTE.bitcoin), ["history-B"]);
});
