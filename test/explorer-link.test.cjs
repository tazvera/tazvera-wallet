"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const s=fs.readFileSync(path.join(__dirname,"..","app","js","22-wallets-help-backup.js"),"utf8");
test("the explorer link carries its URL and shows it as text",()=>{assert.ok(s.includes('data-exurl="\'+esc(NetworkRegistry.explorerOf(S.net)+\'/tx/\'+hash)+\'"'))});
test("a click opens the explorer URL itself",()=>{assert.ok(s.includes('closest("a[data-exurl]")'));assert.ok(s.includes('tzOpenExt(a.getAttribute("data-exurl"))'))});
test("the outside-link helper uses the Android bridge first, then window.open",()=>{const core=fs.readFileSync(path.join(__dirname,"..","app","js","02-core.js"),"utf8");const i=core.indexOf("function tzOpenExt(");assert.ok(i>=0,"helper exists");const body=core.slice(i,i+600);assert.ok(body.indexOf("tazWalletNative")>0&&body.indexOf("tazWalletNative")<body.indexOf("window.open"),"bridge is tried before window.open");assert.ok(!body.includes("location.href"),"never navigates the wallet page away")});
