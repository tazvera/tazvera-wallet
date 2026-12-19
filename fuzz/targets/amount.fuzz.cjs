/* Fuzz target: amount parsing must never return a bad number, and formatting must round-trip exactly. Run from fuzz/: npx jazzer amount */
"use strict";
const assert = require("node:assert/strict");
const { loadApp } = require("../load-app.cjs");
const app = loadApp();

module.exports.fuzz = function (data) {
  const s = data.toString("utf8");

  // Bitcoin: "0.0001" -> satoshis. Null, or a positive safe integer.
  const sats = app.btcParseSats(s);
  if (sats !== null) {
    assert.ok(Number.isSafeInteger(sats) && sats > 0, "bad satoshi value");
  }

  // Tron: text -> raw units (BigInt as a string). Null, or positive; formatting it back must give the same raw value.
  const dec = data.length > 0 ? data[0] % 19 : 6;
  const raw = app.tronParseUnits(s, dec);
  if (raw !== null) {
    assert.ok(BigInt(raw) > 0n, "raw must be positive");
    const shown = app.tronFmtUnits(raw, dec);
    assert.equal(app.tronParseUnits(shown, dec), raw, "format then parse must give the same value");
  }
};
