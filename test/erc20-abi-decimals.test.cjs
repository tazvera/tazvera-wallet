"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const src = fs.readFileSync(path.join(__dirname, "..", "app/js/02-core.js"), "utf8");
const uintFn = src.match(/function readErc20Uint256\(v\)\{[^}]*\}/);
const decimalsFn = src.match(/function readErc20Decimals\(v\)\{[^}]*\}/);
assert.ok(uintFn, "readErc20Uint256 exists");
assert.ok(decimalsFn, "readErc20Decimals exists");
const ctx = { BigInt, Number };
vm.createContext(ctx);
vm.runInContext(uintFn[0] + "\\n" + decimalsFn[0], ctx);

const word = (n) => "0x" + BigInt(n).toString(16).padStart(64, "0");

test("accepts valid ERC-20 decimals including zero and 36", () => {
  for (const n of [0, 1, 6, 8, 18, 36]) assert.equal(ctx.readErc20Decimals(word(n)), n);
});

test("rejects malformed, truncated, and non-hex ABI words", () => {
  for (const value of [null, undefined, "", "0x", "0x06", "0x" + "0".repeat(63), "0x" + "g".repeat(64), 6]) {
    assert.equal(ctx.readErc20Decimals(value), null);
  }
});

test("rejects decimals above the wallet-supported range", () => {
  for (const n of [37, 255, 256, 2n ** 256n - 1n]) assert.equal(ctx.readErc20Decimals(word(n)), null);
});

test("uint256 balances require exactly one canonical ABI word", () => {
  assert.equal(ctx.readErc20Uint256(word(123456)), 123456n);
  for (const value of ["0x", "0x01", "0x" + "0".repeat(63), "0x" + "z".repeat(64), null]) {
    assert.equal(ctx.readErc20Uint256(value), null);
  }
});

test("token import and watchAsset use strict decimals decoding", () => {
  const add = fs.readFileSync(path.join(__dirname, "..", "app/tokens/add-token.js"), "utf8");
  assert.match(add, /var dec=readErc20Decimals\(dr\)/);
  assert.match(add, /dec=readErc20Decimals\(dr\)/);
  assert.doesNotMatch(add, /parseInt\(dr,16\)/);
});
