"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const src=fs.readFileSync("app/js/22-wallets-help-backup.js","utf8");

test("removing a wallet turns biometric off when the bio key belongs to it", ()=>{
  /* the rule now lives in wRemoveWallet, which both remove buttons use */
  const m=/function wRemoveWallet\(id\)\{[\s\S]*?(?=\nfunction wAdd\()/.exec(src);
  assert.ok(m, "wRemoveWallet found");
  assert.match(m[0], /ksAddr\(raw\("cp3_bio_ks",""\)\)===ksAddr\(gone\.ks\)/);
  assert.match(m[0], /if\(bioIsThis\)BIO\.off\(\)/);
  const d=/function doRm\(\)\{[^\n]*\}/.exec(src);
  assert.ok(d && /wRemoveWallet\(cur\.id\)/.test(d[0]), "doRm uses wRemoveWallet");
});

test("ksAddr normalises the keystore address", ()=>{
  const fn=/function ksAddr\(js\)\{[^\n]*\}/.exec(src)[0];
  const ksAddr=new Function(fn+";return ksAddr;")();
  assert.equal(ksAddr(JSON.stringify({address:"0xABCdef"})), "abcdef");
  assert.equal(ksAddr(JSON.stringify({address:"abcdef"})), "abcdef");
  assert.equal(ksAddr("not json"), "");
});
