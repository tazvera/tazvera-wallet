/* Tron activity: TRX and TRC-20 transfers of the wallet address. Run: node --test test/tron-history.test.cjs */
"use strict";
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const guardPath = path.join(root, "lib", "guard.js");
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: { originOk: () => true, check: async () => true } };
const handler = require(path.join(root, "api", "tron.js"));
const ADDR = "TYLdVJRw9UEBu53ujnTYi8ZR6zLbRg28LK";
const OTHER = "TGYLdReuawHFMzrQkdfp5RzSvjNqhfuMuy";
const USDT = "TMHT3YFgNUzJEkBW1FvPEu1vzg14atUTDU";

let calls, realFetch, replies;
function fakeRes() { return { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } }; }
async function run(body) { const res = fakeRes(); await handler({ method: "POST", body, headers: {} }, res); return res; }

beforeEach(() => {
  calls = [];
  replies = {
    native: { data: [
      { txID: "a".repeat(64), block_timestamp: 1700000000000, ret: [{ contractRet: "SUCCESS" }],
        raw_data: { contract: [{ type: "TransferContract", parameter: { value: { amount: 1500000, owner_address: OTHER, to_address: ADDR } } }] } },
      { txID: "b".repeat(64), block_timestamp: 1700000100000, ret: [{ contractRet: "SUCCESS" }],
        raw_data: { contract: [{ type: "TransferContract", parameter: { value: { amount: 250000, owner_address: ADDR, to_address: OTHER } } }] } },
    ] },
    trc20: { data: [
      { transaction_id: "c".repeat(64), block_timestamp: 1700000200000, from: OTHER, to: ADDR, value: "2000000",
        token_info: { symbol: "USDT", address: USDT, decimals: 6 } },
    ] },
  };
  realFetch = global.fetch;
  global.fetch = async (url) => {
    const u = String(url); calls.push(u);
    const body = u.includes("/trc20") ? replies.trc20 : replies.native;
    return { ok: true, status: 200, json: async () => body };
  };
});
afterEach(() => { global.fetch = realFetch; });

test("history reads TRX and TRC-20 transfers of the address from TronGrid", async () => {
  const r = await run({ action: "history", address: ADDR });
  assert.equal(r.statusCode, 200);
  assert.ok(calls.some(u => u.includes("/v1/accounts/" + ADDR + "/transactions")), "TRX transfers");
  assert.ok(calls.some(u => u.includes("/v1/accounts/" + ADDR + "/transactions/trc20")), "TRC-20 transfers");
});

test("history returns our direction and amounts only, no other addresses in the answer", async () => {
  const r = await run({ action: "history", address: ADDR });
  /* newest first */
  assert.deepStrictEqual(r.body.txs.map(x => [x.txid, x.kind, x.direction, x.amount, x.symbol, x.decimals, x.time]), [
    ["c".repeat(64), "trc20", "in", "2000000", "USDT", 6, 1700000200000],
    ["b".repeat(64), "trx", "out", "250000", "TRX", 6, 1700000100000],
    ["a".repeat(64), "trx", "in", "1500000", "TRX", 6, 1700000000000],
  ]);
  assert.doesNotMatch(JSON.stringify(r.body), new RegExp(OTHER), "the other party's address is not sent back");
});

test("history refuses a bad address before calling anything", async () => {
  const r = await run({ action: "history", address: "T123" });
  assert.equal(r.statusCode, 400);
  assert.equal(calls.length, 0);
});

test("history reports an upstream failure as 502, not a crash", async () => {
  global.fetch = async () => { throw new TypeError("fetch failed"); };
  const r = await run({ action: "history", address: ADDR });
  assert.equal(r.statusCode, 502);
});

/* ---- the app side ---- */
const walletSrc = fs.readFileSync(path.join(root, "app", "tron", "tron-wallet.js"), "utf8");
const slice = (name) => walletSrc.slice(walletSrc.indexOf("function " + name + "("), walletSrc.indexOf("\n}", walletSrc.indexOf("function " + name + "(")) + 2);
const fn = slice("tronFmtUnits") + "\n" + slice("tronTxRows");
const ctx = { BigInt, Date: { now: () => 1234 }, Math };
vm.createContext(ctx);
vm.runInContext(fn + ";this.out=tronTxRows(this.list);", Object.assign(ctx, { list: [] }));
function rows(list) { ctx.list = list; vm.runInContext("this.out=tronTxRows(this.list);", ctx); return JSON.parse(JSON.stringify(ctx.out)); }

test("a TRX transfer in: in row, 1,500,000 sun is 1.5 TRX", () => {
  const [r] = rows([{ txid: "a".repeat(64), kind: "trx", direction: "in", amount: "1500000", symbol: "TRX", decimals: 6, time: 1700000000000 }]);
  assert.deepStrictEqual(r, { hash: "a".repeat(64), type: "in", amt: "1.5", symbol: "TRX", time: 1700000000000, net: "tron", st: "ok" });
});

test("a TRC-20 transfer out: out row, uses the token's own decimals", () => {
  const [r] = rows([{ txid: "d".repeat(64), kind: "trc20", direction: "out", amount: "1234500", symbol: "USDT", decimals: 6, time: 5 }]);
  assert.equal(r.type, "out");
  assert.equal(r.amt, "1.2345");
  assert.equal(r.symbol, "USDT");
});

test("a 0-decimal token keeps the whole number", () => {
  const [r] = rows([{ txid: "e".repeat(64), kind: "trc20", direction: "in", amount: "7", symbol: "NFT", decimals: 0, time: 5 }]);
  assert.equal(r.amt, "7");
});

test("loadRemote no longer skips Tron; it loads the Tron history", () => {
  const core = fs.readFileSync(path.join(root, "app", "js", "02-core.js"), "utf8");
  const line = core.split("\n").find(l => l.startsWith("async function loadRemote("));
  assert.ok(line, "loadRemote exists");
  assert.doesNotMatch(line, /n\.kind==="tron"\)return/, "tron is not skipped any more");
  assert.match(line, /tronLoadHistory\(\)/);
});
