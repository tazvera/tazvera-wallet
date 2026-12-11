"use strict";
// Explorer history: the sender can come as a string or as {hash}. Our own sends must be "out".
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const path=require("node:path");
const src=fs.readFileSync(path.join(__dirname,"..","app","js","02-core.js"),"utf8");
const m=src.match(/var fr=String\(\(typeof x\.from==="string"\?x\.from:\(x\.from&&x\.from\.hash\)\)\|\|""\)\.toLowerCase\(\);/g)||[];
test("both explorer formats are read in the history parser",()=>{assert.equal(m.length,2)});
function fr(x){const f=new Function("x",m[0].replace("var fr=","return ").replace(/;$/,";"));return f(x)}
const me="0xECAc39709B5456B55d1416a4d2F36F387Dd3B360";
test("from as an object with hash",()=>{assert.equal(fr({from:{hash:me}}),me.toLowerCase())});
test("from as a plain string",()=>{assert.equal(fr({from:me}),me.toLowerCase())});
test("missing from gives empty string, not a crash",()=>{assert.equal(fr({}),"")});
test("speed-up keeps the network even when the pending entry has none",()=>{
  const s2=fs.readFileSync(path.join(__dirname,"..","app","js","22-wallets-help-backup.js"),"utf8");
  assert.ok(s2.includes('net:p.net||S.net,st:"pending"'));
});
