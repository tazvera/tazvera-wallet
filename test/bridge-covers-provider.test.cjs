/* Tazvera wallet · every method the Android provider may send is answered by the bridge (never 4200).
   The two lists are written by hand in two places (the provider ships to the dApp page and cannot import the
   wallet's file), so this test is what keeps them the same. Run: node --test test/bridge-covers-provider.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ROOT = path.resolve(__dirname, "..");
const bridgeSrc = fs.readFileSync(path.join(ROOT, "app/walletconnect/bridge.js"), "utf8");
const providerSrc = fs.readFileSync(path.join(ROOT, "android/app/src/main/assets/provider.js"), "utf8");
const SITE = "pancakeswap.finance";
const ADDR = "0x2222222222222222222222222222222222222222";

// the methods the provider says it may send (its READ_ONLY table)
const providerMethods = [...providerSrc.match(/var READ_ONLY = \{([^}]*)\}/)[1].matchAll(/(\w+):\s*1/g)].map((m) => m[1]);

// the methods the bridge answers: its two lists, plus the ones it answers itself (m === "...")
function bridgeMethods() {
  const arr = (name) => JSON.parse(bridgeSrc.match(new RegExp("var " + name + " = (\\[[^\\]]*\\])"))[1].replace(/'/g, '"'));
  const own = [...bridgeSrc.matchAll(/m === "(\w+)"/g)].map((m) => m[1]);
  return new Set([...arr("READ_RPC"), ...arr("RAW_RPC"), ...own]);
}

test("the provider lists only methods the bridge answers", () => {
  assert.ok(providerMethods.length >= 9, "the provider list was read");
  const have = bridgeMethods();
  const missing = providerMethods.filter((m) => !have.has(m));
  assert.deepEqual(missing, [], "provider methods with no bridge answer");
});

test("each provider method gets a real answer from the bridge, not 4200", async () => {
  const store = new Map([["tz_dapp_sites", JSON.stringify([SITE])]]);
  const out = {};
  const fetched = [];
  const win = {
    tazWalletNative: { postMessage: (s) => { const j = JSON.parse(s); out[j.id] = j.out; } },
    tazveraProvider: { request: async () => "0x1" },
    NETS: { bsc: { chainId: "0x38", rpc: "https://rpc.example", alt: [] } }
  };
  const ctx = vm.createContext({
    window: win, L: { en: {}, hi: {} }, t: (k) => k, console, setTimeout, clearTimeout, AbortController,
    fetch: async (url, init) => { fetched.push({ url, body: JSON.parse(init.body) }); return { json: async () => ({ jsonrpc: "2.0", id: 1, result: null }) }; },
    sessionStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
    CPW: { has: () => true, unlocked: () => true, address: () => ADDR, chainHex: () => "0x38", unlock: async () => {} },
    askPin: () => {}, wcConfirmSheet: () => {}, wcAskSign: () => {}, wcAskTx: () => {},
    NetworkRegistry: { resolve: (k) => { const x = Object.values(win.NETS).find((n) => n.chainId.toLowerCase() === String(k).toLowerCase()); return x ? { name: "BNB Smart Chain", chainId: x.chainId.toLowerCase(), rpcs: [x.rpc].concat(x.alt || []) } : null } }
  });
  vm.runInContext(bridgeSrc, ctx);
  const handle = win.tazBridgeFromNative;
  providerMethods.forEach((m, i) => handle(SITE, String(i), JSON.stringify({ method: m, params: [] })));
  await new Promise((r) => setTimeout(r, 50));
  for (let i = 0; i < providerMethods.length; i++) {
    const o = out[String(i)];
    assert.ok(o, providerMethods[i] + " got no answer");
    assert.notEqual(o.error && o.error.code, 4200, providerMethods[i] + " is not supported by the bridge");
  }
  assert.deepEqual(out["" + providerMethods.indexOf("net_version")], { result: "56" });
  const raw = fetched.map((f) => f.body.method).sort();
  /* read-only queries that go straight to the network RPC (never signed) */
  const RAW = ["eth_getBlockByHash", "eth_getBlockByNumber", "eth_getCode", "eth_feeHistory", "eth_getLogs", "eth_getStorageAt", "eth_getTransactionByHash", "eth_getTransactionCount", "eth_getTransactionReceipt", "eth_maxPriorityFeePerGas"].sort();
  assert.deepEqual(raw, RAW, "read-only queries go to the network RPC");
  assert.equal(fetched[0].url, "https://rpc.example");
});
