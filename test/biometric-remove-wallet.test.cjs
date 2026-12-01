"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const src=fs.readFileSync("app/js/22-wallets-help-backup.js","utf8");

test("removing a wallet turns biometric off when the bio key belongs to it", ()=>{
  const m=/function doRm\(\)\{[\s\S]*?\n\s*\}/.exec(src)||/function doRm\(\)\{[^\n]*\}/.exec(src);
  assert.ok(m, "doRm found");
  assert.match(m[0], /ksAddr\(raw\("cp3_bio_ks",""\)\)===ksAddr\(cur\.ks\)\)BIO\.off\(\)/);
});

test("ksAddr normalises the keystore address", ()=>{
  const fn=/function ksAddr\(js\)\{[^\n]*\}/.exec(src)[0];
  const ksAddr=new Function(fn+";return ksAddr;")();
  assert.equal(ksAddr(JSON.stringify({address:"0xABCdef"})), "abcdef");
  assert.equal(ksAddr(JSON.stringify({address:"abcdef"})), "abcdef");
  assert.equal(ksAddr("not json"), "");
});
