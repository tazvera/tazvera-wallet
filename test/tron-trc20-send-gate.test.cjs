/* Tron, TRC-20 send, wallet side: the approval gate in wallet.js (tronApprove / tronSign).
   Checks the rules by reading the source, like the Bitcoin gate test. Run: node --test test/tron-trc20-send-gate.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const wallet = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");
const approve = wallet.slice(wallet.indexOf("tronApprove:function"), wallet.indexOf("tronSign:async function"));
const sign = wallet.slice(wallet.indexOf("tronSign:async function"), wallet.indexOf("tronAddress:function"));

test("the Tron approval lives for 30 seconds and holds one transfer", () => {
  assert.match(approve, /TRON_PERMIT=\{key:tronKey\(d\),until:Date\.now\(\)\+30000\}/);
});

test("the approval key covers sender, recipient, contract, amount and transaction id", () => {
  const m = wallet.match(/function tronKey\(d\)\{return JSON\.stringify\(\[([^\]]+)\]\)\}/);
  assert.ok(m, "tronKey is defined at top level");
  for (const f of ["d.from", "d.to", "d.contract", "d.amount", "d.txid"]) assert.ok(m[1].includes(f), f);
});

test("approval refuses bad details and a locked wallet", () => {
  assert.match(approve, /if\(!W\)throw\{code:4100/);
  assert.match(approve, /\/\^\[0-9a-f\]\{64\}\$\/\.test\(String\(d\.txid\|\|""\)\)/);
  assert.match(approve, /\/\^\[0-9\]\+\$\/\.test\(String\(d\.amount\)\)/);
});

test("signing needs the exact approval, unexpired, and clears it before anything else (single use)", () => {
  assert.match(sign, /if\(!TRON_PERMIT\|\|TRON_PERMIT\.key!==tronKey\(d\)\|\|Date\.now\(\)>TRON_PERMIT\.until\)\{TRON_PERMIT=null;/);
  assert.ok(sign.indexOf("TRON_PERMIT=null;var b") !== -1, "approval is cleared before signing");
});

test("signing checks the sender is this wallet, then the transaction itself, before it signs", () => {
  const owner = sign.indexOf("b.tronAddress(s,0)!==d.from");
  const check = sign.indexOf("b.tronCheckTransfer(");
  const signIt = sign.indexOf("b.tronSignTxid(s,0,d.txid)");
  assert.ok(owner > 0 && check > owner, "owner check first");
  assert.ok(signIt > check, "signing only after the transfer check");
});

test("locking the wallet also drops a pending Tron approval", () => {
  assert.match(wallet, /function clearSendPermit\(\)\{SEND_PERMIT=null;TRON_PERMIT=null;MSG_PERMIT=null\}/);
});

test("the seed is read inside wallet.js and never returned by a Tron function", () => {
  const tronBlock = wallet.slice(wallet.indexOf("tronApprove:function"), wallet.indexOf("tronAddress:function") + 200);
  assert.doesNotMatch(tronBlock, /return\s+s\b|return\s+solSeedHex\(\)/);
});

test("a native TRX approval (empty contract) is checked by the native transfer check, not the token one", () => {
  assert.match(sign, /d\.contract===""\?b\.tronCheckNative\(/);
  assert.match(sign, /:b\.tronCheckTransfer\(/);
});
