"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "app", "walletconnect", "connect.js"), "utf8");
const ADDRESS = "0x1111111111111111111111111111111111111111";
const RECIPIENT = "0x2222222222222222222222222222222222222222";

function extract(name) {
  const start = source.indexOf("function " + name + "(");
  assert.ok(start >= 0, name + " exists");
  const end = source.indexOf("\nfunction ", start + 10);
  return source.slice(start, end < 0 ? source.length : end);
}

function harness() {
  const state = { account: ADDRESS, chain: "0x38", session: true, sheet: null, pin: null, approved: 0, sent: 0, errors: [] };
  const CPW = {
    unlocked: () => true,
    address: () => state.account,
    chainHex: () => state.chain,
    verifyPin: async () => true,
    quoteFee: async () => ({ gasPrice: "100", gasLimit: "25200" }),
    approveTransaction: () => { state.approved++; },
    sendApproved: async () => { state.sent++; return "0xhash"; }
  };
  const ctx = vm.createContext({
    CPW, ethers: { formatEther: (v) => String(v) }, N: () => ({ sym: "BNB", name: "BNB Chain" }),
    t: (x) => x, wcSiteOf: () => "example.org", wcSessionPermission: () => state.session,
    wcDecodeCall: () => ({ rows: [], warn: "" }), wcFeeRow: async () => ["Fee", "0.01 BNB"],
    wcConfirmSheet: (...args) => { state.sheet = args; },
    askPin: (_a, _b, cb) => { state.pin = cb; }, closeSheet: () => {},
    wcReply: () => {}, BigInt, String, Number, Object, Array, RegExp, Error, Promise
  });
  vm.runInContext(extract("wcAskTx"), ctx);
  const errors = [];
  const bad = (code, message) => errors.push({ code, message });
  const ok = (value) => state.result = value;
  const send = (tx = { from: ADDRESS, to: RECIPIENT, value: "0x01", data: "0x" }) =>
    ctx.wcAskTx("topic", [tx], ADDRESS, ok, bad, "eip155:56");
  return { state, errors, send, bad, ok };
}

test("transaction chainId must match the exact WalletConnect request chain", () => {
  const h = harness();
  h.send({ from: ADDRESS, to: RECIPIENT, value: "0x01", data: "0x", chainId: "0x1" });
  assert.equal(h.state.sheet, null);
  assert.equal(h.errors[0].code, 4100);
});

test("malformed nonce and transaction data are rejected before confirmation", () => {
  const h = harness();
  h.send({ from: ADDRESS, to: RECIPIENT, value: "0x01", data: "0x", nonce: "0xzz" });
  assert.equal(h.state.sheet, null);
  assert.equal(h.errors[0].code, -32602);
  const h2 = harness();
  h2.send({ from: ADDRESS, to: RECIPIENT, value: "0x01", data: "0x123" });
  assert.equal(h2.state.sheet, null);
  assert.equal(h2.errors[0].code, -32602);
});

test("unknown transaction fields are rejected instead of silently ignored", () => {
  const h = harness();
  h.send({ from: ADDRESS, to: RECIPIENT, value: "0x01", data: "0x", customPayload: "x" });
  assert.equal(h.state.sheet, null);
  assert.match(h.errors[0].message, /unsupported fields/);
});

test("account or session changes while confirmation is open prevent PIN and broadcast", async () => {
  const h = harness();
  h.send();
  await Promise.resolve();
  await Promise.resolve();
  assert.ok(h.state.sheet);
  h.state.account = "0x3333333333333333333333333333333333333333";
  h.state.sheet[4]();
  assert.equal(h.state.pin, null);
  assert.equal(h.state.sent, 0);
  assert.equal(h.errors.at(-1).code, 4100);
});

test("account or chain changes during PIN entry prevent approval and broadcast", async () => {
  const h = harness();
  h.send();
  await Promise.resolve();
  await Promise.resolve();
  assert.ok(h.state.sheet);
  h.state.sheet[4]();
  assert.equal(typeof h.state.pin, "function");
  h.state.chain = "0x1";
  await h.state.pin("1234", () => {});
  await Promise.resolve();
  assert.equal(h.state.approved, 0);
  assert.equal(h.state.sent, 0);
  assert.equal(h.errors.at(-1).code, 4100);
});

test("a valid transaction is approved once and then broadcast", async () => {
  const h = harness();
  h.send();
  await Promise.resolve();
  await Promise.resolve();
  assert.ok(h.state.sheet);
  h.state.sheet[4]();
  await h.state.pin("1234", () => {});
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(h.state.approved, 1);
  assert.equal(h.state.sent, 1);
  assert.equal(h.state.result, "0xhash");
});
