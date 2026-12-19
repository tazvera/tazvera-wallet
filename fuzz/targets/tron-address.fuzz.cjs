/* Fuzz target: the server's Tron address check and ABI decoders take untrusted input. They must never throw,
   and a valid result must have the right shape. Run from fuzz/: npx jazzer tron-address */
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { tronBody, decodeUint, decodeString } = require(path.join(__dirname, "..", "..", "api", "tron.js"));

module.exports.fuzz = function (data) {
  const s = data.toString("utf8");

  // 20 address bytes as hex, or null. Anything else must be rejected, never thrown.
  const body = tronBody(s);
  if (body !== null) {
    assert.match(body, /^[0-9a-f]{40}$/, "address body must be 20 bytes of hex");
    assert.match(s, /^T[1-9A-HJ-NP-Za-km-z]{33}$/, "an accepted address must have the Tron shape");
  }

  // Decoders: null, or a non-negative number. Never a throw.
  const u = decodeUint(s);
  if (u !== null) assert.ok(u >= 0n, "uint must not be negative");

  const str = decodeString(s);
  if (str !== null) assert.equal(typeof str, "string", "decoded string must be a string");
};
