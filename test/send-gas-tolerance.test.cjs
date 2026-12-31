/* Shardeum sends: the price is read at send time (one eth_gasPrice call) and the send uses the higher of the approved
   price and the current price x 1.3. The limit is the approved one. Only a current price above 3x approved asks again.
   Run: node --test test/send-gas-tolerance.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const wallet = fs.readFileSync(path.join(ROOT, "wallet.js"), "utf8");
const send = fs.readFileSync(path.join(ROOT, "app/js/10-send.js"), "utf8");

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

test("the price carries a 30% buffer over the current price", () => {
  assert.equal(gasPick(B(100), B(100), 13n), 130n);
  assert.equal(gasPick(B(2300000000000000), B(2300000000000000), 13n), 2990000000000000n);
});

test("current price 50% or 100% above approved: sent at current x 1.3", () => {
  assert.equal(gasPick(B(100), B(150), 13n), 195n);
  assert.equal(gasPick(B(100), B(200), 13n), 260n);
});

test("exactly 3 times is sent; above 3 times asks for a new approval", () => {
  assert.equal(gasPick(B(100), B(300), 13n), 390n);
  assert.equal(gasPick(B(100), B(301), 13n), null);
});

test("lower current price: never below the approved price", () => {
  assert.equal(gasPick(B(100), B(50), 13n), 100n);
});

test("the send reads the current price once and uses gasPick; the limit is the approved one", () => {
  const i = wallet.indexOf('case"eth_sendTransaction":');
  const j = wallet.indexOf("\ndefault:", i);
  const seg = wallet.slice(i, j > i ? j : i + 1500);
  assert.equal((seg.match(/eth_gasPrice/g) || []).length, 1, "one price read");
  assert.match(seg, /gasPick\(positiveUint256\(pm\.gp,"approved gas price"\),cp,13n\)/);
  assert.match(seg, /gasLimit:positiveUint256\(pm\.gl,"approved gas limit"\)/);
  assert.ok(!/estimateGas|gasFor\(/.test(seg), "no estimate at send time");
});

test("the 30% buffer is added once in the fee shown and approved", () => {
  assert.match(send, /var bp=gp\*13n\/10n;/);
  assert.match(send, /S\.snd\.gasP=bp\.toString\(\)/);
});

test("the fee is shown as up to", () => {
  assert.match(send, /return t\("upTo"\)\+" ≈ "\+money\(f\*npx\(\)\)/);
  assert.match(send, /return t\("upTo"\)\+" ≈ "\+ffee\(f\)\+" "\+n\.sym\}/);
});
