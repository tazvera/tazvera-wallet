"use strict";
/* H42: removing a wallet also clears the biometric unlock when that wallet's key was the one bound to it,
   and removing the active wallet moves the active keystore to another wallet. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/22-wallets-help-backup.js"), "utf8");
const pick = name => { const i = src.indexOf("function " + name + "("); assert.ok(i >= 0, name); let d = 0, j = src.indexOf("{", i);
  for (let k = j; k < src.length; k++) { if (src[k] === "{") d++; else if (src[k] === "}") { d--; if (d === 0) return src.slice(i, k + 1) } } };

function setup(store) {
  const calls = { bioOff: 0, cpwRemove: 0, lock: 0 };
  const ctx = {
    raw: (k, d) => (k in store ? store[k] : d),
    rawSet: (k, v) => { if (v === null) delete store[k]; else store[k] = v },
    wList: () => JSON.parse(store.cp3_v2_wallets || "[]"),
    wSave: l => { store.cp3_v2_wallets = JSON.stringify(l) },
    BIO: { off: () => { calls.bioOff++ } },
    CPW: { remove: () => { calls.cpwRemove++ }, lock: () => { calls.lock++ }, address: () => "0xnew" },
    S: { addr: "" }, console,
  };
  vm.createContext(ctx);
  vm.runInContext(pick("ksAddr") + ";" + pick("wRemoveWallet") + ";this.wRemoveWallet=wRemoveWallet;", ctx);
  return { ctx, calls };
}
const ks = a => JSON.stringify({ address: a.replace("0x", ""), crypto: {} });

test("removing the active wallet whose key the biometric unlock uses clears it and moves to the other wallet", () => {
  const store = {
    cp3_v2_wallets: JSON.stringify([{ id: "a", ks: ks("0xA"), addr: "0xA" }, { id: "b", ks: ks("0xB"), addr: "0xB" }]),
    cp3_v2_active: "a", cp3_inapp_keystore: ks("0xA"), cp3_bio_ks: ks("0xA"),
  };
  const { ctx, calls } = setup(store);
  ctx.wRemoveWallet("a");
  assert.equal(calls.bioOff, 1, "biometric unlock cleared");
  assert.equal(store.cp3_v2_active, "b", "active moves to the other wallet");
  assert.equal(store.cp3_inapp_keystore, ks("0xB"), "active keystore is the other wallet's");
  assert.equal(JSON.parse(store.cp3_v2_wallets).length, 1);
});

test("removing a non-active wallet keeps the active keystore and the biometric unlock", () => {
  const store = {
    cp3_v2_wallets: JSON.stringify([{ id: "a", ks: ks("0xA"), addr: "0xA" }, { id: "b", ks: ks("0xB"), addr: "0xB" }]),
    cp3_v2_active: "a", cp3_inapp_keystore: ks("0xA"), cp3_bio_ks: ks("0xA"),
  };
  const { ctx, calls } = setup(store);
  ctx.wRemoveWallet("b");
  assert.equal(calls.bioOff, 0);
  assert.equal(store.cp3_v2_active, "a");
  assert.equal(store.cp3_inapp_keystore, ks("0xA"));
});

test("removing the last wallet removes the keystore and the biometric unlock", () => {
  const store = {
    cp3_v2_wallets: JSON.stringify([{ id: "a", ks: ks("0xA"), addr: "0xA" }]),
    cp3_v2_active: "a", cp3_inapp_keystore: ks("0xA"), cp3_bio_ks: ks("0xA"),
  };
  const { ctx, calls } = setup(store);
  ctx.wRemoveWallet("a");
  assert.equal(calls.cpwRemove, 1);
  assert.equal(calls.bioOff, 1);
  assert.equal(store.cp3_v2_active, undefined);
});
