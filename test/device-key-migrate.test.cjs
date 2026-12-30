// Step 3b: dkMigrate wraps stored wallets only for addresses the user agreed for, and writes
// only after the new envelope opens with the same PIN to the same address.
// ethers is stubbed (it only checks the PIN); the crypto is WebCrypto via the real device-key module.
// Run: node --test test/device-key-migrate.test.cjs
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");

const ADDR = "1111222233334444555566667777888899990000"; // stored without 0x, as inSync expects
const OTHER = "aaaabbbbccccddddeeeeffff0000111122223333";
const PIN = "1234";
const plain = (a) => JSON.stringify({ address: a, crypto: { cipher: "aes-128-ctr" }, version: 3 });

function make({ agreed = [], active, list = null, ethersAddr = null }) {
  const store = {};
  const ctx = { crypto: webcrypto, TextEncoder, TextDecoder, btoa, atob, Uint8Array, console, JSON, Promise, Error, Date, Math };
  ctx.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: (k) => { delete store[k] } };
  ctx.window = ctx; ctx.S = { addr: "0x" + ADDR, lang: "en" }; ctx.L = { en: {}, hi: {} };
  ctx.document = { getElementById: () => null, querySelectorAll: () => [], addEventListener() {}, body: null };
  ctx.sessionStorage = { getItem: () => null, setItem() {} };
  ctx.setTimeout = () => 0;
  store.cp3_inapp_keystore = active;
  if (list) store.cp3_v2_wallets = JSON.stringify(list);
  for (const a of agreed) store["tz_dk_choice_0x" + a] = "on";
  vm.createContext(ctx);
  // device-key.js + keystore.js + the consent file (only its definitions run at load)
  vm.runInContext(read("app/js/features/device-key.js") + "\n" + read("app/crypto/keystore.js") + "\n" +
    "function raw(k,d){var v=localStorage.getItem(k);return v===null?d:v}\n" +
    "function rawSet(k,v){if(v===null)localStorage.removeItem(k);else localStorage.setItem(k,v)}\n" +
    "function ls(k,d){try{var v=localStorage.getItem('cp3_'+k);return v===null?d:JSON.parse(v)}catch(e){return d}}\n" +
    "function lss(k,v){localStorage.setItem('cp3_'+k,JSON.stringify(v))}\n" +
    read("app/js/features/device-key-consent.js").replace(/^\s*Object\.assign\(L\.(en|hi),\{[\s\S]*?\}\);/gm, "") + "\n" +
    "this.dkMigrate=dkMigrate; this.dkWrapOne=dkWrapOne;", ctx);
  // this device's key kept in memory (IndexedDB does not exist in Node). Same contract: non-extractable, created once.
  let memKey = null;
  ctx.DeviceKey.load = async () => { if (!memKey) memKey = await webcrypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); return memKey };
  ctx.DeviceKey.existing = async () => memKey;
  // ethers stub: the PIN check. Returns the address the stored JSON says, unless told otherwise.
  ctx.window.ethers = { Wallet: { fromEncryptedJson: async (json, secret) => {
    if (secret !== PIN) throw new Error("incorrect password");
    const j = JSON.parse(json);
    return { address: ethersAddr || ("0x" + j.address) };
  } } };
  return { ctx, store };
}
const envOf = (s) => JSON.parse(s);

test("an agreed wallet is wrapped, and the envelope opens with the same PIN", async () => {
  const { ctx, store } = make({ agreed: [ADDR], active: plain(ADDR) });
  await ctx.dkMigrate(PIN);
  assert.equal(ctx.TzKeystore.isEnvelope(store.cp3_inapp_keystore), true);
  const w = await ctx.TzKeystore.openStored(store.cp3_inapp_keystore, PIN);
  assert.equal(w.address.replace(/^0x/, ""), ADDR);
  assert.equal(store.cp3_inapp_keystore.includes("aes-128-ctr"), false, "no plain keystore text left");
});

test("a wallet the user did not agree for is not touched", async () => {
  const { ctx, store } = make({ agreed: [], active: plain(ADDR) });
  await ctx.dkMigrate(PIN);
  assert.equal(store.cp3_inapp_keystore, plain(ADDR));
});

test("nothing is written when the new envelope does not open to the same address", async () => {
  const { ctx, store } = make({ agreed: [ADDR], active: plain(ADDR), ethersAddr: "0x" + OTHER });
  await ctx.dkMigrate(PIN);
  assert.equal(store.cp3_inapp_keystore, plain(ADDR));
});

test("an already wrapped wallet is left alone", async () => {
  const { ctx, store } = make({ agreed: [ADDR], active: plain(ADDR) });
  await ctx.dkMigrate(PIN);
  const once = store.cp3_inapp_keystore;
  await ctx.dkMigrate(PIN);
  assert.equal(store.cp3_inapp_keystore, once);
});

test("the list entries are wrapped for agreed wallets only", async () => {
  const list = [{ id: "a", ks: plain(ADDR) }, { id: "b", ks: plain(OTHER) }];
  const { ctx, store } = make({ agreed: [ADDR], active: plain(ADDR), list });
  await ctx.dkMigrate(PIN);
  const out = JSON.parse(store.cp3_v2_wallets);
  assert.equal(ctx.TzKeystore.isEnvelope(out[0].ks), true);
  assert.equal(out[1].ks, plain(OTHER));
});

test("no device key is created when nobody agreed", async () => {
  const { ctx, store } = make({ agreed: [], active: plain(ADDR) });
  let loaded = false;
  ctx.DeviceKey.load = async () => { loaded = true; return null };
  await ctx.dkMigrate(PIN);
  assert.equal(loaded, false);
});

test("the consent helper for an address without 0x matches the stored key", () => {
  const { ctx } = make({ agreed: [ADDR], active: plain(ADDR) });
  assert.equal(ctx.dkAddr0x(ADDR), "0x" + ADDR);
});

test("a missing device key shows its own message, not 'wrong PIN', and the wrong-PIN count ignores it", () => {
  const w = read("wallet.js");
  assert.match(w, /window\.TZ_DK_MISSING=\/device key missing\/\.test/);
  const pw = read("app/js/features/pin-wait.js");
  assert.match(pw, /if\(!w&&window\.TZ_DK_MISSING\)return L\.en\.dkMissing/);
  // a missing key is not a wrong PIN, so it must not feed the lockout
  assert.match(pw, /function isWrongPin\(e\)\{var m=String\(\(e&&e\.message\)\|\|""\);return \/incorrect password\|invalid password\|wrong pin\/i\.test\(m\)\}/);
});
