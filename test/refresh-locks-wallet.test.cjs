/* Tazvera wallet · a page refresh locks the wallet and asks for the PIN again. The private key is never kept in
   sessionStorage (or anywhere else in browser storage). Run: node --test test/refresh-locks-wallet.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const wallet = read("wallet.js");
const sess = read("app/js/features/session-and-copy.js");

const PHRASE = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const PIN = "123456";

function storage(store) {
  return { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: (k) => { delete store[k] }, get length() { return Object.keys(store).length } };
}
// A "page load": fresh JavaScript memory, but localStorage and sessionStorage belong to the same tab and persist.
function load(ls, ss) {
  const ctx = vm.createContext({ console, localStorage: ls, sessionStorage: ss, setTimeout: () => 0, btoa, atob, Date, TextEncoder, TextDecoder, crypto: require("node:crypto").webcrypto });
  ctx.window = ctx;
  vm.runInContext(read("ethers.min.js"), ctx);
  vm.runInContext(read("app/crypto/keystore.js"), ctx);
  vm.runInContext(read("wallet.js"), ctx);
  return ctx;
}
function everyStoredValue(store) { return Object.values(store).join("\n") }

// ---- static checks ----

test("the private key is not written to sessionStorage", () => {
  assert.doesNotMatch(wallet, /sessionStorage\.setItem\(\s*"tz_sess"/);
  assert.doesNotMatch(wallet, /sessionStorage\.setItem\([^)]*privateKey/);
  assert.doesNotMatch(wallet, /localStorage\.setItem\([^)]*privateKey/);
});

test("restore() never brings the wallet back, so a refresh locks it", () => {
  assert.match(wallet, /restore:function\(\)\{clearS\(\);return false\}/);
});

test("restoreSession falls through to lock when restore() gives no wallet", () => {
  assert.match(sess, /if\(fresh&&CPW\.restore\(\)\)return true/);
  assert.match(sess, /try\{CPW\.lock\(\)\}catch\(e\)\{\}return false\}/);
});

// ---- runtime checks (real ethers.min.js, same storage as a browser tab) ----

test("after unlock, no browser storage holds the private key or the seed", async () => {
  const ls = {}, ss = {};
  const ctx = load(storage(ls), storage(ss));
  await ctx.CPW.imp(PHRASE, PIN);
  assert.equal(ctx.CPW.unlocked(), true);
  const everything = everyStoredValue(ls) + "\n" + everyStoredValue(ss);
  const pk = ctx.ethers.Wallet.fromPhrase(PHRASE).privateKey;
  assert.equal(ss.tz_sess, undefined, "no tz_sess key in sessionStorage");
  assert.ok(!everything.includes(pk.slice(2)), "no private key in browser storage");
  assert.ok(!everything.includes(PHRASE), "no phrase in browser storage");
});

test("a refresh after unlock leaves the wallet locked and PIN is required", async () => {
  const ls = {}, ss = {};
  const first = load(storage(ls), storage(ss));
  await first.CPW.imp(PHRASE, PIN);
  const addr = first.CPW.address();
  const second = load(storage(ls), storage(ss)); // the refreshed page
  assert.equal(second.CPW.unlocked(), false, "locked after refresh");
  assert.equal(second.CPW.restore(), false, "restore gives no wallet");
  assert.equal(second.CPW.unlocked(), false, "still locked after restore");
  assert.equal(second.CPW.has(), true, "the encrypted keystore is still there");
  assert.equal(second.CPW.address(), addr, "address still known from the keystore");
  await assert.rejects(() => second.CPW.unlock("000000"), "wrong PIN is refused");
  await second.CPW.unlock(PIN);
  assert.equal(second.CPW.unlocked(), true, "correct PIN opens the same wallet");
  assert.equal(second.CPW.address(), addr);
});

test("an old tz_sess key left by an earlier version is removed", () => {
  const ls = {}, ss = { tz_sess: "0x" + "11".repeat(32) };
  const ctx = load(storage(ls), storage(ss));
  assert.equal(ctx.CPW.restore(), false);
  assert.equal(ss.tz_sess, undefined);
});
