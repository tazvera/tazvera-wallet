/* A recovered signed transaction (wallet.js pendRecover) gets one history row. Native sends only; no duplicates. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/features/pending-history.js"), "utf8");
const wallet = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");

function load() {
  const listeners = {};
  const store = { list: [] };
  const ctx = {
    window: { addEventListener: (n, f) => { listeners[n] = f; } },
    N: () => ({ sym: "SHM" }), S: { net: "shardeum", tab: "home" },
    txsAll: () => store.list.slice(), lss: (k, v) => { store.list = v; }, render: () => {}, BigInt, Number, String, Array, Date,
  };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { fire: (n, d) => listeners[n]({ detail: d }), store };
}

test("a recovered native send adds one pending row, once", () => {
  const h = load();
  const d = { hash: "0xabc", to: "0x1", value: "1000000000000000000", data: "0x", time: 5 };
  h.fire("tz-pending-sent", d);
  h.fire("tz-pending-found", d);
  assert.equal(h.store.list.length, 1);
  assert.equal(h.store.list[0].amt, "1");
  assert.equal(h.store.list[0].symbol, "SHM");
  assert.equal(h.store.list[0].st, "pending");
});

test("token transfers are not added (decimals unknown here)", () => {
  const h = load();
  h.fire("tz-pending-sent", { hash: "0xdef", to: "0x2", value: "0", data: "0xa9059cbb" + "00".repeat(64), time: 6 });
  assert.equal(h.store.list.length, 0);
});

test("wallet.js sends the fields the row needs, and no key or PIN", () => {
  assert.match(wallet, /to:tx\.to\|\|"",value:String\(tx\.value\|\|0\),data:tx\.data\|\|"0x"/);
  assert.match(wallet, /function pendInfo\(rec\)/);
  assert.doesNotMatch(wallet.slice(wallet.indexOf("function pendInfo"), wallet.indexOf("async function pendRecover")), /pin|PIN|seed|privateKey/);
});
