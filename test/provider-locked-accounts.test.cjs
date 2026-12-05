/* EIP-1193 for a locked wallet: eth_accounts answers [] (never an error); eth_requestAccounts refuses (4100). */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

function locked() {
  const store = {};
  const ls = { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: k => { delete store[k] } };
  const ctx = vm.createContext({ console, localStorage: ls, sessionStorage: ls, setTimeout: () => 0, btoa, atob, Date });
  ctx.window = ctx;
  ctx.ethers = { JsonRpcProvider: function () {}, Wallet: {}, getAddress: () => "0x0" };
  vm.runInContext(read("app/browser/networks/networks.js"), ctx);
  ctx.S = { net: "fantom", addr: "0x0", lang: "en" };
  ctx.lss = () => {}; ctx.netReset = () => {};
  vm.runInContext(read("wallet.js"), ctx);
  return ctx;
}

test("eth_accounts on a locked wallet resolves to an empty list", async () => {
  const ctx = locked();
  const r = await ctx.tazveraProvider.request({ method: "eth_accounts", params: [] });
  assert.equal(Array.isArray(r) && r.length === 0, true, "expected an empty list");
});

test("eth_requestAccounts on a locked wallet is refused with 4100", async () => {
  const ctx = locked();
  await assert.rejects(ctx.tazveraProvider.request({ method: "eth_requestAccounts", params: [] }), e => e && e.code === 4100);
});
