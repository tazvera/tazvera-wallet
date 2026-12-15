/* A sent transaction is "confirmed" only from its receipt. If the node cannot find it after 10 minutes it is "dropped".
   A send the node refuses shows the node's own message. Run: node --test test/tx-status.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const hw = fs.readFileSync(path.join(ROOT, "app/js/22-wallets-help-backup.js"), "utf8");
const send = fs.readFileSync(path.join(ROOT, "app/js/10-send.js"), "utf8");
const act = fs.readFileSync(path.join(ROOT, "app/js/02-core.js"), "utf8");
const i18n = fs.readFileSync(path.join(ROOT, "app/js/01-i18n.js"), "utf8");

function loadTxStatus(replies) {
  const ctx = { NETS: { x: { rpc: "https://rpc.example" } }, Date, BigInt, console, calls: [] };
  ctx.rpc = async (url, method, params) => {
    ctx.calls.push(method);
    const v = replies[method];
    if (v instanceof Error) throw v;
    return v;
  };
  vm.createContext(ctx);
  const grab = (a, b) => hw.slice(hw.indexOf(a), hw.indexOf(b, hw.indexOf(a)));
  vm.runInContext(grab("async function receipt(", "async function trackTx(") + ";this.txStatus=txStatus;", ctx);
  return ctx;
}
const H = "0x" + "ab".repeat(32);
const now = () => Date.now();

test("a receipt with status 0x1 is confirmed, 0x0 is failed", async () => {
  assert.equal(await loadTxStatus({ eth_getTransactionReceipt: { status: "0x1" } }).txStatus("x", H, now()), "ok");
  assert.equal(await loadTxStatus({ eth_getTransactionReceipt: { status: "0x0" } }).txStatus("x", H, now()), "fail");
});

test("no receipt but the node still has the transaction: still pending (null)", async () => {
  const ctx = loadTxStatus({ eth_getTransactionReceipt: null, eth_getTransactionByHash: { hash: H } });
  assert.equal(await ctx.txStatus("x", H, now() - 30 * 60e3), null);
});

test("no receipt and not found, but recent: still pending (null)", async () => {
  const ctx = loadTxStatus({ eth_getTransactionReceipt: null, eth_getTransactionByHash: null });
  assert.equal(await ctx.txStatus("x", H, now() - 60e3), null);
});

test("no receipt, not found, and older than 10 minutes: dropped", async () => {
  const ctx = loadTxStatus({ eth_getTransactionReceipt: null, eth_getTransactionByHash: null });
  assert.equal(await ctx.txStatus("x", H, now() - 11 * 60e3), "dropped");
});

test("a node error is not a verdict: null, never dropped", async () => {
  const ctx = loadTxStatus({ eth_getTransactionReceipt: new Error("down"), eth_getTransactionByHash: new Error("down") });
  assert.equal(await ctx.txStatus("x", H, now() - 60 * 60e3), null);
});

test("pending entries are checked for as long as they are pending (no 7-day cut-off)", () => {
  assert.match(hw, /async function checkPending\(\)\{var l=txsAll\(\)\.filter\(function\(x\)\{return x\.st==="pending"&&x\.hash&&x\.net&&x\.net!=="bitcoin"&&x\.net!=="tron"\}\)/);
});

test("the send error shows the node's own message, with no guessed text and no question mark", () => {
  assert.match(send, /m=t\("nodeRefused"\)\.replace\("%m",m\)/);
  assert.ok(!/shortMsg|replace\("%f","\?"\)/.test(send));
});

test("the activity row shows Dropped, and both labels exist in English and Hindi", () => {
  assert.match(act, /x\.st==="dropped"/);
  assert.match(i18n, /dropped:"Not on the chain"/);
  assert.match(i18n, /dropped:"चेन पर नहीं मिला"/);
  assert.match(i18n, /nodeRefused:"The network refused it: %m"/);
  assert.match(i18n, /nodeRefused:"नेटवर्क ने इसे मना किया: %m"/);
});
