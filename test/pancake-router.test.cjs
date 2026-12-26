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
