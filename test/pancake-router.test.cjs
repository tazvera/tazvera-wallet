/* PancakeSwap quote helpers: the call data layout, the route rule, and decoding the amount out. Read-only, no network. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

function load() {
  const ctx = { BigInt, console };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("app/swap/pancake-router.js", "utf8") + "\n;this.P=PancakeRouter;", ctx);
  return ctx.P;
}
const P = load();
const USDT = "0x55d398326f99059fF775485246999027B3197955";
const TOK = "0x2222222222222222222222222222222222222222";

test("router and WBNB are the BNB Smart Chain PancakeSwap V2 addresses", () => {
  assert.equal(P.router, "0x10ED43C718714eb63d5aA57B78B54704E256024E");
  assert.equal(P.wbnb, "0xbb4CdB9CBd36B01bD1cBaEBF2De08d9173bc095c");
});

test("route: direct when one side is WBNB, through WBNB otherwise, null for bad or same tokens", () => {
  assert.deepEqual([...P.path(P.wbnb, USDT)], [P.wbnb, USDT]);
  assert.deepEqual([...P.path(TOK, P.wbnb)], [TOK, P.wbnb]);
  assert.deepEqual([...P.path(TOK, USDT)], [TOK, P.wbnb, USDT]);
  assert.equal(P.path(TOK, TOK), null);
  assert.equal(P.path("0x1234", USDT), null);
});

test("getAmountsOut call data: selector, amount, offset, length, path", () => {
  const q = P.quoteCall(1000n, [TOK, USDT]);
  assert.equal(q.to, P.router);
  const d = q.data;
  assert.equal(d.slice(0, 10), "0xd06ca61f");
  assert.equal(d.slice(10, 74), (1000).toString(16).padStart(64, "0"));
  assert.equal(d.slice(74, 138), (64).toString(16).padStart(64, "0"));
  assert.equal(d.slice(138, 202), (2).toString(16).padStart(64, "0"));
  assert.equal(d.slice(202, 266), TOK.slice(2).toLowerCase().padStart(64, "0"));
  assert.equal(d.slice(266, 330), USDT.slice(2).toLowerCase().padStart(64, "0"));
  assert.equal(d.length, 2 + 8 + 64 * 5);
});

test("decode takes the last amount of the uint256[] reply", () => {
  const w = (n) => n.toString(16).padStart(64, "0");
  const reply = "0x" + w(64) + w(3) + w(1000n) + w(5000n) + w(4321n);
  assert.equal(P.decodeAmountOut(reply), 4321n);
  assert.equal(P.decodeAmountOut("0x"), null);
  assert.equal(P.decodeAmountOut("0x" + w(64) + w(1) + w(7n)), null);
});

const ME = "0x3333333333333333333333333333333333333333";
test("approve(spender, amount): selector and layout", () => {
  const d = P.approveData(P.router, 5n);
  assert.equal(d.slice(0, 10), "0x095ea7b3");
  assert.equal(d.slice(10, 74), P.router.slice(2).toLowerCase().padStart(64, "0"));
  assert.equal(d.slice(74), (5).toString(16).padStart(64, "0"));
});

test("allowance(owner, spender) is called on the token", () => {
  const c = P.allowanceCall(ME, P.router, TOK);
  assert.equal(c.to, TOK);
  assert.equal(c.data.slice(0, 10), "0xdd62ed3e");
  assert.equal(c.data.length, 10 + 128);
});

test("swap calls: selectors match the ones the app already decodes", () => {
  const dl = 1700000000n;
  const ethIn = P.swapData("ethForTokens", 0n, 900n, [P.wbnb, USDT], ME, dl);
  assert.equal(ethIn.slice(0, 10), "0x7ff36ab5");
  const tokIn = P.swapData("tokensForEth", 1000n, 900n, [TOK, P.wbnb], ME, dl);
  assert.equal(tokIn.slice(0, 10), "0x18cbafe5");
  const tokTok = P.swapData("tokensForTokens", 1000n, 900n, [TOK, P.wbnb, USDT], ME, dl);
  assert.equal(tokTok.slice(0, 10), "0x38ed1739");
});

test("swap layout: amount, min out, path offset, recipient, deadline, then the path", () => {
  const dl = 1700000000n;
  const d = P.swapData("tokensForTokens", 1000n, 900n, [TOK, USDT], ME, dl);
  const w = (i) => d.slice(10 + i * 64, 10 + (i + 1) * 64);
  assert.equal(w(0), (1000).toString(16).padStart(64, "0"));
  assert.equal(w(1), (900).toString(16).padStart(64, "0"));
  assert.equal(w(2), (160).toString(16).padStart(64, "0"));
  assert.equal(w(3), ME.slice(2).toLowerCase().padStart(64, "0"));
  assert.equal(w(4), dl.toString(16).padStart(64, "0"));
  assert.equal(w(5), (2).toString(16).padStart(64, "0"));
  assert.equal(P.swapData("nope", 1n, 1n, [TOK, USDT], ME, dl), null);
});

test("minOut: amount out minus slippage, rounded down; 0 to 50% only", () => {
  const P = load();
  assert.equal(P.minOut(1000n, 50), 995n);      // 0.5%
  assert.equal(P.minOut(1000n, 0), 1000n);      // no slippage
  assert.equal(P.minOut(1000n, 100), 990n);     // 1%
  assert.equal(P.minOut(1000n, 5000), 500n);    // 50% is the largest allowed
  assert.equal(P.minOut(1n, 50), 0n);           // rounds down, never above the quote
  assert.equal(P.minOut(0n, 50), 0n);
  assert.equal(P.minOut("123456789012345678901234567890", 10) > 0n, true); // big amounts stay exact
  assert.throws(() => P.minOut(1000n, -1), /out of range/);
  assert.throws(() => P.minOut(1000n, 5001), /out of range/);
});

test("minOut is never more than the quoted amount, for every allowed choice", () => {
  const P = load();
  for (const bps of [10, 50, 100, 5000]) {
    for (const out of [1n, 999n, 10n ** 18n]) {
      assert.ok(P.minOut(out, bps) <= out, "bps " + bps + " out " + out);
    }
  }
});
