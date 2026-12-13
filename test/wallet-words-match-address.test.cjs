// The 12 words shown to the person must be the words of the wallet whose address is shown.
// Known vectors: the public BIP-39 test phrase (11 x "abandon" + "about").
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = path.join(__dirname, "..");
const PHRASE = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const EVM_WANT = "0x9858EfFD232B4033E47d90003D41EC34EcaEda94";
const SOL_WANT = "HAgk14JpMQLgt6rVgv7cBQFJWFto5Dqxi472uT3DKpqk";

function store() { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }
function load() {
  const ctx = { console, setTimeout, crypto: require("node:crypto").webcrypto, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer,
    localStorage: store(), sessionStorage: store() };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.window.crypto = ctx.crypto;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "ethers.min.js"), "utf8"), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "app/crypto/keystore.js"), "utf8"), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "wallet.js"), "utf8"), ctx);
  return ctx;
}

test("known EVM vector: the test phrase gives the standard address", () => {
  const ctx = load();
  assert.equal(ctx.ethers.Wallet.fromPhrase(PHRASE).address, EVM_WANT);
});

test("known Solana vector: the bundled derivation gives the Phantom address", () => {
  const ctx = { window: {}, console }; ctx.globalThis = ctx;
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "app/solana/tazvera-solana.js"), "utf8"), ctx);
  const seed = crypto.pbkdf2Sync(PHRASE, "mnemonic", 2048, 64, "sha512").toString("hex");
  assert.equal(ctx.window.TAZVERA_SOL.solanaAddress(seed), SOL_WANT);
});

test("create, then the words and the address come from the same wallet", async () => {
  const ctx = load();
  const phrase = await ctx.CPW.create("123456");
  const words = await ctx.CPW.phrase("123456");
  assert.equal(words, phrase);
  assert.equal(ctx.ethers.Wallet.fromPhrase(words).address, ctx.CPW.address());
});

test("another tab changes the stored keystore: this tab must not show the old address", async () => {
  const ctx = load();
  await ctx.CPW.create("123456");
  const other = ctx.ethers.Wallet.createRandom();
  ctx.localStorage.setItem("cp3_inapp_keystore", await other.encrypt("123456"));
  const shown = ctx.CPW.address();
  const words = await ctx.CPW.phrase("123456");
  assert.equal(ctx.ethers.Wallet.fromPhrase(words).address, shown);
  assert.equal(shown, other.address);
});
