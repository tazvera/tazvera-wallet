/* The swap Review step is read-only: it may read an allowance and show a summary, but must never send. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "..", "app", "swap", "swap-panel.js"), "utf8");

test("swap panel never sends a transaction", () => {
  assert.equal(/eth_sendTransaction|approveTransaction|sendTransaction/.test(src), false);
});

test("Review opens a summary sheet and reads only the allowance", () => {
  assert.match(src, /sheet\("<div class=\\"grab\\">/);
  assert.match(src, /allowanceCall\(S\.addr/);
  assert.match(src, /eth_call/);
});

test("the action button in the summary stays disabled", () => {
  assert.match(src, /nothing is sent/);
  assert.match(src, /class=\\"tz-swap-go\\" disabled aria-disabled=\\"true\\">Swap/);
});
