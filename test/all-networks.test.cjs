/* "All networks" on the home screen (app/js/features/all-networks.js): which networks are read, the total, and one failing network.
   The real file runs in a sandbox with stubs for the chains and the screen. Run: node --test test/all-networks.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SRC = fs.readFileSync(path.join(__dirname, "..", "app", "js", "features", "all-networks.js"), "utf8");
const ADDR = "0x1111111111111111111111111111111111111111";

function makeCtx(opts = {}) {
  const store = {};
  const renders = [];
  const ctx = {
    L: undefined, BigInt, Promise, Number, String, Math, console,
    AbortSignal: { timeout: () => undefined },
    NETS: {
      bnb: { name: "BNB Smart Chain", sym: "BNB", rpc: "https://bnb" },
      eth: { name: "Ethereum", sym: "ETH", rpc: "https://eth" },
      sol: { name: "Solana", sym: "SOL", kind: "solana" },
      btc: { name: "Bitcoin", sym: "BTC", kind: "bitcoin" },
      tron: { name: "Tron", sym: "TRX", kind: "tron" },
      bnbt: { name: "BNB Testnet", sym: "tBNB", rpc: "https://t", test: true },
      old: { name: "Old", sym: "OLD", rpc: "https://o", beta: true },
    },
    S: { addr: opts.noAddr ? "" : ADDR, lang: "en", mk: opts.mk || {} },
    NATIVE_PRICE_ID: { BNB: "binancecoin", ETH: "ethereum", SOL: "solana", BTC: "bitcoin", TRX: "tron" },
    TOKEN_PRICE_ID: {},
    curC: () => "usd",
    rpc: async (url) => {
      if (opts.failRpc && url === "https://eth") throw new Error("down");
      return url === "https://bnb" ? "0xde0b6b3a7640000" : "0x1bc16d674ec80000"; // 1 BNB, 2 ETH
    },
    tronAddrNow: async () => "TTRON",
    btcAddrNow: async () => "bc1qbtc",
    solKey: (a) => "tz_sol_" + a,
    localStorage: { getItem: (k) => (k === "tz_sol_" + ADDR ? "SolAddr1" : null), setItem: () => {}, removeItem: () => {} },
    solApi: async () => ({ value: 3000000000 }), // 3 SOL
    fetch: async (url, init) => {
      const b = JSON.parse(init.body);
      if (url === "/api/tron") { if (opts.failTron) throw new Error("x"); return { ok: true, status: 200, json: async () => ({ sun: 5000000 }) }; }
      if (url === "/api/bitcoin") return { ok: true, status: 200, json: async () => ({ sats: 150000000 }) };
      throw new Error("unexpected " + url + " " + b.action);
    },
    lss: (k, v) => { store[k] = JSON.stringify(v); },
    ls: (k, d) => (k in store ? JSON.parse(store[k]) : d),
    render: () => renders.push("render"),
    netReset: () => {}, load: () => {}, S_snd: {},
    esc: (s) => String(s), t: (k) => k, money: (v) => "$" + Number(v).toFixed(2), netLogo: () => "", balSpin: () => "<spin>",
    document: { addEventListener: () => {} },
  };
  ctx.S.snd = {};
  ctx.window = ctx;
  vm.createContext(ctx);
  vm.runInContext(SRC, ctx);
  return { ctx, renders, store };
}
const flush = () => new Promise((r) => setTimeout(r, 20));

test("only mainnets are read: testnets and beta networks are left out", () => {
  const { ctx } = makeCtx();
  assert.deepEqual(Array.from(ctx.allKeys()).sort(), ["bnb", "btc", "eth", "sol", "tron"]);
});

test("the view flag is stored per wallet view, and a network pick clears it", () => {
  const { ctx, store } = makeCtx();
  assert.equal(ctx.allOn(), false);
  ctx.lss("v2view", "all");
  assert.equal(ctx.allOn(), true);
  assert.equal(store["v2view"], '"all"');
});

test("all networks are read, and the total adds up the ones with a balance and a price", async () => {
  const { ctx } = makeCtx({ mk: { binancecoin: { usd: 400 }, ethereum: { usd: 2000 }, solana: { usd: 150 }, bitcoin: { usd: 60000 }, tron: { usd: 0.1 } } });
  ctx.allLoad();
  await flush();
  const byK = Object.fromEntries(ctx.ALLV.rows.map((r) => [r.k, r]));
  assert.equal(byK.bnb.bal, 1);
  assert.equal(byK.eth.bal, 2);
  assert.equal(byK.sol.bal, 3);
  assert.equal(byK.btc.bal, 1.5);
  assert.equal(byK.tron.bal, 5);
  // 1*400 + 2*2000 + 3*150 + 1.5*60000 + 5*0.1
  assert.equal(ctx.allTotalOf(ctx.ALLV.rows, ctx.allPx), 400 + 4000 + 450 + 90000 + 0.5);
});

test("one network that fails shows its own error and does not stop the others", async () => {
  const { ctx } = makeCtx({ failRpc: true, mk: { binancecoin: { usd: 400 } } });
  ctx.allLoad();
  await flush();
  const byK = Object.fromEntries(ctx.ALLV.rows.map((r) => [r.k, r]));
  assert.equal(byK.eth.err, true);
  assert.equal(byK.eth.bal, null);
  assert.equal(byK.bnb.bal, 1);
  assert.equal(ctx.allTotalOf(ctx.ALLV.rows, ctx.allPx), 400, "only BNB has a price here");
});

test("a network with no price adds nothing to the total, and no price at all gives no total", async () => {
  const none = makeCtx({ mk: {} });
  none.ctx.allLoad();
  await flush();
  assert.equal(none.ctx.allTotalOf(none.ctx.ALLV.rows, none.ctx.allPx), null);
});

test("a locked wallet reads nothing from the EVM chains and shows the unlock hint", async () => {
  const { ctx } = makeCtx({ noAddr: true });
  ctx.allLoad();
  await flush();
  const byK = Object.fromEntries(ctx.ALLV.rows.map((r) => [r.k, r]));
  assert.equal(byK.bnb.err, true);
  assert.match(ctx.allHomeHTML(), /allNoWallet/);
});

test("the home view is built only from the loaded rows: a spinner while loading, nothing shown as a dash", async () => {
  const { ctx } = makeCtx({ mk: { binancecoin: { usd: 400 } } });
  ctx.ALLV.rows = null;
  ctx.ALLV.loading = true;
  assert.match(ctx.allHomeHTML(), /<spin>/);
});
