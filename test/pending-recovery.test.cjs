/* Recovery must retain ambiguous sends until the chain gives a definitive result. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const wallet = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");
/* nextNonce is now async: cut at its own line, so the slice does not end with a dangling "async " */
const recovery = wallet.slice(wallet.indexOf("var PEND_KEY"), wallet.indexOf("async function nextNonce"));
const record = (extra = {}) => Object.assign({
  hash: "0xabc", raw: "0xsigned", chain: "0x1", from: "0xme",
  nonce: "4", to: "0xto", value: "0", data: "0x", t: Date.now()
}, extra);

function load(records, send, broadcastRaw = async () => "0xabc") {
  const store = { tz_pending_tx: JSON.stringify(records) };
  const events = [];
  const ctx = {
    localStorage: {
      getItem: key => store[key] ?? null,
      setItem: (key, value) => { store[key] = value; }
    },
    JSON, BigInt, String, Date, Array,
    W: { address: "0xme" },
    curChain: () => "0x1",
    prov: () => ({ send }),
    broadcastRaw,
    transportErr: e => !!e && e.code === "NETWORK_ERROR",
    window: { dispatchEvent: event => events.push(event) },
    CustomEvent: function(name, init) { this.type = name; this.detail = init.detail; }
  };
  vm.createContext(ctx);
  vm.runInContext(recovery + String.fromCharCode(10) + ";globalThis.__recover=pendRecover;", ctx);
  return { ctx, events, records: () => JSON.parse(store.tz_pending_tx || "[]") };
}

test("confirmed transaction is removed and confirmation status is surfaced", async () => {
  const c = load([record()], async method => method === "eth_getTransactionReceipt"
    ? { status: "0x1", blockNumber: "0x10" } : null);
  await c.ctx.__recover();
  assert.equal(c.records().length, 0);
  assert.equal(c.events[0].type, "tz-pending-confirmed");
  assert.equal(c.events[0].detail.status, "0x1");
});

test("known but unmined transaction stays tracked", async () => {
  const c = load([record()], async method => method === "eth_getTransactionByHash"
    ? { hash: "0xabc", blockNumber: null } : null);
  await c.ctx.__recover();
  assert.equal(c.records().length, 1);
  assert.equal(c.events[0].type, "tz-pending-found");
});

test("missing transaction is rebroadcast and remains tracked for later receipt checks", async () => {
  let broadcasts = 0;
  const c = load([record()], async () => null, async raw => { broadcasts++; assert.equal(raw, "0xsigned"); return "0xabc"; });
  await c.ctx.__recover();
  assert.equal(broadcasts, 1);
  assert.equal(c.records().length, 1);
  assert.equal(c.events[0].type, "tz-pending-sent");
});

test("nonce consumed by another transaction is marked replaced and removed", async () => {
  const c = load([record()], async method => {
    if (method === "eth_getTransactionReceipt" || method === "eth_getTransactionByHash") return null;
    if (method === "eth_getTransactionCount") return "0x5";
    throw Object.assign(new Error("nonce too low"), { code: "NONCE_EXPIRED" });
  }, async () => { throw Object.assign(new Error("nonce too low"), { code: "NONCE_EXPIRED" }); });
  await c.ctx.__recover();
  assert.equal(c.records().length, 0);
  assert.equal(c.events[0].type, "tz-pending-replaced");
});

test("records for another selected chain are preserved", async () => {
  const c = load([record({ chain: "0x2" })], async () => null);
  await c.ctx.__recover();
  assert.equal(c.records().length, 1);
});

test("RPC transport failures preserve the signed transaction", async () => {
  const c = load([record()], async () => { throw Object.assign(new Error("offline"), { code: "NETWORK_ERROR" }); });
  await c.ctx.__recover();
  assert.equal(c.records().length, 1);
});
