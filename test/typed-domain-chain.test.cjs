/* Tazvera wallet · EIP-712 domain chainId is checked again inside wallet.js signTypedData (H6).
   Run with: node --test test/typed-domain-chain.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const walletSrc = fs.readFileSync(path.join(__dirname, "..", "wallet.js"), "utf8");

test("static: wallet signTypedData compares domain.chainId with the active network", () => {
  const i = walletSrc.indexOf("signTypedData:async function(");
  const body = walletSrc.slice(i, walletSrc.indexOf("signMessage:async function(", i));
  assert.match(body, /domain\.chainId/);
  assert.match(body, /curChain\(\)/);
  assert.match(body, /code:4901/);
  assert.ok(body.indexOf("code:4901") < body.indexOf("W.signTypedData("), "chain check runs before signing");
});

test("static: a missing domain.chainId is still allowed (EIP-712 allows it; the sheet warns)", () => {
  const i = walletSrc.indexOf("signTypedData:async function(");
  const body = walletSrc.slice(i, walletSrc.indexOf("signMessage:async function(", i));
  assert.match(body, /dc!==undefined&&dc!==null&&dc!==""/);
});


test("wallet signTypedData uses strict chain ID parsing, not parseInt prefix acceptance", () => {
  const i = walletSrc.indexOf("signTypedData:async function(");
  const body = walletSrc.slice(i, walletSrc.indexOf("signMessage:async function(", i));
  assert.match(body, /Number\.isSafeInteger\(dc\)/);
  assert.match(body, /0x\[0-9a-fA-F\]\+\|\[0-9\]\+/);
  assert.doesNotMatch(body, /parseInt\(String\(dc\)/);
});
