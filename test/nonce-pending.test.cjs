/* New sends take a nonce above the node's pending count and above this wallet's signed transactions still on the device. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("node:vm");
const wallet = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");

function fns() {
  const pick = (name) => wallet.split("\n").find(l => l.startsWith(name)) || "";
  const block = wallet.slice(wallet.indexOf("var PEND_KEY"), wallet.indexOf("function gasPick"));
  return block;
}
function load(nodeCount, records) {
  const store = { tz_pending_tx: JSON.stringify(records) };
  const ctx = {
    localStorage: { getItem: k => store[k] ?? null, setItem: (k, v) => { store[k] = v } },
    JSON, BigInt, Array, String, Number, Date, Promise, transportErr: () => false,
    window: { dispatchEvent() {} }, CustomEvent: function () {}, W: { address: "0xME" }, E: null,
    curChain: () => "0x1", netFor: () => ({ id: 1, r: ["x"] }),
    prov: () => ({ send: async (m, p) => { ctx.lastTag = p[1]; return "0x" + nodeCount.toString(16) } }),
    broadcastRaw: async () => "0x",
  };
  vm.createContext(ctx);
  vm.runInContext(fns() + "\n;globalThis.__n=nextNonce;globalThis.__lock=withSendLock;", ctx);
  return ctx;
}
const rec = (nonce, extra = {}) => Object.assign({ hash: "0x" + nonce, raw: "0x", chain: "0x1", from: "0xME", nonce: String(nonce), t: Date.now() }, extra);

test("no pending record: the node's pending count is used", async () => {
  const c = load(5n, []);
  assert.equal(String(await c.__n("0xME")), "5");
  assert.equal(c.lastTag, "pending");
});

test("a signed transaction still on the device pushes the nonce above it", async () => {
  const c = load(5n, [rec(5)]);
  assert.equal(String(await c.__n("0xME")), "6");
});

test("an old record below the node's count does not move the nonce", async () => {
  const c = load(5n, [rec(3)]);
  assert.equal(String(await c.__n("0xME")), "5");
});

test("records of another chain or another address are ignored", async () => {
  const c = load(5n, [rec(7, { chain: "0x2" }), rec(9, { from: "0xOTHER" })]);
  assert.equal(String(await c.__n("0xME")), "5");
});

test("wallet.js: new sends use nextNonce; speed-up keeps its explicit nonce", () => {
  assert.match(wallet, /nonce:t\.nonce==null\?await nextNonce\(W\.address\):BigInt\(t\.nonce\)/);
  assert.doesNotMatch(wallet, /eth_getTransactionCount",\[W\.address,"latest"\]/);
});

test("concurrent sends for the same account are serialized", async () => {
  const c = load(0n, []);
  let active = 0, maxActive = 0;
  await Promise.all(Array.from({ length: 8 }, (_, i) => c.__lock("0x1|0xme", async () => {
    active++;
    maxActive = Math.max(maxActive, active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
    return i;
  })));
  assert.equal(maxActive, 1);
});

test("different accounts do not share the nonce submission lock", async () => {
  const c = load(0n, []);
  let active = 0, maxActive = 0;
  await Promise.all(["0x1|0xa", "0x1|0xb"].map(key => c.__lock(key, async () => {
    active++;
    maxActive = Math.max(maxActive, active);
    await new Promise(resolve => setImmediate(resolve));
    active--;
  })));
  assert.equal(maxActive, 2);
});
