#!/usr/bin/env node
"use strict";
/* Account changes replace old grants and emit accountsChanged for every approved chain. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const src = fs.readFileSync("app/walletconnect/connect.js", "utf8");
const body = src.slice(src.indexOf("function wcSetAccount"), src.indexOf("/* The session we offer."));
const calls = [];
const A = "0x" + "11".repeat(20), B = "0x" + "22".repeat(20);
const chains = ["eip155:56", "eip155:1"];
const ctx = {
  WC_KIT: {
    getActiveSessions: () => ({ t1: { namespaces: { eip155: {
      chains, methods: ["eth_sendTransaction"], events: ["accountsChanged"],
      accounts: chains.map((c) => c + ":" + A)
    } } } }),
    updateSession: (x) => { calls.push(["update", x]); return Promise.resolve(); },
    emitSessionEvent: (x) => { calls.push(["emit", x]); return Promise.resolve(); }
  }
};
vm.createContext(ctx);
vm.runInContext(body + "\n;this.wcSetAccount=wcSetAccount;", ctx);
(async () => {
  await ctx.wcSetAccount("t1", B);
  assert.equal(calls[0][0], "update", "updateSession first");
  const ns = calls[0][1].namespaces.eip155;
  assert.deepEqual(Array.from(ns.accounts), chains.map((c) => c + ":" + B), "old account grants removed");
  assert.equal(calls.length, 3, "one account event per approved chain");
  for (let i = 0; i < chains.length; i++) {
    assert.equal(calls[i + 1][0], "emit");
    assert.equal(calls[i + 1][1].chainId, chains[i]);
    assert.equal(calls[i + 1][1].event.name, "accountsChanged");
    assert.deepEqual(Array.from(calls[i + 1][1].event.data), [B]);
  }
  await assert.rejects(ctx.wcSetAccount("t1", "nope"), /invalid account update/);
  await assert.rejects(ctx.wcSetAccount("missing", B), /no session/);
  console.log("WalletConnect account change: old grants revoked; every chain notified");
})().catch((e) => { console.error(e); process.exit(1); });
