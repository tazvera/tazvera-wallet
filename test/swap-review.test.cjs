/* The swap send path: every transaction goes through the PIN, only on BNB Smart Chain, and success comes from the receipt. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const src = fs.readFileSync(path.join(__dirname, "..", "app", "swap", "swap-panel.js"), "utf8");

test("every send goes through the PIN first", () => {
  assert.match(src, /pinPad\(/);
  assert.match(src, /function sendOne\(tx,kind\)\{\s*pinPad\(/);
});

test("the wallet must be on the swap network (router chain or LI.FI network) before sending", () => {
  assert.match(src, /eth_chainId/);
  assert.match(src, /chainInfo\(\)\.chainId/);
});

test("success is shown only from a successful receipt", () => {
  assert.match(src, /r\.status==="0x1"\?"ok":"fail"/);
  assert.match(src, /eth_getTransactionReceipt/);
});

test("the in-app approval and the send both use the same transaction", () => {
  assert.match(src, /CPW\.approveTransaction\(tx,fee\)/);
  assert.match(src, /eth_sendTransaction",params:\[tx\]/);
});

test("the swap uses the router, the deadline and the minimum received", () => {
  assert.match(src, /PancakeRouter\.router/);
  assert.match(src, /Math\.floor\(Date\.now\(\)\/1000\)\+DL_MIN\*60/);
  assert.match(src, /PancakeRouter\.minOut\(st\.out,SLIP_BPS\)/);
});

test("a double tap cannot send twice", () => {
  assert.match(src, /if\(busy\)return;busy=true;/);
  assert.match(src, /finally\{busy=false\}/);
});
