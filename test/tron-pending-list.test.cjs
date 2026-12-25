/* Two Tron sends in a row must both stay pending: the second save must not overwrite the first. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function load() {
  const store = {};
  const ctx = { console, localStorage: { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); }, removeItem: (k) => { delete store[k]; } } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("app/tron/tron-send.js", "utf8") + "\n;this.api={tronPendingList,tronPendingAdd,tronPendingRemove};", ctx);
  return ctx.api;
}

test("a second pending transfer does not overwrite the first", () => {
  const a = load();
  a.tronPendingAdd({ txid: "aa", amt: "1", sym: "USDT", to: "T1", time: 1 });
  a.tronPendingAdd({ txid: "bb", amt: "2", sym: "TRX", to: "T2", time: 2 });
  assert.deepEqual([...a.tronPendingList().map((x) => x.txid)].sort(), ["aa", "bb"]);
});

test("removing one leaves the other; the same txid is not added twice", () => {
  const a = load();
  a.tronPendingAdd({ txid: "aa", time: 1 });
  a.tronPendingAdd({ txid: "aa", time: 1 });
  a.tronPendingAdd({ txid: "bb", time: 2 });
  assert.equal(a.tronPendingList().length, 2);
  a.tronPendingRemove("aa");
  assert.deepEqual([...a.tronPendingList().map((x) => x.txid)], ["bb"]);
});

test("an older single-object record is still read", () => {
  const ctx = { console, localStorage: { getItem: () => JSON.stringify({ txid: "old", time: 1 }), setItem() {}, removeItem() {} } };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("app/tron/tron-send.js", "utf8") + "\n;this.l=tronPendingList();", ctx);
  assert.deepEqual([...ctx.l.map((x) => x.txid)], ["old"]);
});
