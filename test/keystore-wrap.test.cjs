// Checks TzKeystore.wrapFor / unwrapFor: a keystore JSON sealed with the device key.
// Run: node --test test/keystore-wrap.test.cjs
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { webcrypto } = require("node:crypto");
const root = path.join(__dirname, "..");

function load() {
  const ctx = { crypto: webcrypto, TextEncoder, TextDecoder, btoa, atob, Uint8Array, console };
  ctx.window = ctx;
  vm.createContext(ctx);
  const dk = fs.readFileSync(path.join(root, "app/js/features/device-key.js"), "utf8");
  const ks = fs.readFileSync(path.join(root, "app/crypto/keystore.js"), "utf8");
  vm.runInContext(dk + "\n" + ks, ctx);
  return ctx;
}
const newKey = () => webcrypto.subtle.generateKey({ name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
const SAMPLE = '{"address":"0xabc","crypto":{"cipher":"aes-128-ctr"},"version":3}';

test("wrap then unwrap gives back the same keystore JSON", async () => {
  const ctx = load();
  const key = await newKey();
  const box = await ctx.TzKeystore.wrapFor(key, SAMPLE);
  assert.equal(await ctx.TzKeystore.unwrapFor(key, box), SAMPLE);
});

test("the wrapped box does not contain the keystore text", async () => {
  const ctx = load();
  const key = await newKey();
  const box = await ctx.TzKeystore.wrapFor(key, SAMPLE);
  assert.equal(JSON.stringify(box).includes("aes-128-ctr"), false);
  assert.equal(JSON.stringify(box).includes("0xabc"), false);
});

test("another device key cannot unwrap the box", async () => {
  const ctx = load();
  const mine = await newKey();
  const other = await newKey();
  const box = await ctx.TzKeystore.wrapFor(mine, SAMPLE);
  await assert.rejects(ctx.TzKeystore.unwrapFor(other, box));
});

test("wrapping fails clearly when the device-key module is missing", async () => {
  const ctx = load();
  ctx.DeviceKey = undefined;
  await assert.rejects(ctx.TzKeystore.wrapFor({}, SAMPLE), /device key is not loaded/);
});

// ---- read side: openStored opens a plain keystore or a wrapped envelope ----
// ethers is stubbed here: it only checks the PIN. The real crypto is ethers' own; this tests the plumbing.
function withFakeEthers(ctx) {
  ctx.window.ethers = { Wallet: { fromEncryptedJson: async (json, secret) => {
    if (secret !== "1234") throw new Error("incorrect password");
    return { address: JSON.parse(json).address };
  } } };
}

test("openStored opens a plain keystore with the PIN (today's wallets)", async () => {
  const ctx = load(); withFakeEthers(ctx);
  const w = await ctx.TzKeystore.openStored(SAMPLE, "1234");
  assert.equal(w.address, "0xabc");
});

test("openStored opens an envelope when this device has the key", async () => {
  const ctx = load(); withFakeEthers(ctx);
  const key = await newKey();
  const box = await ctx.TzKeystore.wrapFor(key, SAMPLE);
  const stored = ctx.TzKeystore.envelope("0xabc", box);
  ctx.DeviceKey.existing = async () => key;
  const w = await ctx.TzKeystore.openStored(stored, "1234");
  assert.equal(w.address, "0xabc");
});

test("openStored refuses an envelope when the device key is missing", async () => {
  const ctx = load(); withFakeEthers(ctx);
  const key = await newKey();
  const stored = ctx.TzKeystore.envelope("0xabc", await ctx.TzKeystore.wrapFor(key, SAMPLE));
  ctx.DeviceKey.existing = async () => null;
  await assert.rejects(ctx.TzKeystore.openStored(stored, "1234"), /device key missing/);
});

test("openStored still rejects a wrong PIN for an envelope", async () => {
  const ctx = load(); withFakeEthers(ctx);
  const key = await newKey();
  const stored = ctx.TzKeystore.envelope("0xabc", await ctx.TzKeystore.wrapFor(key, SAMPLE));
  ctx.DeviceKey.existing = async () => key;
  await assert.rejects(ctx.TzKeystore.openStored(stored, "0000"), /incorrect password/);
});

test("the envelope keeps the wallet address visible for the sync check", () => {
  const ctx = load();
  const env = ctx.TzKeystore.envelope("0xabc", { v: 1, iv: "", ct: "" });
  assert.equal(JSON.parse(env).address, "0xabc");
  assert.equal(ctx.TzKeystore.isEnvelope(env), true);
  assert.equal(ctx.TzKeystore.isEnvelope(SAMPLE), false);
});
