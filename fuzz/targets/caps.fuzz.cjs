/* Fuzz target: api/marketcap.js parseCaps() reads the upstream CoinMarketCap answer (untrusted JSON).
   It must never throw, and every value it returns must be a finite positive number under a non-empty upper-case symbol.
   Run from fuzz/: npx jazzer ./targets/caps.fuzz.cjs --sync -- -max_total_time=60 */
"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { _parseCaps: parseCaps } = require(path.join(__dirname, "..", "..", "api", "marketcap.js"));

module.exports.fuzz = function (data) {
  let j;
  try { j = JSON.parse(data.toString("utf8")); } catch (e) { return; }  // not JSON: not our input

  // the handler passes the CMC `data` field, so do the same
  const out = parseCaps(j && j.data ? j.data : null);
  assert.equal(typeof out, "object", "result must be an object");
  for (const [sym, cap] of Object.entries(out)) {
    assert.match(sym, /^[A-Z0-9]+$/, "symbol must be upper-case letters or digits");
    assert.equal(typeof cap, "number", "cap must be a number");
    assert.ok(Number.isFinite(cap) && cap > 0, "cap must be a finite positive number, got " + cap);
  }
};
