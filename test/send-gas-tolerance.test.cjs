/* Shardeum sends: the approved price and limit are sent as they are. The send does not re-quote gas
   (that re-quote added seconds and refused sends). The 30% buffer is added once, in the fee shown and approved.
   Run: node --test test/send-gas-tolerance.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const wallet = fs.readFileSync(path.join(ROOT, "wallet.js"), "utf8");
const send = fs.readFileSync(path.join(ROOT, "app/js/10-send.js"), "utf8");

test("the send path sends the approved price and limit and does not re-quote gas", () => {
  const i = wallet.indexOf('case"eth_sendTransaction":');
  const j = wallet.indexOf("\ndefault:", i);
  const seg = wallet.slice(i, j > i ? j : i + 1200);
  assert.match(seg, /gasPrice:BigInt\(pm\.gp\),gasLimit:BigInt\(pm\.gl\)/);
  assert.ok(!/gasFor\(|eth_gasPrice|estimateGas/.test(seg), "no gas re-quote inside the send");
});

test("the 30% buffer is added once, to the fee shown and approved", () => {
  assert.match(send, /var bp=gp\*13n\/10n;/);
  assert.match(send, /S\.snd\.gasP=bp\.toString\(\)/);
});

test("the fee is shown as up to", () => {
  assert.match(send, /return t\("upTo"\)\+" ≈ "\+money\(f\*npx\(\)\)/);
  assert.match(send, /return t\("upTo"\)\+" ≈ "\+ffee\(f\)\+" "\+n\.sym\}/);
});
