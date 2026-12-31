/* Signed transactions are stored before they are sent, and checked again on unlock.
   The PIN and keystore code must not change in this PR. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const wallet = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");

test("every send path stores the signed transaction first (no untracked broadcast left)", () => {
  assert.match(wallet, /return await broadcastTracked\(raw\)/);
  assert.match(wallet, /return await broadcastTracked\(raw0\)/);
  // the only direct broadcastRaw calls are inside the tracker and the recovery
  const direct = wallet.match(/await broadcastRaw\(/g) || [];
  assert.equal(direct.length, 2, "broadcastRaw should be called only by broadcastTracked and pendRecover");
});

test("the stored record is written before the network call, and removed only on a final answer", () => {
  const body = wallet.slice(wallet.indexOf("async function broadcastTracked"), wallet.indexOf("async function pendRecover"));
  assert.ok(body.indexOf("pendSave(pendList().concat") < body.indexOf("var h=await broadcastRaw(raw)"));
  assert.match(body, /if\(!transportErr\(e\)\)pendDone\(rec\.hash\)/, "a network error keeps the record");
});

test("recovery checks the chain first and keeps records on transport errors", () => {
  const body = wallet.slice(wallet.indexOf("async function pendRecover"), wallet.indexOf("function gasPick"));
  assert.match(body, /eth_getTransactionByHash/);
  assert.match(body, /if\(got\)/);
  /* PR 576: a record is kept on every unclear answer (keep.push(rec)); a nonce that was used up is checked
     against the latest nonce count and only then marked replaced. */
  assert.match(body, /keep\.push\(rec\)/, "an unclear answer keeps the record");
  assert.match(body, /nonce too low|nonce has already been used/);
  assert.match(body, /tz-pending-replaced/);
  assert.match(body, /rec\.chain!==cur/, "only records of the current chain are sent");
});

test("unlock triggers recovery; the PIN and keystore calls are unchanged", () => {
  assert.match(wallet, /setTimeout\(function\(\)\{pendRecover\(\)/);
  assert.match(wallet, /W=await TzKeystore\.openStored\(ks\(\),pin\)/);
  assert.match(wallet, /keepS\(\)/);
  assert.match(wallet, /function ks\(\)\{return localStorage\.getItem\(KS\)\}/);
});

test("the stored list holds only the signed bytes and metadata, never a key or PIN", () => {
  const rec = wallet.slice(wallet.indexOf("async function broadcastTracked"), wallet.indexOf("async function pendRecover"));
  assert.doesNotMatch(rec, /seed|privateKey|pin|PIN/);
});
