/* A send the node refuses for "insufficient funds" says how much is short, from the PENDING balance
   (pending sends hold part of the balance). If that cannot be read, it says so without a number.
   Run: node --test test/send-shortfall-message.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const send = fs.readFileSync(path.join(ROOT, "app/js/10-send.js"), "utf8");
const core = fs.readFileSync(path.join(ROOT, "app/js/02-core.js"), "utf8");
const i18n = fs.readFileSync(path.join(ROOT, "app/js/01-i18n.js"), "utf8");

test("the placeholder is never a literal question mark", () => {
  assert.ok(!/replace\("%f","\?"\)/.test(send));
  assert.match(send, /if\(\/insufficient funds\/i\.test\(m\)\)m=await shortMsg\(n,k\);/);
});

test("the message keys exist in English and Hindi, each with a %s", () => {
  const en = /en:\{[\s\S]*?ePending:"([^"]*)"/.exec(i18n);
  const hi = /hi:\{[\s\S]*?ePending:"([^"]*)"/.exec(i18n);
  assert.ok(en && hi, "ePending in en and hi");
  assert.match(en[1], /%s/);
  assert.match(hi[1], /%s/);
});

function loadShortMsg(rpcImpl) {
  const ctx = {
    S: { addr: "0x1111111111111111111111111111111111111111", snd: { amt: "1000", feeW: 75480000000000000000n } },
    BigInt, Number, Error, console,
    rpc: rpcImpl,
    curC: () => "inr",
    tokDec: (v) => (typeof v === "number" ? v : 18),
    // amtWei uses ethers.parseUnits; this stand-in does the same decimal-to-wei step
    ethers: { parseUnits: (v, dec) => { const [a, b = ""] = v.split("."); return BigInt(a + (b + "0".repeat(dec)).slice(0, dec)); } },
  };
  vm.createContext(ctx);
  // amtWei, shortMsg (from 10-send.js); money (from 02-core.js); L (from 01-i18n.js)
  const grab = (src, start, end) => src.slice(src.indexOf(start), src.indexOf(end, src.indexOf(start)));
  vm.runInContext(grab(send, "function amtWei(", "\nfunction ") + ";" + grab(send, "async function shortMsg(", "\nfunction amtWei(") + ";this.shortMsg=shortMsg;", ctx);
  vm.runInContext(grab(core, "function pxMoney(p)", "\nfunction ago(") + ";this.money=money;", ctx);
  vm.runInContext(i18n + ";this.L=L;", ctx);
  ctx.t = (k) => ctx.L.en[k];
  return (n, k) => ctx.shortMsg(n, k);
}

const n = { rpc: "https://api.shardeum.org", sym: "SHM" };
const k = { id: "native", dec: 18, sym: "SHM" };

test("with the pending balance at 1000 SHM, the short amount is the fee (75.48 SHM)", async () => {
  const calls = [];
  const sm = loadShortMsg(async (url, method, params) => {
    calls.push([method, params]);
    return "0x" + (1000n * 10n ** 18n).toString(16);
  });
  const msg = await sm(n, k);
  assert.equal(msg, "Not enough SHM for the fee. You need about 75.48 SHM more.");
  assert.equal(JSON.stringify(calls[0]), JSON.stringify(["eth_getBalance", ["0x1111111111111111111111111111111111111111", "pending"]]));
});

test("if the pending balance cannot be read, the message says so, with no number", async () => {
  const sm = loadShortMsg(async () => { throw new Error("down"); });
  const msg = await sm(n, k);
  assert.match(msg, /The network says there is not enough SHM right now/);
  assert.ok(!/\?/.test(msg));
});
