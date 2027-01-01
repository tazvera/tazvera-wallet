/* LI.FI quote client: checks the inputs, builds the URL, reads the answer, reports errors. No network: fetch is faked. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const LiFi = require("../app/swap/lifi.js");

const ok = {
  fromChain: 56, toChain: 56,
  fromToken: "0x55d398326f99059fF775485246999027B3197955",
  toToken: "0x8AC76a51cc950d9822D68b83fE1Ad97B32Cd580d",
  fromAmount: "1000000000000000000", fromAddress: "0x1111111111111111111111111111111111111111",
};

test("the URL has every field, the default slippage is 0.5 %", () => {
  const u = new URL(LiFi.quoteUrl(ok));
  assert.equal(u.origin + u.pathname, "https://li.quest/v1/quote");
  assert.equal(u.searchParams.get("fromChain"), "56");
  assert.equal(u.searchParams.get("fromAmount"), "1000000000000000000");
  assert.equal(u.searchParams.get("slippage"), "0.005");
});

test("a bad input is refused before anything is sent", () => {
  assert.throws(() => LiFi.quoteUrl({ ...ok, fromToken: "BNB" }), /fromToken/);
  assert.throws(() => LiFi.quoteUrl({ ...ok, fromAmount: "1.5" }), /base units/);
  assert.throws(() => LiFi.quoteUrl({ ...ok, fromAmount: "0" }), /base units/);
  assert.throws(() => LiFi.quoteUrl({ ...ok, fromChain: "56" }), /fromChain/);
  assert.throws(() => LiFi.quoteUrl({ ...ok, slippage: 0 }), /slippage/);
  assert.throws(() => LiFi.quoteUrl({ ...ok, slippage: 0.06 }), /slippage/);
  assert.throws(() => LiFi.quoteUrl({ ...ok, fromAddress: "0x12" }), /fromAddress/);
});

test("the answer is read: amount out, minimum, tool and USD values", () => {
  const r = LiFi.parse({ estimate: { toAmount: "500", toAmountMin: "497", fromAmountUSD: "1.0", toAmountUSD: "0.99" }, toolDetails: { name: "PancakeSwap" } });
  assert.deepEqual(r, { toAmount: "500", toAmountMin: "497", tool: "PancakeSwap", fromAmountUSD: "1.0", toAmountUSD: "0.99", approvalAddress: null, transactionRequest: null });
});

test("an answer without an estimate is an error, not a zero quote", () => {
  assert.throws(() => LiFi.parse({}), /no estimate/);
  assert.throws(() => LiFi.parse({ estimate: {} }), /no estimate/);
});

test("quote returns the parsed answer from a good reply", async () => {
  const fake = async () => ({ ok: true, json: async () => ({ estimate: { toAmount: "9", toAmountMin: "8" }, toolDetails: { name: "T" } }) });
  const r = await LiFi.quote(ok, fake);
  assert.equal(r.toAmount, "9");
  assert.equal(r.tool, "T");
});

test("a failed reply shows LI.FI's own message, or the status", async () => {
  const withMsg = async () => ({ ok: false, status: 429, json: async () => ({ message: "Rate limit exceeded" }) });
  await assert.rejects(LiFi.quote(ok, withMsg), /Rate limit exceeded/);
  const noBody = async () => ({ ok: false, status: 500, json: async () => { throw new Error("not json"); } });
  await assert.rejects(LiFi.quote(ok, noBody), /LI\.FI answered 500/);
});

test("the host is allowed by the connect list and the module is precached", () => {
  const root = path.join(__dirname, "..");
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  assert.match(html, /connect-src[^;"]*https:\/\/li\.quest/);
  assert.ok(html.includes('src="app/swap/lifi.js"'));
  assert.ok(fs.readFileSync(path.join(root, "sw.js"), "utf8").includes("/app/swap/lifi.js"));
});

test("the chain list is read, kept for an hour, and a failed read is an error", async () => {
  LiFi.resetChains();
  let calls = 0;
  const fake = async () => { calls++; return { ok: true, json: async () => ({ chains: [{ id: 56, name: "BSC" }, { id: 8453, name: "Base" }, { name: "no id" }] }) }; };
  const set = await LiFi.chains(fake);
  assert.equal(set[56], "BSC");
  assert.equal(LiFi.supports(set, 8453), true);
  assert.equal(LiFi.supports(set, 999), false);
  await LiFi.chains(fake);
  assert.equal(calls, 1, "second call uses the cache");
  LiFi.resetChains();
  await assert.rejects(LiFi.chains(async () => ({ ok: false, status: 503 })), /chains 503/);
  await assert.rejects(LiFi.chains(async () => ({ ok: true, json: async () => ({}) })), /no chain list/);
});

const goodTx = { from: "0x1111111111111111111111111111111111111111", to: "0x2222222222222222222222222222222222222222", data: "0xabcdef", value: "1000", chainId: 8453 };

test("a transaction is checked before signing: chain, sender, contract and data", () => {
  const t = LiFi.checkTx(goodTx, 8453, goodTx.from);
  assert.equal(t.value, "0x3e8");
  assert.equal(t.chainId, 8453);
  assert.throws(() => LiFi.checkTx({ ...goodTx, chainId: 1 }, 8453, goodTx.from), /another chain/);
  assert.throws(() => LiFi.checkTx(goodTx, 8453, "0x3333333333333333333333333333333333333333"), /another sender/);
  assert.throws(() => LiFi.checkTx({ ...goodTx, to: "0x12" }, 8453, goodTx.from), /contract address/);
  assert.throws(() => LiFi.checkTx({ ...goodTx, data: "0xzz" }, 8453, goodTx.from), /transaction data/);
  assert.throws(() => LiFi.checkTx(null, 8453, goodTx.from), /no transaction/);
});
