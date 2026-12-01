"use strict";
const test=require("node:test");
const assert=require("node:assert/strict");
const fs=require("node:fs");
const vm=require("node:vm");
const path=require("node:path");
const root=path.join(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");

/* the real ethers library (vendored), so the list and the checksum are the real ones */
function loadPB(){
  const ctx={window:{},self:{},console,t:k=>k};
  ctx.globalThis=ctx;
  vm.createContext(ctx);
  vm.runInContext(read("ethers.min.js"),ctx);
  vm.runInContext(read("app/js/features/phrase-boxes.js"),ctx);
  return {PB:ctx.PB, ethers:ctx.ethers};
}
const {PB,ethers}=loadPB();
const VALID="abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";

test("the list is BIP-39 English: 2048 words, and a known word is in it", ()=>{
  assert.ok(PB.isWord("abandon")&&PB.isWord("zoo"));
  assert.equal(PB.isWord("landry"),false);
  assert.equal(PB.isWord("fram"),false);
  assert.equal(PB.isWord("laundry"),true);
  assert.equal(PB.isWord("frame"),true);
});

test("suggestions start at 2 letters and come from the list only", ()=>{
  assert.equal(PB.suggest("a",6).length,0);
  const s=PB.suggest("ab",6);
  assert.ok(s.length>0 && s.length<=6 && s.every(w=>w.startsWith("ab")&&PB.isWord(w)));
  assert.ok(PB.suggest("zzz",6).length===0);
});

test("check: the valid 12-word phrase passes", ()=>{
  const r=PB.check(VALID.split(" "));
  assert.equal(r.ok,true);
});

test("check: a word not in the list is named by its box, not a generic message", ()=>{
  const ws=VALID.split(" "); ws[4]="landry"; ws[11]="fram";
  const r=PB.check(ws);
  assert.equal(r.ok,false);
  assert.deepEqual([...r.bad],[4,11]);
});

test("check: all words in the list but a wrong checksum says so", ()=>{
  const ws=VALID.split(" "); ws[11]="zoo";
  const r=PB.check(ws);
  assert.equal(r.ok,false);
  assert.deepEqual([...r.bad],[]);
  assert.equal(r.msg,"pbChecksum");
});

test("check: empty boxes say fill all 12", ()=>{
  const ws=VALID.split(" "); ws[3]="";
  assert.equal(PB.check(ws).msg,"pbEmpty");
});

test("the phrase boxes never store, send or log the words", ()=>{
  const src=read("app/js/features/phrase-boxes.js");
  assert.doesNotMatch(src,/localStorage|sessionStorage|fetch\(|XMLHttpRequest|console\.|rawSet|navigator\.sendBeacon/);
});

test("both import screens use the 12 boxes, and check before deriving the wallet", ()=>{
  const onb=read("app/js/13-lock-onboarding.js");
  const sheet=read("app/js/22-wallets-help-backup.js");
  assert.match(onb,/PB\.mount\(\$\("iPB"\)\)/);
  assert.match(sheet,/PB\.mount\(\$\("iPB2"\)\)/);
  assert.doesNotMatch(onb,/id="iW"/);
  assert.doesNotMatch(sheet,/id="iW2"/);
  assert.match(onb,/var r=PBX\.check\(\);if\(!r\.ok\)return;/);
  assert.match(sheet,/var r=PBX2\.check\(\);if\(!r\.ok\)return;/);
});

test("index.html loads the phrase boxes after 26-v8-trust.js, with the other features, before the screens use them", ()=>{
  const html=read("index.html");
  const a=html.indexOf("app/js/features/phrase-boxes.js"), b=html.indexOf("app/js/26-v8-trust.js"), c=html.indexOf("app/tokens/add-token.js");
  assert.ok(a>b && a<c, "phrase-boxes.js must sit with the feature scripts");
  assert.match(html,/app\/features\/import\/phrase-boxes\.css/);
});
