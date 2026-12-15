/* Tron, TRC-20 send screen (app/tron/tron-send.js): amounts, the PIN step's order and stops, and checking a lost answer.
   The real file runs in a sandbox with stubs for the wallet, the server and the screen. Run: node --test test/tron-send-screen.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SRC = fs.readFileSync(path.join(__dirname, "..", "app", "tron", "tron-send.js"), "utf8");
const TXID = "ab".repeat(32);
const RAW = "0a0202002208aabbccddeeff001140";
const TO = "TCFLL5dx5ZJdKnWuesXxi1VPwjLVmWZZy9";
const FROM = "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH";
const USDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const SIG = "cd".repeat(65);

function makeCtx(opts = {}) {
  const store = { txs: [] };
  const ls = {};
  const log = [];
  const ctx = {
    L: undefined, BigInt, console,
    localStorage: { getItem: (k) => (k in ls ? ls[k] : null), setItem: (k, v) => { ls[k] = String(v) }, removeItem: (k) => { delete ls[k] } },
    AbortSignal: { timeout: () => undefined },
    txsAll: () => store.txs,
    lss: (k, v) => { store[k] = v; if (k === "txs") store.txs = v },
    setTxSt: (h, st) => { store.txs.forEach((x) => { if (x.hash === h) x.st = st }) },
    render: () => log.push("render"),
    toast: (m) => log.push("toast:" + m),
    closeSheet: () => log.push("close"),
    sheet: () => {}, t: (k) => k, esc: (s) => String(s),
    tronAddrNow: async () => FROM,
    tronTokens: () => [{ id: "c:x", sym: "USDT", dec: 6, raw: "5000000000", addr: USDT }],
    TRON_STATE: { addr: FROM, sun: 100000000 },
    TAZVERA_TRON: { isValidTronAddress: (x) => /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(x) },
    window: {},
    CPW: {
      verifyPin: async (p) => { log.push("verifyPin:" + p); if (opts.pinWrong) throw new Error("bad"); },
      tronApprove: (d) => { log.push("approve:" + d.txid); },
      tronSign: async (d) => { log.push("sign:" + d.rawHex); if (opts.signFail) throw new Error("no"); return SIG; },
    },
    askPin: (title, sub, cb) => { const fails = []; cb("123456", (m) => fails.push(m)); ctx._fails = fails; },
    fetch: async (url, init) => {
      const b = JSON.parse(init.body);
      log.push("api:" + b.action + (b.action === "broadcast" ? "@pending=" + (ls.tz_tron_pending ? "yes" : "no") : ""));
      if (b.action === "tokenbuild" || b.action === "nativebuild") {
        if (opts.build422) return { ok: false, status: 422, json: async () => ({ error: "rejected" }) };
        return { ok: true, status: 200, json: async () => ({ transaction: { txID: TXID, raw_data_hex: RAW, raw_data: {} }, energyUsed: 1 }) };
      }
      if (b.action === "broadcast") {
        if (opts.netFail) throw new Error("offline");
        if (opts.rejectBroadcast) return { ok: false, status: 400, json: async () => ({ error: "rejected", reason: "x" }) };
        return { ok: true, status: 200, json: async () => ({ txid: TXID }) };
      }
      if (b.action === "txinfo") return { ok: true, status: 200, json: async () => opts.txinfo || { known: false, confirmed: false, failed: false } };
      throw new Error("unexpected " + b.action);
    },
  };
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return { ctx, log, ls, store };
}
const flush = () => new Promise((r) => setTimeout(r, 20));

/* ---- amounts ---- */

test("an amount becomes raw units with no float rounding", () => {
  const { ctx } = makeCtx();
  assert.equal(ctx.tronParseUnits("12.5", 6), "12500000");
  assert.equal(ctx.tronParseUnits("0.000001", 6), "1");
  assert.equal(ctx.tronParseUnits("1234567", 6), "1234567000000");
  assert.equal(ctx.tronParseUnits("42", 0), "42");
});

test("an amount is refused when it is zero, negative, malformed or has too many decimals", () => {
  const { ctx } = makeCtx();
  for (const s of ["", "0", "0.0", "-1", "1e3", "1.", ".5", "1.0000001", "abc", "1,5"]) assert.equal(ctx.tronParseUnits(s, 6), null, JSON.stringify(s));
  assert.equal(ctx.tronParseUnits("1.5", 0), null);
});

test("raw units show back as the same amount, trailing zeros removed", () => {
  const { ctx } = makeCtx();
  assert.equal(ctx.tronFmtUnits("12500000", 6), "12.5");
  assert.equal(ctx.tronFmtUnits("1", 6), "0.000001");
  assert.equal(ctx.tronFmtUnits("1000000", 6), "1");
  assert.equal(ctx.tronFmtUnits("0", 6), "0");
  assert.equal(ctx.tronFmtUnits("42", 0), "42");
});

/* ---- the PIN step ---- */

test("a send runs in order: PIN, build on the server, approve, sign, save, broadcast, then records the row", async () => {
  const { ctx, log, ls, store } = makeCtx();
  ctx.tronPinStep({ id: "c:x", contract: USDT, sym: "USDT", dec: 6, to: TO, amount: "1500000", amountTxt: "1.5" });
  await flush();
  assert.deepEqual(log.filter((x) => !/^render$/.test(x)), [
    "verifyPin:123456", "api:tokenbuild", "approve:" + TXID, "sign:" + RAW, "api:broadcast@pending=yes", "close", "toast:trSent",
  ]);
  assert.equal(ls.tz_tron_pending, undefined, "pending cleared after success");
  assert.equal(store.txs.length, 1);
  assert.equal(store.txs[0].hash, TXID);
  assert.equal(store.txs[0].net, "tron");
  assert.equal(store.txs[0].st, "pending");
  assert.equal(store.txs[0].amt, "1.5");
});

test("a wrong PIN stops before anything is built or signed", async () => {
  const { ctx, log } = makeCtx({ pinWrong: true });
  ctx.tronPinStep({ contract: USDT, sym: "USDT", dec: 6, to: TO, amount: "1", amountTxt: "0.000001" });
  await flush();
  assert.deepEqual(log, ["verifyPin:123456"]);
  assert.deepEqual(ctx._fails, ["trPinWrong"]);
});

test("a server refusal to build stops before approval, so nothing is signed", async () => {
  const { ctx, log } = makeCtx({ build422: true });
  ctx.tronPinStep({ contract: USDT, sym: "USDT", dec: 6, to: TO, amount: "1", amountTxt: "0.000001" });
  await flush();
  assert.ok(!log.some((x) => x.startsWith("approve") || x.startsWith("sign")));
  assert.deepEqual(ctx._fails, ["trBuildFail"]);
});

test("a failed signature never reaches the network", async () => {
  const { ctx, log } = makeCtx({ signFail: true });
  ctx.tronPinStep({ contract: USDT, sym: "USDT", dec: 6, to: TO, amount: "1", amountTxt: "0.000001" });
  await flush();
  assert.ok(!log.some((x) => x.startsWith("api:broadcast")));
  assert.deepEqual(ctx._fails, ["trNoSign"]);
});

test("a network failure after signing keeps the saved transfer and records no row, so it is checked, not sent again", async () => {
  const { ctx, ls, store } = makeCtx({ netFail: true });
  ctx.tronPinStep({ contract: USDT, sym: "USDT", dec: 6, to: TO, amount: "1", amountTxt: "0.000001" });
  await flush();
  assert.deepEqual(ctx._fails, ["trNetFail"]);
  assert.ok(ls.tz_tron_pending, "transfer kept for the check");
  assert.equal(store.txs.length, 0);
});

test("a rejected broadcast clears the saved transfer", async () => {
  const { ctx, ls, store } = makeCtx({ rejectBroadcast: true });
  ctx.tronPinStep({ contract: USDT, sym: "USDT", dec: 6, to: TO, amount: "1", amountTxt: "0.000001" });
  await flush();
  assert.deepEqual(ctx._fails, ["trRejected"]);
  assert.equal(ls.tz_tron_pending, undefined);
  assert.equal(store.txs.length, 0);
});

/* ---- checking what happened ---- */

test("a lost answer is recognised on the network: the row is recorded", async () => {
  const { ctx, ls, store } = makeCtx({ txinfo: { known: true, confirmed: false, failed: false } });
  ls.tz_tron_pending = JSON.stringify({ txid: TXID, to: TO, amt: "1", sym: "USDT", time: Date.now() });
  ctx.tronCheckRows();
  await flush();
  assert.equal(ls.tz_tron_pending, undefined);
  assert.equal(store.txs[0].hash, TXID);
});

test("an unknown transfer is kept while recent and dropped once its window has passed", async () => {
  const recent = makeCtx();
  recent.ls.tz_tron_pending = JSON.stringify({ txid: TXID, to: TO, amt: "1", sym: "USDT", time: Date.now() });
  recent.ctx.tronCheckRows();
  await flush();
  assert.ok(recent.ls.tz_tron_pending, "kept while recent");

  const old = makeCtx();
  old.ls.tz_tron_pending = JSON.stringify({ txid: TXID, to: TO, amt: "1", sym: "USDT", time: Date.now() - 11 * 60 * 1000 });
  old.ctx.tronCheckRows();
  await flush();
  assert.equal(old.ls.tz_tron_pending, undefined, "dropped after the window");
  assert.equal(old.store.txs.length, 0);
});

test("a confirmed failure on the network marks the row failed", async () => {
  const { ctx, store } = makeCtx({ txinfo: { known: true, confirmed: true, failed: true } });
  store.txs = [{ type: "out", hash: TXID, net: "tron", st: "pending", amt: "1", symbol: "USDT" }];
  ctx.tronCheckRows();
  await flush();
  assert.equal(store.txs[0].st, "fail");
});

/* ---- TRX (native) send ---- */

function fakeDoc() {
  const els = {};
  return { getElementById(id) { return els[id] || (els[id] = { value: "", textContent: "", onclick: null, innerHTML: "" }); } };
}

test("a TRX send builds a native transfer, approves it with no contract, and broadcasts it", async () => {
  const { ctx, log, store } = makeCtx();
  const seen = [];
  const orig = ctx.CPW.tronApprove;
  ctx.CPW.tronApprove = (d) => { seen.push(d.contract); orig(d); };
  ctx.tronPinStep({ native: true, contract: "", sym: "TRX", dec: 6, to: TO, amount: "1000000", amountTxt: "1" });
  await flush();
  assert.ok(log.includes("api:nativebuild"));
  assert.ok(!log.includes("api:tokenbuild"));
  assert.deepEqual(seen, [""]);
  assert.ok(log.includes("api:broadcast@pending=yes"));
  assert.equal(store.txs[0].symbol, "TRX");
  assert.equal(store.txs[0].amt, "1");
});

test("TRX: the form keeps 1 TRX back for the fee, and the amount is checked before review", async () => {
  const { ctx } = makeCtx();
  const doc = fakeDoc();
  const sheets = [];
  ctx.document = doc;
  ctx.sheet = (h) => sheets.push(h);
  ctx.tronSendSheet("native");
  doc.getElementById("trTo").value = TO;
  doc.getElementById("trAmt").value = "99.5";
  doc.getElementById("trGo").onclick();
  assert.equal(doc.getElementById("trE2").textContent, "trNativeLow");
  assert.equal(sheets.length, 1, "no review yet");
  doc.getElementById("trAmt").value = "99";
  doc.getElementById("trGo").onclick();
  assert.equal(doc.getElementById("trE2").textContent, "");
  assert.equal(sheets.length, 2, "review opened");
});
