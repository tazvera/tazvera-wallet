/* Message and typed-data signing needs a one-time approval (30 s), set after the PIN. Run: node --test test/sign-approval.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const src = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");
const ADDR = "0x" + "a".repeat(40);
const notApproved = (e) => /Not approved/.test(String(e && e.message));

function store() {
  const m = new Map();
  return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
}

function setup() {
  const signed = [];
  const fakeWallet = {
    address: ADDR,
    signMessage: async (b) => { signed.push(["personal", b]); return "0xsig-personal"; },
    signTypedData: async () => { signed.push(["typed"]); return "0xsig-typed"; },
  };
  const ethers = {
    TypedDataEncoder: { from: () => ({ primaryType: "Permit" }) },
    getBytes: (h) => h,
  };
  const sb = {
    localStorage: store(), sessionStorage: store(), console, Date, Number, Math, JSON, Object, Error, String, BigInt, Promise,
    S: { lang: "en", net: "shardeum" },
    now: 1_800_000_000_000,
    signed,
  };
  sb.Date = class extends Date { static now() { return sb.now; } };
  sb.window = sb;
  sb.ethers = ethers;
  sb.TzKeystore = { open: async () => fakeWallet, openStored: async () => fakeWallet, seal: async () => "{}" };
  sb.localStorage.setItem("cp3_inapp_keystore", JSON.stringify({ address: ADDR.slice(2) }));
  sb.setTimeout = () => 0;
  sb.localStorage.setItem("tz_mn_ok", "1");
  sb.dispatchEvent = () => {};
  sb.CustomEvent = function () {};
  vm.createContext(sb);
  vm.runInContext(src, sb);
  return sb;
}

const TYPES = { Permit: [{ name: "spender", type: "address" }] };
const DOMAIN = { name: "USDC", chainId: 0x1fb6 };
const VALUE = { spender: "0x" + "b".repeat(40), value: 10n };

test("personal sign without an approval is refused and nothing is signed", async () => {
  const sb = setup();
  await sb.CPW.unlock("pin");
  await assert.rejects(sb.CPW.signMessage("hello"), notApproved);
  assert.equal(sb.signed.length, 0);
});

test("personal sign works once after approval, and a second use is refused", async () => {
  const sb = setup();
  await sb.CPW.unlock("pin");
  await sb.CPW.approveMessage({ kind: "personal", msg: "hello" });
  assert.equal(await sb.CPW.signMessage("hello"), "0xsig-personal");
  await assert.rejects(sb.CPW.signMessage("hello"), notApproved);
});

test("an approval for one message does not sign another, and it is used up", async () => {
  const sb = setup();
  await sb.CPW.unlock("pin");
  await sb.CPW.approveMessage({ kind: "personal", msg: "hello" });
  await assert.rejects(sb.CPW.signMessage("pay me"), notApproved);
  await assert.rejects(sb.CPW.signMessage("hello"), notApproved, "the mismatch used up the approval");
  assert.equal(sb.signed.length, 0);
});

test("typed data needs its own approval; the exact same data signs once", async () => {
  const sb = setup();
  await sb.CPW.unlock("pin");
  await assert.rejects(sb.CPW.signTypedData(DOMAIN, TYPES, VALUE, "Permit"), notApproved);
  await sb.CPW.approveMessage({ kind: "typed", domain: DOMAIN, types: TYPES, value: VALUE, primaryType: "Permit" });
  assert.equal(await sb.CPW.signTypedData(DOMAIN, TYPES, VALUE, "Permit"), "0xsig-typed");
  await assert.rejects(sb.CPW.signTypedData(DOMAIN, TYPES, VALUE, "Permit"), notApproved);
});

test("typed data with a changed amount is refused", async () => {
  const sb = setup();
  await sb.CPW.unlock("pin");
  await sb.CPW.approveMessage({ kind: "typed", domain: DOMAIN, types: TYPES, value: VALUE, primaryType: "Permit" });
  const bigger = { spender: VALUE.spender, value: 10n ** 30n };
  await assert.rejects(sb.CPW.signTypedData(DOMAIN, TYPES, bigger, "Permit"), notApproved);
});

test("an approval expires after 30 seconds", async () => {
  const sb = setup();
  await sb.CPW.unlock("pin");
  await sb.CPW.approveMessage({ kind: "personal", msg: "hello" });
  sb.now += 30_001;
  await assert.rejects(sb.CPW.signMessage("hello"), notApproved);
  assert.equal(sb.signed.length, 0);
});
