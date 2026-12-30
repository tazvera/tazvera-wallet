/* Tazvera wallet · every keystore encrypt/decrypt goes through app/crypto/keystore.js (one place).
   The format does not change: it is the standard Ethereum keystore that ethers writes.
   Run: node --test test/keystore-module.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const MOD = "app/crypto/keystore.js";
const CALLERS = [
  "wallet.js",
  "app/js/13-lock-onboarding.js",
  "app/js/22-wallets-help-backup.js",
  "app/js/28-backup.js",
  "app/js/20-faucet-security.js",
  "app/js/features/pin-change-wallets.js",
];
const RAW = /\.encrypt\(|fromEncryptedJson\(|encryptKeystoreJson\(/;

test("the keystore module exists and exposes seal, sealKey and open", () => {
  const src = read(MOD);
  assert.match(src, /TzKeystore/);
  for (const name of ["seal", "sealKey", "open"]) assert.match(src, new RegExp("\\b" + name + "\\s*:"), name);
});

test("no call site calls ethers keystore functions directly any more", () => {
  for (const f of CALLERS) {
    const lines = read(f).split("\n").filter((l) => RAW.test(l));
    assert.equal(lines.length, 0, f + " still calls ethers keystore directly: " + (lines[0] || "").slice(0, 120));
  }
});

test("every caller goes through TzKeystore", () => {
  for (const f of CALLERS) assert.match(read(f), /TzKeystore\.(seal|sealKey|open|openStored)\(|dkSealAs\(/, f + " does not use TzKeystore");
});

test("index.html loads the module before wallet.js, and the service worker precaches it", () => {
  const html = read("index.html");
  const iMod = html.indexOf('src="app/crypto/keystore.js"');
  const iWal = html.indexOf('src="wallet.js"');
  assert.ok(iMod > 0, "module script tag present");
  assert.ok(iMod < iWal, "module loads before wallet.js");
  assert.match(read("sw.js"), /\/app\/crypto\/keystore\.js/);
});

test("the module round-trips with the standard keystore format and keeps the wrong-PIN refusal", async () => {
  const ctx = { console, crypto: require("node:crypto").webcrypto };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(read("ethers.min.js"), ctx);
  vm.runInContext(read(MOD), ctx);
  const K = ctx.TzKeystore;
  assert.ok(K, "TzKeystore defined");
  const w = ctx.ethers.Wallet.fromPhrase("test test test test test test test test test test test junk");
  const json = await K.seal(w, "123456");
  assert.equal(typeof json, "string");
  assert.equal(JSON.parse(json).version, 3, "standard keystore version 3");
  const back = await K.open(json, "123456");
  assert.equal(back.address, w.address);
  assert.equal(back.mnemonic.phrase, w.mnemonic.phrase, "mnemonic is kept, as before");
  await assert.rejects(K.open(json, "000000"));
  const plain = await K.sealKey(w.address, w.privateKey, "123456", { scrypt: { N: 16384 } });
  const again = await K.open(plain, "123456");
  assert.equal(again.address, w.address);
});
