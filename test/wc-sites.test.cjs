#!/usr/bin/env node
"use strict";
/* Connected sites: rows from sessions, the wallet found by address, two confirmed actions, menu and approval wiring. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const src = fs.readFileSync("app/js/features/wc-sites.js", "utf8");
const i18n = fs.readFileSync("app/js/01-i18n.js", "utf8");
const menu = fs.readFileSync("app/js/features/top-menu.js", "utf8");
const conn = fs.readFileSync("app/walletconnect/connect.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
const sw = fs.readFileSync("sw.js", "utf8");

// pure row builder, run on its own
const pure = src.slice(src.indexOf("function wcSiteRows"), src.indexOf("function wcSessions"));
const ctx = {};
vm.createContext(ctx);
vm.runInContext(pure + "\n;this.wcSiteRows=wcSiteRows;", ctx);
const A = "0x" + "aa".repeat(20), B = "0x" + "bb".repeat(20);
const rows = ctx.wcSiteRows({
  t1: { peer: { metadata: { url: "https://pancakeswap.finance/swap" } }, namespaces: { eip155: { chains: ["eip155:56", "eip155:1"], accounts: ["eip155:56:" + A, "eip155:1:" + A] } } },
  t2: { peer: { metadata: { name: "Some dApp" } }, namespaces: { eip155: { chains: ["eip155:1"], accounts: ["eip155:1:" + B] } } },
}, [{ name: "Main", addr: A }]);
assert.equal(rows.length, 2);
assert.equal(rows[0].host, "pancakeswap.finance", "host from the site url");
assert.equal(rows[0].wallet, "Main", "wallet found by address");
assert.equal(rows[1].host, "Some dApp", "name when there is no url");
assert.equal(rows[1].wallet, "", "unknown wallet stays empty");

// actions: a change needs a second confirm, disconnect uses the standard reason, nothing is stored here
const change = src.slice(src.indexOf("function wcChangeSheet"), src.indexOf("/* Disconnect:"));
assert.match(change, /\$\("wcsYes"\)\.onclick[\s\S]*wcSetAccount\(topic, w\.addr\)/, "change calls wcSetAccount only in the confirm handler");
const dis = src.slice(src.indexOf("function wcDisconnectSheet"), src.indexOf("document.addEventListener"));
assert.match(dis, /disconnectSession\(\{ topic: topic, reason: \{ code: 6000/, "disconnect uses the standard reason");
assert.doesNotMatch(src, /localStorage|sessionStorage|fetch\(|XMLHttpRequest|lss\(|rawSet\(/, "nothing stored or sent here");

// wiring
assert.match(menu, /data-wcsites="1"/, "menu row");
assert.match(conn, /wcWalletLabel\(CPW\.address\(\)\)/, "approval sheet shows the wallet");
assert.ok(html.indexOf("features/wc-sites.js") > html.indexOf("apk-top-bar.js"), "script loaded after the menu code");
assert.match(html, /menu\/wc-sites\.css/, "stylesheet linked");
assert.match(sw, /\/app\/js\/features\/wc-sites\.js/, "precached");
for (const k of ["wcsT", "wcsNone", "wcsChange", "wcsDisc", "wcsConfirmT", "wcsGo", "wcsDiscGo", "wcsDone", "wcsFail"]) {
  assert.equal((i18n.match(new RegExp(k + ':"', "g")) || []).length, 2, k + " in en and hi");
}
console.log("connected sites: rows, wallet by address, confirmed actions, menu and approval wiring");
