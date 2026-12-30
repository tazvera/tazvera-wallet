// Step 5: restoring a wrapped wallet with the 12 words when this phone's device key is gone.
// ethers is stubbed (phrase -> address). Run: node --test test/device-key-restore.test.cjs
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const ADDR = "1111222233334444555566667777888899990000";
const OTHER = "aaaabbbbccccddddeeeeffff0000111122223333";
const PHRASE_OK = "alpha beta gamma delta epsilon zeta eta theta iota kappa lambda mu";
const PHRASE_BAD = "other words here for another wallet";

function make({ active, keyPresent }) {
  const store = { cp3_inapp_keystore: active };
  const made = { button: null };
  const ctx = { crypto: webcrypto, TextEncoder, TextDecoder, btoa, atob, Uint8Array, console, JSON, Promise, Error };
  ctx.window = ctx; ctx.L = { en: {}, hi: {} }; ctx.S = { lang: "en" };
  ctx.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: (k) => { delete store[k] } };
  ctx.document = {
    querySelector: (sel) => (sel === ".pinw" ? { after: (b) => { made.button = b } } : null),
    createElement: () => ({ style: {}, set textContent(v) { this._t = v }, get textContent() { return this._t } }),
    addEventListener() {},
  };
  ctx.toast = (m) => { made.toast = m };
  ctx.t = (k) => (ctx.L.en[k] || k);
  ctx.importFlow = () => { made.imported = true };
  ctx.ethers = { Wallet: { fromPhrase: (p) => { if (p === PHRASE_OK) return { address: "0x" + ADDR }; if (p === PHRASE_BAD) return { address: "0x" + OTHER }; throw new Error("bad phrase") } } };
  vm.createContext(ctx);
  vm.runInContext(read("app/js/features/device-key.js") + "\n" + read("app/crypto/keystore.js") + "\n" +
    "function raw(k,d){var v=localStorage.getItem(k);return v===null?d:v}\n" +
    "function ls(k,d){return d}\n" +
    read("app/js/features/device-key-consent.js").replace(/^\s*Object\.assign\(L\.(en|hi),\{[\s\S]*?\}\);/gm, "") + "\n" +
    "this.dkPhraseMatches=dkPhraseMatches; this.dkRestoreHint=dkRestoreHint;", ctx);
  ctx.DeviceKey.existing = async () => (keyPresent ? {} : null);
  return { ctx, made };
}
const wrapped = (addr) => JSON.stringify({ v: 2, address: addr, dk: { v: 1, iv: "", ct: "" } });
const plain = (addr) => JSON.stringify({ address: addr, version: 3 });

test("a plain stored wallet accepts any phrase check (nothing to compare)", () => {
  const { ctx } = make({ active: plain(ADDR) });
  assert.equal(ctx.dkPhraseMatches(PHRASE_BAD), true);
});

test("the right 12 words for the wrapped wallet are accepted", () => {
  const { ctx } = make({ active: wrapped(ADDR) });
  assert.equal(ctx.dkPhraseMatches(PHRASE_OK), true);
});

test("other 12 words are refused, so the wallet is not replaced", () => {
  const { ctx } = make({ active: wrapped(ADDR) });
  assert.equal(ctx.dkPhraseMatches(PHRASE_BAD), false);
});

test("an invalid phrase is refused", () => {
  const { ctx } = make({ active: wrapped(ADDR) });
  assert.equal(ctx.dkPhraseMatches("not a phrase"), false);
});

test("the restore button shows when the wallet is wrapped and the device key is gone", async () => {
  const { ctx, made } = make({ active: wrapped(ADDR), keyPresent: false });
  await ctx.dkRestoreHint();
  assert.ok(made.button, "button is added after the PIN box");
  assert.equal(made.button.textContent, "dkRestore");
});

test("no restore button when the device key is still here", async () => {
  const { ctx, made } = make({ active: wrapped(ADDR), keyPresent: true });
  await ctx.dkRestoreHint();
  assert.equal(made.button, null);
});

test("no restore button for a plain wallet", async () => {
  const { ctx, made } = make({ active: plain(ADDR), keyPresent: false });
  await ctx.dkRestoreHint();
  assert.equal(made.button, null);
});

test("the lock screen offers the restore, and the import refuses a wrong phrase", () => {
  assert.match(read("app/js/13-lock-onboarding.js"), /if\(typeof dkRestoreHint==="function"\)dkRestoreHint\(\)/);
  assert.match(read("app/js/13-lock-onboarding.js"), /if\(!dkPhraseMatches\(ph\)\)\{toast\(t\("dkWrongPhrase"\)\);return\}/);
  assert.match(read("app/js/13-lock-onboarding.js"), /await CPW\.imp\(ph,pin\);window\.TZ_DK_MISSING=false;/);
});
