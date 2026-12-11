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

test("the price carries a 30% buffer on top of the current price", () => {
  assert.equal(gasPick(B(100), B(100), 13n), 130n);
  assert.equal(gasPick(B(2300000000000000), B(2300000000000000), 13n), 2990000000000000n);
});

test("50% higher now: sent at current x 1.3", () => {
  assert.equal(gasPick(B(100), B(150), 13n), 195n);
});

test("100% higher now: sent at current x 1.3", () => {
  assert.equal(gasPick(B(100), B(200), 13n), 260n);
});

test("400% higher now (5 times): asks for a new approval", () => {
  assert.equal(gasPick(B(100), B(500), 13n), null);
});

test("exactly 3 times is still sent; above it is not", () => {
  assert.equal(gasPick(B(100), B(300), 13n), 390n);
  assert.equal(gasPick(B(100), B(301), 13n), null);
});

test("lower now: never below the approved price", () => {
  assert.equal(gasPick(B(100), B(50), 13n), 100n);
});

test("the gas limit gets no buffer", () => {
  assert.equal(gasPick(B(25200), B(25200), 10n), 25200n);
});

test("the send uses gasPick with the price buffer and the shown fee uses the same buffer", () => {
  assert.match(wallet, /gasPick\(BigInt\(pm\.gp\),BigInt\(gs\[0\]\),13n\),gl=gasPick\(BigInt\(pm\.gl\),BigInt\(gs\[1\]\),10n\)/);
  assert.match(wallet, /gasPrice:gp,gasLimit:gl/);
  const send = fs.readFileSync(path.join(ROOT, "app/js/10-send.js"), "utf8");
  assert.match(send, /var bp=gp\*13n\/10n;/);
  assert.match(send, /S\.snd\.gasP=bp\.toString\(\)/);
});

test("the fee is shown as up to", () => {
  const send = fs.readFileSync(path.join(ROOT, "app/js/10-send.js"), "utf8");
  assert.match(send, /return t\("upTo"\)\+" ≈ "\+money\(f\*npx\(\)\)/);
  assert.match(send, /return t\("upTo"\)\+" ≈ "\+ffee\(f\)\+" "\+n\.sym\}/);
});
