/* Shardeum sends: gas is re-quoted at send time. The send uses the higher of the approved and the current value,
   so it is never cheaper than approved. Only a current value above 3 times the approved one asks for a new approval.
   Run: node --test test/send-gas-tolerance.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const wallet = fs.readFileSync(path.join(ROOT, "wallet.js"), "utf8");

function loadGasPick() {
  const i = wallet.indexOf("function gasPick(");
  assert.ok(i > 0, "gasPick is defined in wallet.js");
  const j = wallet.indexOf("\nfunction ", i + 10);
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(wallet.slice(i, j) + ";this.gasPick=gasPick;", ctx);
  return ctx.gasPick;
}
const gasPick = loadGasPick();
const B = BigInt;

test("50% higher now: sent at the current value", () => {
  assert.equal(gasPick(B(100), B(150)), 150n);
});

test("100% higher now: sent at the current value", () => {
  assert.equal(gasPick(B(100), B(200)), 200n);
});

test("400% higher now (5 times): asks for a new approval", () => {
  assert.equal(gasPick(B(100), B(500)), null);
});

test("exactly 3 times is still sent; above it is not", () => {
  assert.equal(gasPick(B(100), B(300)), 300n);
  assert.equal(gasPick(B(100), B(301)), null);
});

test("lower now: sent at the approved value, never below it", () => {
  assert.equal(gasPick(B(100), B(80)), 100n);
  assert.equal(gasPick(B(100), B(100)), 100n);
});

test("the send uses gasPick for price and limit, and sends those values", () => {
  assert.match(wallet, /var gp=gasPick\(BigInt\(pm\.gp\),BigInt\(gs\[0\]\)\),gl=gasPick\(BigInt\(pm\.gl\),BigInt\(gs\[1\]\)\)/);
  assert.match(wallet, /gasPrice:gp,gasLimit:gl/);
  assert.ok(!/gasClose|20 percent/.test(wallet), "the old 20 percent check is gone");
});

test("the fee is shown as up to", () => {
  const send = fs.readFileSync(path.join(ROOT, "app/js/10-send.js"), "utf8");
  assert.match(send, /return t\("upTo"\)\+" ≈ "\+money\(f\*npx\(\)\)/);
  assert.match(send, /return t\("upTo"\)\+" ≈ "\+ffee\(f\)\+" "\+n\.sym\}/);
});
