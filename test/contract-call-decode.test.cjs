/* Tazvera wallet · contract-call decoder (WalletConnect confirm sheet).
   Run with: node --test test/contract-call-decode.test.cjs
   The decoder is taken from connect.js itself, so the test checks the shipped code.
   Selectors were checked with ethers.id(); see the comment in connect.js. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(path.join(__dirname, "..", "app/walletconnect/connect.js"), "utf8");
const start = src.indexOf("var WC_KNOWN_CALLS");
const end = src.indexOf("function wcAskTx(");
assert.ok(start > -1 && end > start, "decoder block must exist in connect.js");
// t() returns the key itself, so the test checks which warning is chosen, not the wording
const decode = new Function("t", src.slice(start, end) + "; return wcDecodeCall;")((k) => k);

const SPENDER = "0x1111111111111111111111111111111111111111";
const pad = (hex) => hex.replace(/^0x/, "").padStart(64, "0");
const MAX = "f".repeat(64);

test("approve shows the spender and the amount, and the normal approval warning", () => {
  const r = decode("0x095ea7b3" + pad(SPENDER) + pad("0x" + (5n * 10n ** 18n).toString(16)));
  assert.deepStrictEqual(r.rows.map((x) => x[0]), ["wcSelT", "wcFnT", "wcSpenderT", "wcAllowT"]);
  assert.strictEqual(r.rows[0][1], "0x095ea7b3");
  assert.strictEqual(r.rows[1][1], "approve");
  assert.strictEqual(r.rows[2][1], SPENDER);
  assert.match(r.rows[3][1], /^5000000000000000000 /);
  assert.strictEqual(r.warn, "wcApproveWarn");
});

test("approve with the maximum amount is shown as UNLIMITED, with the strong warning", () => {
  const r = decode("0x095ea7b3" + pad(SPENDER) + MAX);
  assert.strictEqual(r.rows[3][1], "wcUnlimT");
  assert.strictEqual(r.warn, "wcUnlimWarn");
});

test("transfer shows the recipient and the amount", () => {
  const r = decode("0xa9059cbb" + pad(SPENDER) + pad("0x64"));
  assert.strictEqual(r.rows[1][1], "transfer");
  assert.strictEqual(r.rows[2][1], SPENDER);
  assert.match(r.rows[3][1], /^100 /);
});

test("setApprovalForAll shows the operator and yes/no", () => {
  const r = decode("0xa22cb465" + pad(SPENDER) + pad("0x1"));
  assert.strictEqual(r.rows[1][1], "setApprovalForAll");
  assert.strictEqual(r.rows[3][1], "wcYesT");
  assert.strictEqual(r.warn, "wcApprAllWarn");
});

test("an unknown selector shows UNKNOWN and the strong warning", () => {
  const r = decode("0xdeadbeef" + pad(SPENDER));
  assert.strictEqual(r.rows[0][1], "0xdeadbeef");
  assert.strictEqual(r.rows[1][1], "wcUnknownFn");
  assert.strictEqual(r.warn, "wcUnknownWarn");
});

test("a known swap is named and gets the swap warning, without guessing amounts", () => {
  const r = decode("0x38ed1739" + pad("0x1"));
  assert.strictEqual(r.rows[1][1], "swapExactTokensForTokens");
  assert.strictEqual(r.rows.length, 2);
  assert.strictEqual(r.warn, "wcSwapWarn");
});

test("a short or misaligned approve is malformed, not decoded", () => {
  assert.strictEqual(decode("0x095ea7b3" + pad(SPENDER)).warn, "wcMalformedWarn");
  assert.strictEqual(decode("0x095ea7b3" + pad(SPENDER) + "00").warn, "wcMalformedWarn");
});

test("an address with junk in the upper bytes is malformed", () => {
  const bad = "ff".repeat(12) + SPENDER.slice(2);
  assert.strictEqual(decode("0x095ea7b3" + bad + pad("0x1")).warn, "wcMalformedWarn");
});
