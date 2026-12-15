/* Solana is the 17th-style network entry (kind "solana") and must never reach EVM-only code paths. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const NETS = vm.runInNewContext(read("app/browser/networks/networks.js") + ";NETS", { CG: {}, SHMLOGO: "", TAZVERA_SHARDEUM: undefined });

test("Solana is a real-money network with its own kind and no EVM fields", () => {
  const n = NETS.solana;
  assert.ok(n, "solana entry exists");
  assert.equal(n.kind, "solana");
  assert.equal(n.test, false);
  assert.equal(n.dec, undefined, "no EVM chain id number, so EVM matching never picks it");
  assert.equal(n.rpc, "", "no EVM RPC; balances come from /api/solana");
});

test("dApp chain filter is the same list as before, without Solana", () => {
  const src = read("app/browser/dapps/dapps.js");
  const m = /^function dappChainKeys\(\).*$/m.exec(src);
  assert.ok(m, "dappChainKeys found");
  const keys = vm.runInNewContext(m[0] + ";dappChainKeys()", { NetworkRegistry: { all: () => Object.keys(NETS).filter((k) => NETS[k].dec && NETS[k].rpc).map((k) => ({ key: k, test: !!NETS[k].test, beta: !!NETS[k].beta, kind: NETS[k].kind || "evm" })) } });
  assert.ok(!keys.includes("solana"));
  const before = Object.keys(NETS).filter((k) => !NETS[k].test && !NETS[k].beta && NETS[k].kind !== "solana" && NETS[k].kind !== "bitcoin" && NETS[k].kind !== "tron");
  assert.equal(JSON.stringify([...keys]), JSON.stringify(["all"].concat(before)));
});

test("WalletConnect chain list skips Solana", () => {
  const src = read("app/walletconnect/connect.js");
  assert.match(src, /n\.dec && n\.kind !== "solana"/);
  const m = /function wcChainMap\(\)\{[\s\S]*?\n\}/.exec(src);
  assert.ok(m, "wcChainMap found");
  const out = vm.runInNewContext(m[0] + ";wcChainMap()", { NETS, WC_CHAINS_FALLBACK: {} });
  assert.ok(!Object.values(out).includes("Solana"));
});

test("the old separate Solana picker row is gone; the entry comes from NETS", () => {
  assert.ok(!read("app/browser/networks/networks.js").includes('data-solpick'));
  assert.ok(!read("app/js/features/solana.js").includes('[data-solpick]'));
});

test("header, copy and share use the Solana address on Solana, never the 0x one", () => {
  const core = read("app/js/02-core.js"), rb = read("app/js/30-render-boot.js");
  assert.match(core, /function homeHTML\(\)\{var ca=solCurAddr\(\)/);
  assert.ok(!/avatarHTML\(S\.addr,/.test(core), "avatar not from S.addr");
  assert.ok(!/sh\(S\.addr\)/.test(core), "header address not from S.addr");
  assert.match(rb, /if\(d\.copy\)\{if\(solCurAddr\(\)\)copyText\(solCurAddr\(\)\);return\}/);
  assert.match(rb, /if\(d\.share\)\{var sa=solCurAddr\(\);if\(!sa\)return;/);
});

test("a Solana row without a logo shows no letter icon", () => {
  const core = read("app/js/02-core.js");
  assert.match(core, /\(k\.sol\|\|k\.noLetter\?'':'<b style="font-size:13px">'/);
});

test("the header picture is drawn for a Solana address, and the header shows no letter on Solana", () => {
  const src = read("app/js/03-identicon.js");
  const ctx = {};
  vm.runInNewContext(src + ";this.identicon=identicon;", ctx);
  const sol = ctx.identicon("HAgk14JpMQLgt6rVgv7cBQFJWFto5Dqxi472uT3DKpqk", "100%");
  assert.match(sol, /^<svg/);
  assert.notEqual(sol, ctx.identicon("HAgk14JpMQLgt6rVgv7cBQFJWFto5Dqxi472uT3DKpqk".toLowerCase(), "100%"), "case matters for Solana");
  assert.equal(ctx.identicon("not an address", "100%"), "");
  assert.match(read("app/js/02-core.js"), /n\.kind==="solana"\?\(identicon\(ca,"100%"\)\|\|""\)/);
});
