/* Tazvera wallet · WalletConnect: network switch, chain list, chainChanged.
   Run with: node --test test/wc-methods-events.test.cjs
   Runs the real functions from connect.js and networks.js with stubs. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const connect = read("app/walletconnect/connect.js");
const netsSrc = read("app/browser/networks/networks.js");

const start = connect.indexOf("/* ---- chain list:");
const end = connect.indexOf("var WC_EVENTS");
assert.ok(start > -1 && end > start, "chain block must exist in connect.js");
const chainBlock = connect.slice(start, end);

function make({ beta = false, provider = true } = {}){
  const calls = { sheet: [], provider: [], ok: [], bad: [], emit: [] };
  const win = { tazveraProvider: provider ? { request: async (a) => { calls.provider.push(a); return null } } : undefined };
  const ctx = vm.createContext({
    window: win, NETS: undefined, TAZVERA_SHARDEUM: undefined, CG: {}, SHMLOGO: "",
    t: (k) => k, beta: () => beta, wcSiteOf: () => "pancakeswap.finance",
    wcConfirmSheet: (title, site, rows, warn, onOk) => { calls.sheet.push(rows); onOk() },
    WC_KIT: { emitSessionEvent: (a) => calls.emit.push(a) },
    wcSessionPermission: () => true
  });
  vm.runInContext(netsSrc + ";this.NETS=NETS;", ctx);
  ctx.window.NETS = ctx.NETS;
  vm.runInContext(chainBlock, ctx);
  calls.ctx = ctx;
  return calls;
}
const tick = () => new Promise((r) => setTimeout(r, 0));

test("the chain list comes from networks.js: BNB and Ethereum are offered, an unknown id is not", () => {
  const c = make();
  assert.strictEqual(c.ctx.wcChainOk("eip155:56"), true);
  assert.strictEqual(c.ctx.wcChainOk("eip155:1"), true);
  assert.strictEqual(c.ctx.wcChainOk("eip155:999999"), false);
});

test("Shardeum Mainnet is offered with the beta switch off (no beta gate since #109)", () => {
  assert.strictEqual(make({ beta: false }).ctx.wcChainOk("eip155:8118"), true);
});

test("a chain added to networks.js shows up in WalletConnect with no other edit", () => {
  const c = make();
  c.ctx.NETS["new-chain"] = { name: "New Chain", chainId: "0x7b", dec: 123, sym: "NEW" };
  c.ctx.window.NETS = c.ctx.NETS;
  assert.strictEqual(c.ctx.wcChainOk("eip155:123"), true);
  assert.strictEqual(c.ctx.wcChainName("eip155:123"), "New Chain");
});

test("a switch to a known network is confirmed, then sent to the wallet, then chainChanged is emitted", async () => {
  const c = make();
  const done = [];
  c.ctx.wcSwitchChain("site:pancakeswap.finance", [{ chainId: "0x38" }], (r) => done.push(["ok", r]), (code, m) => done.push(["bad", code]));
  await tick();
  assert.strictEqual(c.sheet.length, 1, "the user must confirm");
  assert.strictEqual(JSON.stringify(c.provider), JSON.stringify([{ method: "wallet_switchEthereumChain", params: [{ chainId: "0x38" }] }]));
  assert.strictEqual(JSON.stringify(done), JSON.stringify([["ok", null]]));
  assert.strictEqual(c.emit.length, 1);
  assert.strictEqual(c.emit[0].event.name, "chainChanged");
  assert.strictEqual(c.emit[0].chainId, "eip155:56");
});

test("a switch to a network the wallet does not have is refused, with no sheet", () => {
  const c = make();
  const done = [];
  c.ctx.wcSwitchChain("site:x", [{ chainId: "0xdeadbeef" }], () => done.push("ok"), (code) => done.push(code));
  assert.strictEqual(c.sheet.length, 0);
  assert.strictEqual(JSON.stringify(done), JSON.stringify([4902]));
});

test("a rejected switch changes nothing and answers 4001", () => {
  const c = make();
  c.ctx.wcConfirmSheet = (title, site, rows, warn, onOk, onNo) => onNo();
  const done = [];
  c.ctx.wcSwitchChain("site:x", [{ chainId: "0x38" }], () => done.push("ok"), (code) => done.push(code));
  assert.strictEqual(JSON.stringify(done), JSON.stringify([4001]));
  assert.strictEqual(c.provider.length, 0);
});

test("static: the lock check and the chain check are unchanged and stay before signing", () => {
  const lock = 'if(typeof CPW === "undefined" || !CPW.unlocked()) return bad(4100, "Wallet is locked");';
  const chain = 'if(String(parseInt(CPW.chainHex(), 16)) !== chainNum) return wcChainFix(';
  assert.strictEqual(connect.split(lock).length, 2, "lock check must appear exactly once");
  assert.strictEqual(connect.split(chain).length, 2, "chain check must appear exactly once");
  assert.ok(connect.indexOf(lock) < connect.indexOf("wallet_switchEthereumChain\") return wcSwitchChain"), "switch is after the lock check");
  assert.match(connect, /var WC_METHODS = \[[^\]]*"wallet_switchEthereumChain"/);
});
