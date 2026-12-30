/* Tazvera wallet · locked wallet: which calls still answer.
   Run with: node --test test/locked-calls.test.cjs
   Two calls answer while locked: eth_accounts (empty list) and eth_chainId (the chain number, no address, no key).
   Everything else that needs the key is refused (WalletConnect) or asks the PIN first (Android bridge). */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const connect = read("app/walletconnect/connect.js");
const bridge = read("app/walletconnect/bridge.js");
const ADDR = "0x2222222222222222222222222222222222222222";

function wcLoad(locked){
  const replies = [], calls = [];
  const start = connect.indexOf("function wcSessionPermission(");
  const requestStart = connect.indexOf("function wcOnRequest(", start + 10);\n  const end = connect.indexOf("\nfunction ", requestStart + 10);
  const ctx = vm.createContext({
    CPW: { unlocked: () => !locked, has: () => true, address: () => ADDR, chainHex: () => "0x38" },
    wcReply: (topic, id, result, err) => replies.push({ id, result, err }),
    WC_KIT: { getActiveSessions: () => ({ t: { namespaces: { eip155: { chains: ["eip155:56"], accounts: ["eip155:56:" + ADDR], methods: ["eth_accounts", "eth_requestAccounts", "eth_chainId", "wallet_switchEthereumChain", "eth_getBalance", "personal_sign", "eth_sendTransaction", "eth_signTypedData_v4"] } } } }) },
    wcTrace: () => {},
    wcAskSign: () => calls.push("sign"), wcAskTx: () => calls.push("tx"),
    wcAskTyped: () => calls.push("typed"), wcSwitchChain: () => calls.push("switch"),
    window: { tazveraProvider: { request: async () => { calls.push("provider"); return "0x1" } } },
    console
  });
  vm.runInContext(connect.slice(start, end), ctx);
  return { ctx, replies, calls };
}
const req = (method) => ({ topic: "t", id: 1, params: { chainId: "eip155:56", request: { method, params: [] } } });
const tick = () => new Promise((r) => setTimeout(r, 0));

test("locked: eth_accounts answers with an empty list, never the address", () => {
  const h = wcLoad(true);
  h.ctx.wcOnRequest(req("eth_accounts"));
  assert.strictEqual(JSON.stringify(h.replies), JSON.stringify([{ id: 1, result: [] }]));
});

test("locked: eth_chainId answers with the chain, and no address", () => {
  const h = wcLoad(true);
  h.ctx.wcOnRequest(req("eth_chainId"));
  assert.strictEqual(h.replies[0].result, "0x38");
  assert.ok(!JSON.stringify(h.replies).includes(ADDR), "no address in any answer");
});

test("locked: every other key-needing call is still refused, and none reaches the signing or send path", async () => {
  for (const m of ["personal_sign", "eth_sendTransaction", "eth_signTypedData_v4", "wallet_switchEthereumChain", "eth_requestAccounts", "eth_getBalance"]) {
    const h = wcLoad(true);
    h.ctx.wcOnRequest(req(m));
    await tick();
    assert.strictEqual(h.replies.length, 1, m + " must get one answer");
    assert.ok(h.replies[0].err, m + " must be refused while locked");
    assert.strictEqual(h.replies[0].err.code, 4100, m + " refused with 4100");
    assert.strictEqual(h.calls.length, 0, m + " must not reach any signing or send path");
  }
});

test("unlocked: eth_accounts still answers with the address", () => {
  const h = wcLoad(false);
  h.ctx.wcOnRequest(req("eth_accounts"));
  assert.strictEqual(JSON.stringify(h.replies[0].result), JSON.stringify([ADDR]));
});

test("an unknown session topic cannot read accounts or invoke wallet methods", () => {
  const h = wcLoad(false);
  const request = req("eth_accounts"); request.topic = "attacker-topic";
  h.ctx.wcOnRequest(request);
  assert.equal(h.replies[0].err.code, 4100);
  assert.equal(h.calls.length, 0);
});

test("a method not included in the approved namespace is refused", () => {
  const h = wcLoad(false);
  h.ctx.wcOnRequest(req("eth_sendRawTransaction"));
  assert.equal(h.replies[0].err.code, 4100);
  assert.equal(h.calls.length, 0);
});

test("a chain not included in the approved namespace is refused", () => {
  const h = wcLoad(false);
  const request = req("eth_accounts"); request.params.chainId = "eip155:1";
  h.ctx.wcOnRequest(request);
  assert.equal(h.replies[0].err.code, 4100);
});

test("an account not approved for the session cannot access the wallet", () => {
  const h = wcLoad(false);
  h.ctx.CPW.address = () => "0x3333333333333333333333333333333333333333";
  h.ctx.wcOnRequest(req("eth_accounts"));
  assert.equal(h.replies[0].err.code, 4100);
});

test("Android bridge, locked: eth_accounts is an empty list and eth_chainId is the chain, with no PIN asked", () => {
  const calls = { askPin: 0 };
  const store = new Map();
  store.set("tz_dapp_sites", JSON.stringify(["pancakeswap.finance"]));
  const out = [];
  const win = { tazWalletNative: { postMessage: (s) => out.push(JSON.parse(s)) }, NETS: {} };
  const ctx = vm.createContext({
    window: win, L: { en: {}, hi: {} }, t: (k) => k,
    sessionStorage: { getItem: (k) => (store.has(k) ? store.get(k) : null), setItem: (k, v) => store.set(k, String(v)) },
    CPW: { has: () => true, unlocked: () => false, address: () => ADDR, chainHex: () => "0x38" },
    askPin: () => { calls.askPin++ }, wcConfirmSheet: () => {}, wcAskSign: () => {}, wcAskTx: () => {}, wcAskTyped: () => {},
    console
  });
  vm.runInContext(bridge, ctx);
  win.tazBridgeFromNative("pancakeswap.finance", "a", JSON.stringify({ method: "eth_accounts", params: [] }));
  win.tazBridgeFromNative("pancakeswap.finance", "b", JSON.stringify({ method: "eth_chainId", params: [] }));
  assert.strictEqual(JSON.stringify(out[0]), JSON.stringify({ id: "a", out: { result: [] } }));
  assert.strictEqual(JSON.stringify(out[1]), JSON.stringify({ id: "b", out: { result: "0x38" } }));
  assert.strictEqual(calls.askPin, 0, "reading accounts and chain never asks for the PIN");
});

test("the WalletConnect lock refusal is still there for everything else", () => {
  assert.ok(connect.includes('if(typeof CPW === "undefined" || !CPW.unlocked()) return bad(4100, "Wallet is locked");'));
});
