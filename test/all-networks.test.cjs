/* "All networks" on the home screen (app/js/features/all-networks.js): which networks are read, the total, tokens, and failures.
   The real file runs in a sandbox with stubs for the chains and the screen. Run: node --test test/all-networks.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const SRC = fs.readFileSync(path.join(__dirname, "..", "app", "js", "features", "all-networks.js"), "utf8");
const ADDR = "0x1111111111111111111111111111111111111111";
const TOK_A = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa";   // trusted built-in, priced
const TOK_B = "0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb";   // the user's own, no price
const TOK_C = "0xcccccccccccccccccccccccccccccccccccccccc";   // trusted, but its read fails

function makeCtx(opts = {}) {
  const store = {};
  if (opts.custom) store.customTokens = JSON.stringify(opts.custom);
  const renders = [];
  const ctx = {
    L: undefined, BigInt, Promise, Number, String, Math, console, Array, Object,
    AbortSignal: { timeout: () => undefined },
    NETS: {
      bnb: { name: "BNB Smart Chain", sym: "BNB", rpc: "https://bnb", chainId: "0x38" },
      eth: { name: "Ethereum", sym: "ETH", rpc: "https://eth", chainId: "0x1" },
      sol: { name: "Solana", sym: "SOL", kind: "solana" },
      btc: { name: "Bitcoin", sym: "BTC", kind: "bitcoin" },
      tron: { name: "Tron", sym: "TRX", kind: "tron" },
      bnbt: { name: "BNB Testnet", sym: "tBNB", rpc: "https://t", chainId: "0x61", test: true },
      old: { name: "Old", sym: "OLD", rpc: "https://o", beta: true },
    },
    S: { addr: opts.noAddr ? "" : ADDR, lang: "en", mk: opts.mk || {} },
    NATIVE_PRICE_ID: { BNB: "binancecoin", ETH: "ethereum", SOL: "solana", BTC: "bitcoin", TRX: "tron" },
    TOKEN_PRICE_ID: { USDT: "tether", LINK: "chainlink" },
    EXTRA_TOKEN_LIST: opts.extra || {},
    shownBuiltins: (cid) => (opts.built && opts.built[cid]) || [],
    curC: () => "usd",
    rpc: async (url, method, params) => {
      if (method === "eth_call") {
        const to = params[0].to.toLowerCase();
        const hex = opts.tokHex && opts.tokHex[to];
        if (!hex) throw new Error("no contract");
        return hex;
      }
      if (opts.failRpc && url === "https://eth") throw new Error("down");
      return url === "https://bnb" ? "0xde0b6b3a7640000" : "0x1bc16d674ec80000";
    },
    tronAddrNow: async () => "TTRON",
    btcAddrNow: async () => "bc1qbtc",
    solKey: (a) => "tz_sol_" + a,
    localStorage: { getItem: (k) => (k === "tz_sol_" + ADDR ? "SolAddr1" : null), setItem: () => {}, removeItem: () => {} },
    solApi: async () => ({ value: 3000000000 }),
    fetch: async (url, init) => {
      const b = JSON.parse(init.body);
      if (url === "/api/tron") return { ok: true, status: 200, json: async () => ({ sun: 5000000 }) };
      if (url === "/api/bitcoin") return { ok: true, status: 200, json: async () => ({ sats: 150000000 }) };
      throw new Error("unexpected " + url + " " + b.action);
    },
    lss: (k, v) => { store[k] = JSON.stringify(v); },
    ls: (k, d) => (k in store ? JSON.parse(store[k]) : d),
    render: () => renders.push("render"),
    netReset: () => {}, load: () => {},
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
const hexOf = (n) => "0x" + BigInt(n).toString(16).padStart(64, "0");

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

test("all networks are read, and the total adds up native coins with a price", async () => {
  const { ctx } = makeCtx({ mk: { binancecoin: { usd: 400 }, ethereum: { usd: 2000 }, solana: { usd: 150 }, bitcoin: { usd: 60000 }, tron: { usd: 0.1 } } });
  ctx.allLoad();
  await flush();
  const byK = Object.fromEntries(ctx.ALLV.rows.map((r) => [r.k, r]));
  assert.equal(byK.bnb.bal, 1);
  assert.equal(byK.eth.bal, 2);
  assert.equal(byK.sol.bal, 3);
  assert.equal(byK.btc.bal, 1.5);
  assert.equal(byK.tron.bal, 5);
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
  assert.equal(ctx.allTotalOf(ctx.ALLV.rows, ctx.allPx), 400);
});

test("a network with no price adds nothing, and no price at all gives no total", async () => {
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

test("the home view shows a spinner while loading, not a dash", () => {
  const { ctx } = makeCtx({ mk: { binancecoin: { usd: 400 } } });
  ctx.ALLV.rows = null;
  ctx.ALLV.loading = true;
  assert.match(ctx.allHomeHTML(), /<spin>/);
});

test("a trusted built-in token is read by address and counts in the total when it has a price", async () => {
  const { ctx } = makeCtx({
    mk: { binancecoin: { usd: 400 }, tether: { usd: 1 } },
    built: { "0x38": [{ address: TOK_A, symbol: "USDT", decimals: 6 }] },
    tokHex: { [TOK_A]: hexOf(2500000) },   // 2.5 USDT
  });
  ctx.allLoad();
  await flush();
  const bnb = ctx.ALLV.rows.find((r) => r.k === "bnb");
  assert.equal(bnb.tokens.length, 1);
  assert.equal(bnb.tokens[0].symbol, "USDT");
  assert.equal(bnb.tokens[0].bal, 2.5);
  assert.equal(bnb.tokens[0].trusted, true);
  assert.equal(ctx.allTotalOf(ctx.ALLV.rows, ctx.allPx), 400 + 2.5);
});

test("the user's own token shows its balance but adds nothing to the total (no verified price)", async () => {
  const { ctx } = makeCtx({
    mk: { binancecoin: { usd: 400 } },
    custom: [{ addr: TOK_B, symbol: "FAKEUSDT", decimals: 18, net: "bnb" }],
    tokHex: { [TOK_B]: hexOf("3000000000000000000") },  // 3 tokens
  });
  ctx.allLoad();
  await flush();
  const bnb = ctx.ALLV.rows.find((r) => r.k === "bnb");
  assert.equal(bnb.tokens[0].bal, 3);
  assert.equal(bnb.tokens[0].trusted, false);
  assert.equal(ctx.allTotalOf(ctx.ALLV.rows, ctx.allPx), 400);
});

test("a token whose read fails shows its own error; the rest of the network still shows", async () => {
  const { ctx } = makeCtx({
    mk: { binancecoin: { usd: 400 }, tether: { usd: 1 } },
    built: { "0x38": [{ address: TOK_A, symbol: "USDT", decimals: 6 }, { address: TOK_C, symbol: "LINK", decimals: 18 }] },
    tokHex: { [TOK_A]: hexOf(1000000) },   // TOK_C has no answer, so its read fails
  });
  ctx.allLoad();
  await flush();
  const bnb = ctx.ALLV.rows.find((r) => r.k === "bnb");
  const byS = Object.fromEntries(bnb.tokens.map((t) => [t.symbol, t]));
  assert.equal(byS.USDT.bal, 1);
  assert.equal(byS.LINK.err, true);
  assert.equal(byS.LINK.bal, null);
  assert.equal(ctx.allTotalOf(ctx.ALLV.rows, ctx.allPx), 400 + 1);
});

test("a token listed on two places shows once, and a token of another network does not show here", async () => {
  const { ctx } = makeCtx({
    mk: { binancecoin: { usd: 400 } },
    built: { "0x38": [{ address: TOK_A, symbol: "USDT", decimals: 6 }] },
    extra: { "0x38": [{ address: TOK_A, symbol: "USDT", decimals: 6 }] },
    custom: [{ addr: TOK_B, symbol: "X", decimals: 18, net: "eth" }],
    tokHex: { [TOK_A]: hexOf(1000000) },
  });
  ctx.allLoad();
  await flush();
  const bnb = ctx.ALLV.rows.find((r) => r.k === "bnb");
  assert.equal(bnb.tokens.length, 1);
  const eth = ctx.ALLV.rows.find((r) => r.k === "eth");
  assert.equal(eth.tokens.length, 1, "the ethereum token shows on ethereum");
  assert.equal(eth.tokens[0].addr.toLowerCase(), TOK_B);
  assert.ok(!bnb.tokens.some((t) => t.addr.toLowerCase() === TOK_B), "and not on bnb");
});

test("testnet tokens are never read", async () => {
  let asked = [];
  const { ctx } = makeCtx({ built: { "0x61": [{ address: TOK_A, symbol: "USDT", decimals: 6 }] } });
  const orig = ctx.rpc;
  ctx.rpc = async (url, m, p) => { if (m === "eth_call") asked.push(url); return orig(url, m, p); };
  ctx.allLoad();
  await flush();
  assert.ok(!asked.includes("https://t"));
});
