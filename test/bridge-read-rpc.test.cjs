/* Tazvera wallet · Android bridge: read-only chain queries.
   Run with: node --test test/bridge-read-rpc.test.cjs
   Runs the real app/walletconnect/bridge.js with stubs. Checks that reads reach the in-app provider only
   for an approved site, and that signing still goes through the confirmation path. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const bridgeSrc = fs.readFileSync(path.join(ROOT, "app/walletconnect/bridge.js"), "utf8");
const connectSrc = fs.readFileSync(path.join(ROOT, "app/walletconnect/connect.js"), "utf8");
const ADDR = "0x2222222222222222222222222222222222222222";
const SITE = "pancakeswap.finance";

function setup(approved){
  const calls = { provider: [], sheet: [], sign: [], tx: [], out: [] };
  const store = new Map();
  if(approved) store.set("tz_dapp_sites", JSON.stringify([SITE]));
  const win = {
    tazWalletNative: { postMessage: (s) => calls.out.push(JSON.parse(s)) },
    tazveraProvider: { request: async (a) => { calls.provider.push(a); return a.method === "eth_blockNumber" ? "0x10" : "0x1" } },
    NETS: {}
  };
  const ctx = vm.createContext({
    window: win, L: { en: {}, hi: {} }, t: (k) => k,
    sessionStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
    CPW: { has: () => true, unlocked: () => true, address: () => ADDR, chainHex: () => "0x38", unlock: async () => {} },
    askPin: () => {},
    wcConfirmSheet: (title, site, rows, warn, ok) => { calls.sheet.push(title); ok() },
    wcAskSign: (topic, p, addr, ok) => { calls.sign.push(topic); ok("0xsig") },
    wcAskTx: (topic, p, addr, ok) => { calls.tx.push(topic); ok("0xhash") },
    console
  });
  vm.runInContext(bridgeSrc, ctx);
  return { calls, bridge: win.tazBridgeFromNative };
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test("an approved site can read its balance, and the provider answers with the result", async () => {
  const { calls, bridge } = setup(true);
  bridge(SITE, "1", JSON.stringify({ method: "eth_getBalance", params: [ADDR, "latest"] }));
  await tick();
  assert.strictEqual(JSON.stringify(calls.provider), JSON.stringify([{ method: "eth_getBalance", params: [ADDR, "latest"] }]));
  assert.strictEqual(JSON.stringify(calls.out), JSON.stringify([{ id: "1", out: { result: "0x1" } }]));
  assert.strictEqual(calls.sheet.length, 0, "a read must not ask for a confirmation");
});

test("a site that is not approved cannot read through the bridge", async () => {
  const { calls, bridge } = setup(false);
  bridge(SITE, "2", JSON.stringify({ method: "eth_call", params: [{}, "latest"] }));
  await tick();
  assert.strictEqual(calls.provider.length, 0);
  assert.strictEqual(calls.out[0].out.error.code, 4100);
});

test("an unsupported method is still refused, with 4200", async () => {
  const s = setup(true);
  s.bridge(SITE, "3", JSON.stringify({ method: "eth_signTypedData_v4", params: [] }));
  await tick();
  assert.strictEqual(s.calls.out[0].out.error.code, 4200);
  assert.strictEqual(s.calls.provider.length, 0);
});

test("signing still goes through the confirmation path, never straight to the provider", async () => {
  const { calls, bridge } = setup(true);
  bridge(SITE, "4", JSON.stringify({ method: "eth_sendTransaction", params: [{ from: ADDR, to: ADDR, data: "0x" }] }));
  await tick();
  assert.strictEqual(calls.tx.length, 1, "transactions must use wcAskTx");
  assert.strictEqual(calls.provider.length, 0, "transactions must not go to the provider directly");
});

test("WalletConnect: the lock check and the chain check stay before the read path", () => {
  const lock = 'if(typeof CPW === "undefined" || !CPW.unlocked()) return bad(4100, "Wallet is locked");';
  const chain = 'if(String(parseInt(CPW.chainHex(), 16)) !== chainNum) return bad(4902';
  const read = "if(READ.indexOf(m) >= 0){";
  assert.ok(connectSrc.includes(lock), "the locked-wallet check must be unchanged");
  assert.ok(connectSrc.indexOf(lock) < connectSrc.indexOf(read), "lock check comes before reads");
  assert.ok(connectSrc.indexOf(chain) < connectSrc.indexOf(read), "chain check comes before reads");
});
