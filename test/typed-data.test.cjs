/* Tazvera wallet · EIP-712 typed data (eth_signTypedData_v4).
   Run with: node --test test/typed-data.test.cjs
   Runs the real typed.js; signs with the bundled ethers and checks the signature with ethers.verifyTypedData. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const typedSrc = read("app/walletconnect/typed.js");
const walletSrc = read("wallet.js");
const connectSrc = read("app/walletconnect/connect.js");
const E = require(path.join(ROOT, "ethers.min.js")).ethers || require(path.join(ROOT, "ethers.min.js"));

function load(){
  const ctx = vm.createContext({ L: { en: {}, hi: {} }, t: (k) => k, BigInt, JSON, console });
  vm.runInContext(typedSrc, ctx);
  return ctx;
}
const MAX = "115792089237316195423570985008687907853269984665640564039457584007913129639935";
const permit = (value, chainId = 56) => ({
  types: {
    EIP712Domain: [{ name: "name", type: "string" }, { name: "version", type: "string" }, { name: "chainId", type: "uint256" }, { name: "verifyingContract", type: "address" }],
    Permit: [{ name: "owner", type: "address" }, { name: "spender", type: "address" }, { name: "value", type: "uint256" }, { name: "nonce", type: "uint256" }, { name: "deadline", type: "uint256" }]
  },
  primaryType: "Permit",
  domain: { name: "Token", version: "1", chainId, verifyingContract: "0x3333333333333333333333333333333333333333" },
  message: { owner: "0x2222222222222222222222222222222222222222", spender: "0x1111111111111111111111111111111111111111", value, nonce: 0, deadline: 1900000000 }
});

test("a Permit shows the spender and the amount on their own rows, with no warnings", () => {
  const c = load();
  const r = c.typedRows(c.typedParse(permit("5000000000000000000")));
  assert.strictEqual(r.rows[0][0], "tdSpender");
  assert.strictEqual(r.rows[0][1], "0x1111111111111111111111111111111111111111");
  assert.strictEqual(r.rows[1][0], "tdAmount");
  assert.strictEqual(r.rows[1][1], "5000000000000000000");
  assert.strictEqual(JSON.stringify(r.warn), "[]");
});

test("an unlimited Permit is warned about", () => {
  const c = load();
  const r = c.typedRows(c.typedParse(permit(MAX)));
  assert.ok(r.warn.indexOf("tdUnlimited") >= 0);
});

test("a request without a chain id gets a warning", () => {
  const c = load();
  const d = permit("1");
  delete d.domain.chainId;
  assert.ok(c.typedRows(c.typedParse(d)).warn.indexOf("tdNoChain") >= 0);
});

test("an unknown field type is still shown, with a warning", () => {
  const c = load();
  const d = permit("1");
  d.types.Permit.push({ name: "extra", type: "weirdtype" });
  d.message.extra = "secret-looking";
  const r = c.typedRows(c.typedParse(d));
  assert.ok(r.warn.indexOf("tdUnknownType") >= 0);
  assert.ok(r.rows.some((row) => row[0].indexOf("extra") >= 0 && row[1] === "secret-looking"), "the field is shown, not hidden");
});

test("an unknown primary type is warned about", () => {
  const c = load();
  const d = permit("1");
  d.primaryType = "Nope";
  assert.ok(c.typedRows(c.typedParse(d)).warn.indexOf("tdUnknownPrimary") >= 0);
});

test("the signing types drop EIP712Domain", () => {
  const c = load();
  const cleaned = c.typedClean(permit("1").types);
  assert.ok(!("EIP712Domain" in cleaned));
  assert.ok("Permit" in cleaned);
});

test("a signature made with the cleaned types verifies to the signer's address", async () => {
  const c = load();
  const d = permit("1000");
  const cleaned = c.typedClean(d.types);
  assert.strictEqual(E.TypedDataEncoder.from(cleaned).primaryType, "Permit");
  const w = E.Wallet.createRandom();
  const sig = await w.signTypedData(d.domain, cleaned, d.message);
  assert.strictEqual(E.verifyTypedData(d.domain, cleaned, d.message, sig), w.address);
});

test("static: wallet signTypedData keeps the lock and mainnet guards and the primary-type check", () => {
  const i = walletSrc.indexOf("signTypedData:async function(");
  const body = walletSrc.slice(i, walletSrc.indexOf("signMessage:async function(", i));
  assert.match(body, /if\(!W\)throw\{code:4100/);
  assert.match(body, /if\(mnGate\(\)\)throw/);
  assert.match(body, /enc\.primaryType!==primaryType/);
});

test("static: the sheet shows, then the PIN is asked, then the signature is made", () => {
  const i = connectSrc.indexOf("function wcAskTyped(");
  const body = connectSrc.slice(i, connectSrc.indexOf("function wcAskSign(", i));
  const sheet = body.indexOf("wcConfirmSheet(");
  const pin = body.indexOf("askPin(");
  const verify = body.indexOf("CPW.verifyPin(pin)");
  const sign = body.indexOf("CPW.signTypedData(");
  assert.ok(sheet > -1 && pin > sheet && verify > pin && sign > verify, "order: sheet, PIN, verify, sign");
});


test("typedParse rejects ambiguous or malformed outer typed-data shapes", () => {
  const c = load();
  const d = permit("1");
  for (const bad of [
    { ...d, domain: [] },
    { ...d, message: [] },
    { ...d, types: [] },
    { ...d, primaryType: "__proto__" },
    { ...d, domain: { ...d.domain, chainId: "56junk" } },
    { ...d, domain: { ...d.domain, chainId: "0x" } },
    { ...d, domain: { ...d.domain, chainId: Number.MAX_SAFE_INTEGER + 1 } },
    { ...d, types: { Permit: [{ name: "bad.name", type: "uint256" }] } }
  ]) assert.throws(() => c.typedParse(bad));
});

test("typedChainId accepts canonical decimal and hex IDs without parseInt truncation", () => {
  const c = load();
  assert.equal(c.typedChainId("56"), 56n);
  assert.equal(c.typedChainId("0x38"), 56n);
  for (const bad of ["56junk", "0x38junk", "-1", "1.5", "", Number.MAX_SAFE_INTEGER + 1]) {
    assert.equal(c.typedChainId(bad), null);
  }
});

test("typedClean uses a null-prototype map for untrusted type names", () => {
  const c = load();
  const out = c.typedClean({ Permit: [], EIP712Domain: [] });
  assert.equal(Object.getPrototypeOf(out), null);
  assert.ok(!Object.prototype.hasOwnProperty.call(out, "EIP712Domain"));
});
