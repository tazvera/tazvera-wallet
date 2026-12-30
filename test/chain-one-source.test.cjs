#!/usr/bin/env node
"use strict";
/* One source for the chain. The network the screen shows (S.net) is the only copy: the wallet signs on it,
   eth_chainId answers it, and a dApp switch changes it. When a dApp asks for a signature on another network,
   the user is asked once, the wallet switches, and the same request goes on. A refusal is only for unknown networks. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const ADDR = "0x2222222222222222222222222222222222222222";

function slice(src, name){
  const a = src.indexOf("function " + name + "(");
  assert.ok(a >= 0, name + " exists");
  const b = src.indexOf("\nfunction ", a + 10);
  return src.slice(a, b < 0 ? src.length : b);
}

function make(screenNet){
  const store = {};
  const ls = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: (k) => { delete store[k] } };
  const win = { ethers: { JsonRpcProvider: function(){}, Wallet: {}, getAddress: () => ADDR } };
  const ctx = vm.createContext({ console, localStorage: ls, setTimeout: () => 0, btoa, atob });
  ctx.window = ctx; Object.assign(ctx, win);
  vm.runInContext(read("app/browser/networks/networks.js"), ctx);
  ctx.S = { net: screenNet, addr: ADDR, lang: "en" };
  ctx.lss = (k, v) => ls.setItem("cp3_" + k, JSON.stringify(v));
  ctx.netReset = () => {};
  vm.runInContext(read("wallet.js"), ctx);
  const connect = read("app/walletconnect/connect.js");
  const sheets = [], signs = [], txs = [], replies = [];
  const real = ctx.CPW;
  ctx.CPW = { unlocked: () => true, address: () => ADDR, chainHex: () => real.chainHex() };
  ctx.L = { en: {}, hi: {} }; ctx.t = (k) => k;
  ctx.wcSiteOf = () => "site"; ctx.wcEmitChain = () => {};
  ctx.WC_KIT = { getActiveSessions: () => ({ topic123: { namespaces: { eip155: { chains: ["eip155:1", "eip155:56"], accounts: ["eip155:1:" + ADDR, "eip155:56:" + ADDR], methods: ["personal_sign", "eth_sendTransaction", "eth_signTypedData_v4", "eth_getBalance"] } } } }) };
  ctx.wcReply = (topic, id, result, err) => replies.push({ id, result, err });
  ctx.wcTrace = () => {};
  ctx.wcConfirmSheet = (title, site, rows, warn, onOk, onNo) => sheets.push({ onOk, onNo, rows });
  ctx.wcAskSign = (topic, args, addr, ok, bad) => signs.push({ args, ok, bad });
  ctx.wcAskTx = (topic, args, addr, ok, bad) => txs.push({ args, ok, bad });
  ctx.wcAskTyped = () => {};
  ctx.NETS = ctx.NETS;
  vm.runInContext(["wcSessionPermission", "wcChainFix", "wcOnRequest"].map((n) => slice(connect, n)).join("\n"), ctx);
  return { ctx, store, sheets, signs, txs, replies, real };
}
const req = (chainId, method) => ({ topic: "topic123", id: 7, params: { chainId, request: { method, params: [] } } });

test("the wallet signs on the network the screen shows (one source)", async () => {
  const h = make("ethereum");
  assert.equal(h.real.chainHex(), "0x1", "the wallet answers the screen's network, not a stored second copy");
  assert.equal(await h.ctx.tazveraProvider.request({ method: "eth_chainId" }), "0x1");
});

test("a dApp asks for another network: the user is asked, the wallet switches, then the same signature goes on", async () => {
  const h = make("ethereum");
  h.ctx.wcOnRequest(req("eip155:56", "personal_sign"));
  assert.equal(h.sheets.length, 1, "one question to the user, not a refusal");
  assert.equal(h.replies.length, 0, "nothing is refused before the answer");
  h.sheets[0].onOk();
  await Promise.resolve(); await Promise.resolve(); await Promise.resolve();
  assert.equal(h.real.chainHex(), "0x38", "the screen network changed to the one the dApp asked for");
  assert.equal(h.ctx.S.net, "bsc", "the screen shows the same network");
  assert.equal(JSON.parse(h.store["cp3_v2net"]), "bsc", "the choice is saved once, in the screen setting");
  assert.equal(h.signs.length, 1, "the signature request goes on to the PIN step");
  assert.equal(h.replies.length, 0, "no refusal was sent");
});

test("the user says no: the request is refused with 4001 and nothing is switched", async () => {
  const h = make("ethereum");
  h.ctx.wcOnRequest(req("eip155:56", "eth_sendTransaction"));
  h.sheets[0].onNo();
  assert.equal(h.replies.at(-1).err.code, 4001);
  assert.equal(h.real.chainHex(), "0x1");
  assert.equal(h.txs.length, 0);
});

test("an unknown network is still refused, without asking", () => {
  const h = make("ethereum");
  h.ctx.wcOnRequest(req("eip155:999999", "personal_sign"));
  assert.equal(h.sheets.length, 0);
  assert.equal(h.replies.at(-1).err.code, 4100, "a chain outside the approved session is refused before network switching");
});

test("Shardeum Mainnet cannot be switched to by a dApp before the one-time real-money check", async () => {
  const h = make("bsc");
  h.ctx.localStorage.setItem("cp3_mainnet_beta", "1"); // Mainnet is listed only when the beta is on (M14); this test is about the real-money check
  await assert.rejects(h.ctx.tazveraProvider.request({ method: "wallet_switchEthereumChain", params: [{ chainId: "0x1fb6" }] }), (e) => e.code === 4001);
  assert.equal(h.real.chainHex(), "0x38", "the network did not change");
});
