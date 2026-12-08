// The Solana address must come from the words on screen. Proves: (1) the seed the app passes is
// PBKDF2(mnemonic, "mnemonic", 2048, 64, sha512); (2) a tab that holds a different wallet gives no seed;
// (3) after unlock the seed is the stored words' seed.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = path.join(__dirname, "..");
const PHRASE = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
function store() { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }
function load() {
  const ctx = { console, setTimeout, crypto: require("node:crypto").webcrypto, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, localStorage: store(), sessionStorage: store() };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.window.crypto = ctx.crypto; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "ethers.min.js"), "utf8"), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "wallet.js"), "utf8"), ctx);
  return ctx;
}
const pbkdf2Seed = (phrase) => crypto.pbkdf2Sync(phrase.normalize("NFKD"), "mnemonic".normalize("NFKD"), 2048, 64, "sha512").toString("hex");

test("the seed the app uses is PBKDF2 of the 12 words", () => {
  const ctx = load();
  const w = ctx.ethers.Wallet.fromPhrase(PHRASE);
  assert.equal(w.mnemonic.computeSeed().replace(/^0x/, ""), pbkdf2Seed(PHRASE));
});

test("a tab holding another wallet gives no seed, and after unlock the seed is the stored words", async () => {
  const ctx = load();
  await ctx.CPW.create("123456");
  const other = ctx.ethers.Wallet.createRandom();
  ctx.localStorage.setItem("cp3_inapp_keystore", await other.encrypt("123456"));
  assert.equal(ctx.CPW.solSeed(), "", "stale in-memory wallet must not yield a seed");
  await ctx.CPW.unlock("123456");
  assert.equal(ctx.CPW.solSeed(), pbkdf2Seed(other.mnemonic.phrase));
  assert.equal(ctx.CPW.address(), other.address);
});
