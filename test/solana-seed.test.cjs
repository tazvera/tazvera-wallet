// The Solana seed never leaves wallet.js. The page asks for the address and for signed transactions only.
// Proves: (1) the address is derived from PBKDF2 of the 12 words; (2) a tab holding another wallet gives no address;
// (3) after unlock the address is the stored words' address; (4) CPW has no solSeed; (5) signing needs an unlocked wallet.
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs"), vm = require("node:vm"), path = require("node:path"), crypto = require("node:crypto");
const ROOT = path.join(__dirname, "..");
const PHRASE = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
function store() { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k) }; }
function load() {
  const ctx = { console, setTimeout, crypto: require("node:crypto").webcrypto, TextEncoder, TextDecoder, Uint8Array, ArrayBuffer, btoa, atob, localStorage: store(), sessionStorage: store() };
  ctx.window = ctx; ctx.self = ctx; ctx.globalThis = ctx; ctx.window.crypto = ctx.crypto; vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "ethers.min.js"), "utf8"), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "app/solana/tazvera-solana.js"), "utf8"), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "app/crypto/keystore.js"), "utf8"), ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, "wallet.js"), "utf8"), ctx);
  return ctx;
}
const pbkdf2Seed = (phrase) => crypto.pbkdf2Sync(phrase.normalize("NFKD"), "mnemonic".normalize("NFKD"), 2048, 64, "sha512").toString("hex");

test("the address is the Solana address of the PBKDF2 seed of the 12 words", () => {
  const ctx = load();
  assert.equal(ctx.CPW.solAddress(), "", "locked: no address");
  return ctx.CPW.imp(PHRASE, "123456").then(() => {
    assert.equal(ctx.CPW.solAddress(), ctx.window.TAZVERA_SOL.solanaAddress(pbkdf2Seed(PHRASE)));
  });
});

test("a tab holding another wallet gives no address; after unlock the address is the stored words'", async () => {
  const ctx = load();
  await ctx.CPW.create("123456");
  const other = ctx.ethers.Wallet.createRandom();
  ctx.localStorage.setItem("cp3_inapp_keystore", await other.encrypt("123456"));
  assert.equal(ctx.CPW.solAddress(), "", "stale in-memory wallet must not yield an address");
  await ctx.CPW.unlock("123456");
  assert.equal(ctx.CPW.solAddress(), ctx.window.TAZVERA_SOL.solanaAddress(pbkdf2Seed(other.mnemonic.phrase)));
  assert.equal(ctx.CPW.address(), other.address);
});

test("CPW has no solSeed: the seed is not handed to the page", async () => {
  const ctx = load();
  await ctx.CPW.create("123456");
  assert.equal(ctx.CPW.solSeed, undefined);
});

test("signing needs an unlocked wallet and returns a signed transaction string", async () => {
  const ctx = load();
  await ctx.CPW.imp(PHRASE, "123456");
  const to = ctx.CPW.solAddress();
  const args = { toAddress: to, amountSol: 0.001, recentBlockhash: "11111111111111111111111111111111" };
  const signed = ctx.CPW.solSign("sol", args);
  assert.equal(typeof signed, "string");
  assert.ok(signed.length > 100, "a signed transaction");
  ctx.CPW.lock();
  assert.throws(() => ctx.CPW.solSign("sol", args), (e) => e && e.code === 4100);
  assert.equal(ctx.CPW.solAddress(), "");
});
