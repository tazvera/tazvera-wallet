"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const source = fs.readFileSync(path.join(__dirname, "..", "app", "walletconnect", "connect.js"), "utf8");
const ADDRESS = "0x1111111111111111111111111111111111111111";
const OTHER = "0x2222222222222222222222222222222222222222";
const CHAIN = "eip155:56";

function extract(name) {
  const start = source.indexOf("function " + name + "(");
  assert.ok(start >= 0, name + " exists");
  const end = source.indexOf("\nfunction ", start + 10);
  return source.slice(start, end < 0 ? source.length : end);
}
function harness() {
  const state = { account: ADDRESS, chain: "0x38", session: true, sheet: null, pin: null, approved: 0, signed: 0, result: null, errors: [] };
  const CPW = {
    unlocked: () => true, address: () => state.account, chainHex: () => state.chain,
    verifyPin: async () => true,
    approveMessage: async () => { state.approved++; },
    signMessage: async () => { state.signed++; return "0xpersonal"; },
    signTypedData: async () => { state.signed++; return "0xtyped"; }
  };
  const ctx = vm.createContext({
    CPW, BigInt, String, Array, Object, RegExp, Error, JSON,
    t: (x) => x, wcSessionPermission: () => state.session, wcSiteOf: () => "example.org",
    wcHexToText: (x) => x, wcConfirmSheet: (...a) => { state.sheet = a; },
    askPin: (_a, _b, cb) => { state.pin = cb; }, closeSheet: () => {},
    typedParse: (d) => d, typedRows: () => ({ rows: [], warn: [] }), typedClean: (t) => t
  });
  vm.runInContext(extract("wcSigningAuthorized"), ctx);
  vm.runInContext(extract("wcAskTyped"), ctx);
  vm.runInContext(extract("wcAskSign"), ctx);
  const bad = (code, message) => state.errors.push({ code, message });
  const ok = (value) => { state.result = value; };
  return {
    state,
    sign: (msg = "hello") => ctx.wcAskSign("topic", [msg, ADDRESS], ADDRESS, ok, bad, CHAIN),
    typed: (domain = { chainId: 56 }) => ctx.wcAskTyped("topic", [ADDRESS, { domain, types: {}, primaryType: "Mail", message: {} }], ADDRESS, ok, bad, CHAIN)
  };
}

test("personal_sign rejects malformed parameters and oversized messages", () => {
  const h = harness();
  const bad = (code, message) => h.state.errors.push({ code, message });
  const ctx = vm.createContext({ CPW: { unlocked: () => true, address: () => ADDRESS, chainHex: () => "0x38" }, BigInt, String, wcSessionPermission: () => true });
  vm.runInContext(extract("wcSigningAuthorized"), ctx);
  vm.runInContext(extract("wcAskSign"), ctx);
  ctx.wcAskSign("topic", [42, ADDRESS], ADDRESS, () => {}, bad, CHAIN);
  assert.equal(h.state.errors.at(-1).code, -32602);
  ctx.wcAskSign("topic", ["x".repeat(131073), ADDRESS], ADDRESS, () => {}, bad, CHAIN);
  assert.match(h.state.errors.at(-1).message, /too large/);
});
test("personal_sign aborts if account changes while confirmation is open", async () => {
  const h = harness(); h.sign(); h.state.sheet[4](); h.state.account = OTHER;
  await h.state.pin("1234", () => {});
  assert.equal(h.state.approved, 0); assert.equal(h.state.signed, 0);
  assert.equal(h.state.errors.at(-1).code, 4100);
});
test("personal_sign aborts if session permission changes during PIN verification", async () => {
  const h = harness(); h.sign(); h.state.sheet[4](); h.state.session = false;
  await h.state.pin("1234", () => {});
  assert.equal(h.state.approved, 0); assert.equal(h.state.signed, 0);
  assert.equal(h.state.errors.at(-1).code, 4100);
});
test("personal_sign signs only after approval and successful PIN", async () => {
  const h = harness(); h.sign(); h.state.sheet[4](); await h.state.pin("1234", () => {});
  assert.equal(h.state.approved, 1); assert.equal(h.state.signed, 1); assert.equal(h.state.result, "0xpersonal");
});
test("typed-data refuses a domain chain that differs from the request chain", () => {
  const h = harness(); h.typed({ chainId: 1 });
  assert.equal(h.state.sheet, null); assert.equal(h.state.errors.at(-1).code, 4100);
});
test("typed-data aborts if session permission changes during PIN verification", async () => {
  const h = harness(); h.typed(); h.state.sheet[4](); h.state.session = false;
  await h.state.pin("1234", () => {});
  assert.equal(h.state.approved, 0); assert.equal(h.state.signed, 0);
  assert.equal(h.state.errors.at(-1).code, 4100);
});
test("typed-data without a domain chain remains bound to the approved request chain", async () => {
  const h = harness(); h.typed({}); h.state.sheet[4](); await h.state.pin("1234", () => {});
  assert.equal(h.state.approved, 1); assert.equal(h.state.signed, 1); assert.equal(h.state.result, "0xtyped");
});
