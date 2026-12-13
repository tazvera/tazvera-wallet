"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const s=fs.readFileSync(path.join(__dirname,"..","app","js","22-wallets-help-backup.js"),"utf8");
test("the explorer link carries its URL and shows it as text",()=>{assert.ok(s.includes('data-exurl="\'+esc(NetworkRegistry.explorerOf(S.net)+\'/tx/\'+hash)+\'"'))});
test("a click opens the explorer URL itself",()=>{assert.ok(s.includes('closest("a[data-exurl]")'));assert.ok(s.includes('window.open(a.getAttribute("data-exurl"),"_blank","noopener")'))});
