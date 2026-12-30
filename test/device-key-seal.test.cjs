// Step 6: a wallet saved after a PIN change or a backup restore keeps the device-key wrap
// when the user agreed for it. ethers is stubbed (it only checks the PIN). Run: node --test test/device-key-seal.test.cjs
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
const NEW_PIN = "5678";

function make({ agreed }) {
  const store = {};
  const ctx = { crypto: webcrypto, TextEncoder, TextDecoder, btoa, atob, Uint8Array, console, JSON, Promise, Error };
  ctx.window = ctx; ctx.L = { en: {}, hi: {} }; ctx.S = { lang: "en" };
  ctx.localStorage = { getItem: (k) => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v) }, removeItem: (k) => { delete store[k] } };
  ctx.document = { querySelector: () => null, createElement: () => ({ style: {} }), addEventListener() {} };
  ctx.sessionStorage = { getItem: () => null, setItem() {} };
  if (agreed) store["tz_dk_choice_0x" + ADDR] = "on";
  vm.createContext(ctx);
  vm.runInContext(read("app/js/features/device-key.js") + "\n" + read("app/crypto/keystore.js") + "\n" +
    "function raw(k,d){var v=localStorage.getItem(k);return v===null?d:v}\n" +
    read("app/js/features/device-key-consent.js").replace(/^\s*Object\.assign\(L\.(en|hi),\{[\s\S]*?\}\);/gm, "") + "\n" +
    "this.dkSealAs=dkSealAs;", ctx);
  let memKey = null;
  ctx.DeviceKey.load = async () => { if (!memKey) memKey = await webcrypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]); return memKey };
  ctx.DeviceKey.existing = async () => memKey;
  ctx.window.ethers = { Wallet: { fromEncryptedJson: async (json, secret) => {
    if (secret !== NEW_PIN) throw new Error("incorrect password");
    return { address: "0x" + JSON.parse(json).address };
  } } };
  // the wallet object dkSealAs receives: encrypt() returns the plain keystore JSON for the PIN
  const w = { address: "0x" + ADDR, encrypt: async (pin) => JSON.stringify({ address: ADDR, version: 3, pin: pin.length }) };
  return { ctx, w };
}

test("an agreed wallet is sealed as an envelope that opens with the new PIN to the same address", async () => {
  const { ctx, w } = make({ agreed: true });
  const stored = await ctx.dkSealAs(w, NEW_PIN);
  assert.equal(ctx.TzKeystore.isEnvelope(stored), true);
  const back = await ctx.TzKeystore.openStored(stored, NEW_PIN);
  assert.equal(back.address.replace(/^0x/, ""), ADDR);
});

test("a wallet the user did not agree for is sealed as plain keystore JSON, as before", async () => {
  const { ctx, w } = make({ agreed: false });
  const stored = await ctx.dkSealAs(w, NEW_PIN);
  assert.equal(ctx.TzKeystore.isEnvelope(stored), false);
  assert.equal(JSON.parse(stored).address, ADDR);
});

test("if the envelope does not verify, the plain keystore is saved instead (never lose the wallet)", async () => {
  const { ctx, w } = make({ agreed: true });
  ctx.window.ethers.Wallet.fromEncryptedJson = async () => ({ address: "0x" + "9".repeat(40) });
  const stored = await ctx.dkSealAs(w, NEW_PIN);
  assert.equal(ctx.TzKeystore.isEnvelope(stored), false);
});

test("pin change and backup restore use the new sealing helper", () => {
  assert.match(read("app/js/features/pin-change-wallets.js"), /var activeStored=await dkSealAs\(activeNext,newPin\);/);
  assert.match(read("app/js/features/pin-change-wallets.js"), /next\[i\]\.ks=await dkSealAs\(w,newPin\);/);
  assert.match(read("app/js/features/pin-change-wallets.js"), /rawSet\("cp3_inapp_keystore",activeStored\);/);
  assert.match(read("app/js/28-backup.js"), /ks:await dkSealAs\(ws\[i\]\.w,pin\),addr:a\}/);
});
