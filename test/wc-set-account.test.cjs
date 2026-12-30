#!/usr/bin/env node
"use strict";
/* Changing a connected site's account: updateSession first, then accountsChanged; only from wcSetAccount. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const src = fs.readFileSync("app/walletconnect/connect.js", "utf8");
const body = src.slice(src.indexOf("function wcSetAccount"), src.indexOf("/* The session we offer."));
const calls = [];
const A = "0x" + "11".repeat(20), B = "0x" + "22".repeat(20);
const ctx = {
  WC_KIT: {
    getActiveSessions: function(){ return { t1: { namespaces: { eip155: { chains: ["eip155:56", "eip155:1"], methods: ["eth_sendTransaction"], events: ["accountsChanged"], accounts: ["eip155:56:" + A, "eip155:1:" + A] } } } } },
    updateSession: function(x){ calls.push(["update", x]); return Promise.resolve() },
    emitSessionEvent: function(x){ calls.push(["emit", x]); return Promise.resolve() }
  }
};
vm.createContext(ctx);
vm.runInContext(body + "\n;this.wcSetAccount=wcSetAccount;", ctx);
(async () => {
  await ctx.wcSetAccount("t1", B);
  assert.equal(calls[0][0], "update", "updateSession first");
  assert.equal(calls[1][0], "emit", "accountsChanged second");
  const ns = calls[0][1].namespaces.eip155;
  assert.deepEqual(Array.from(ns.accounts), ["eip155:56:" + B, "eip155:56:" + A, "eip155:1:" + B, "eip155:1:" + A], "new account first on each chain");
  assert.equal(calls[1][1].event.name, "accountsChanged");
  assert.deepEqual(Array.from(calls[1][1].event.data), [B]);
  await assert.rejects(ctx.wcSetAccount("t1", "nope"), "bad address refused");
  await assert.rejects(ctx.wcSetAccount("missing", B), "no session refused");
  console.log("WalletConnect account change: updateSession, then accountsChanged");
})().catch((e) => { console.error(e); process.exit(1) });
