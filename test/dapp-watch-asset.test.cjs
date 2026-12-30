// dApp token and chain requests: wallet_watchAsset (confirm, chain's own symbol, never a reserved name),
// wallet_addEthereumChain (only chains Tazvera has), and eth_sign stays off.
// Run: node --test test/dapp-watch-asset.test.cjs
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const TOK = "0x" + "a".repeat(40);

test("request shape: only ERC20 with a valid address", () => {
  const src = read("app/tokens/add-token.js").slice(read("app/tokens/add-token.js").indexOf("function watchAssetParse"));
  const ctx = { L: { en: {}, hi: {} }, S: { net: "bsc" } }; vm.createContext(ctx); vm.runInContext(src + ";this.watchAssetParse=watchAssetParse;", ctx);
  assert.equal(ctx.watchAssetParse({ type: "ERC20", options: { address: TOK } }).addr, TOK);
  assert.equal(ctx.watchAssetParse({ type: "ERC721", options: { address: TOK } }).err, -32602);
  assert.equal(ctx.watchAssetParse({ type: "ERC20", options: { address: "0x1234" } }).err, -32602);
  assert.equal(ctx.watchAssetParse(undefined).err, -32602);
});

function flowCtx({ chainSym, known = false, reserved = false, lookalike = false, notAToken = false }) {
  const src = read("app/tokens/add-token.js");
  const part = src.slice(src.indexOf("function watchAssetParse"));
  const store = {};
  const made = { sheet: null, closed: 0, ok: null, bad: null, saved: null, toasts: [] };
  const els = {};
  const ctx = {
    S: { net: "bsc" }, L: { en: {}, hi: {} },
    N: () => ({ name: "BNB Smart Chain", sym: "BNB", chainId: "0x38", rpc: "https://rpc" }),
    rpc: async (url, m, params) => {
      if (notAToken) return "0x";
      if (params[0].data === "0x95d89b41") return "0x" + "00".repeat(31) + "20" + "00".repeat(32); // placeholder, replaced below
      return "0x" + "00".repeat(31) + "12";
    },
    ethers: { AbiCoder: { defaultAbiCoder: () => ({ decode: () => [chainSym] }) } },
    TokenTrust: { lookalike: () => (lookalike ? { symbol: "USDT" } : null) },
    EXTRA_TOKEN_LIST: known ? { "0x38": [{ address: TOK }] } : { "0x38": [] },
    EXTRA_UNVERIFIED_LIST: { "0x38": [] },
    ls: (k, d) => (k in store ? store[k] : d),
    lss: (k, v) => { store[k] = v; made.saved = v },
    sheet: (h) => { made.sheet = h },
    closeSheet: () => { made.closed++ },
    toast: (m) => made.toasts.push(m),
    tzSheetHTML: (o) => o,
    tzEsc: (v) => String(v),
    t: (k) => k,
    document: { getElementById: (id) => (els[id] || (els[id] = { onclick: null })) },
    console,
  };
  // the symbol call returns the string-encoded symbol; the decimals call returns 18
  ctx.rpc = async (url, m, params) => {
    if (notAToken) return "0x";
    return params[0].data === "0x95d89b41" ? "0xsymbol" : "0x" + "00".repeat(31) + "12";
  };
  if (reserved) ctx.ethers.AbiCoder.defaultAbiCoder = () => ({ decode: () => ["BNB"] });
  vm.createContext(ctx);
  /* PR 577: the flow now decodes decimals and balances with the strict ABI readers from 02-core.js */
  const core = read("app/js/02-core.js");
  const helpers = core.slice(core.indexOf("function readErc20Uint256(v)"), core.indexOf("/* Tazvera wallet"));
  vm.runInContext(helpers + "\n" + part + ";this.watchAssetFlow=watchAssetFlow;", ctx);
  return { ctx, made, els, store };
}

test("an unknown token shows a confirmation and is added only after the user taps Add", async () => {
  const { ctx, made, els, store } = flowCtx({ chainSym: "MYT" });
  let ok = null; const bad = (c, m) => { made.bad = [c, m] };
  await ctx.watchAssetFlow([{ type: "ERC20", options: { address: TOK } }], (v) => { ok = v }, bad);
  assert.ok(made.sheet, "confirmation sheet is shown");
  assert.equal(ok, null, "nothing answered yet");
  assert.equal(store.customTokens, undefined, "nothing saved before the tap");
  els.waOk.onclick();
  assert.equal(ok, true);
  assert.equal(store.customTokens.length, 1);
  assert.equal(store.customTokens[0].symbol, "MYT", "symbol comes from the chain");
  assert.equal(store.customTokens[0].unv, true, "marked unverified");
  assert.equal(store.customTokens[0].addr, TOK);
});

test("Cancel answers 4001 and saves nothing", async () => {
  const { ctx, made, els, store } = flowCtx({ chainSym: "MYT" });
  let bad = null;
  await ctx.watchAssetFlow([{ type: "ERC20", options: { address: TOK } }], () => {}, (c, m) => { bad = [c, m] });
  els.waNo.onclick();
  assert.deepEqual(bad, [4001, "User rejected the request"]);
  assert.equal(store.customTokens, undefined);
});

test("a reserved symbol (the chain's own coin name) is refused without a sheet", async () => {
  const { ctx, made } = flowCtx({ chainSym: "BNB", reserved: true });
  let bad = null;
  await ctx.watchAssetFlow([{ type: "ERC20", options: { address: TOK } }], () => {}, (c, m) => { bad = [c, m] });
  assert.equal(bad[0], -32602);
  assert.equal(made.sheet, null);
});

test("an address that is not a token is refused", async () => {
  const { ctx, made } = flowCtx({ chainSym: "X", notAToken: true });
  let bad = null;
  await ctx.watchAssetFlow([{ type: "ERC20", options: { address: TOK } }], () => {}, (c, m) => { bad = [c, m] });
  assert.equal(bad[0], -32602);
  assert.equal(made.sheet, null);
});

test("a token already in the list answers true with no sheet", async () => {
  const { ctx, made } = flowCtx({ chainSym: "MYT", known: true });
  let ok = null;
  await ctx.watchAssetFlow([{ type: "ERC20", options: { address: TOK } }], (v) => { ok = v }, () => {});
  assert.equal(ok, true);
  assert.equal(made.sheet, null);
});

test("wiring: both dApp paths route the two methods; eth_sign stays off", () => {
  const conn = read("app/walletconnect/connect.js"), br = read("app/walletconnect/bridge.js");
  assert.match(conn, /m === "wallet_addEthereumChain"\) return wcSwitchChain/);
  assert.match(conn, /m === "wallet_watchAsset"\) return watchAssetFlow/);
  assert.match(conn, /"wallet_addEthereumChain","wallet_watchAsset"/);
  assert.match(br, /m === "wallet_addEthereumChain"/);
  assert.match(br, /m === "wallet_watchAsset"/);
  for (const src of [conn, br]) {
    assert.doesNotMatch(src, /m === "eth_sign"/, "eth_sign has no handler");
    assert.doesNotMatch(src, /"eth_sign"\s*[,\]]/, "eth_sign is not in a method list");
  }
});

test("both languages have the sheet texts", () => {
  const src = read("app/tokens/add-token.js");
  for (const k of ["waTitle", "waUnv", "waSym", "waNet", "waAddr", "waAdd", "waCancel"]) {
    assert.match(src, new RegExp("L\\.en,\\{[^}]*" + k + ":"), "en " + k);
    assert.match(src, new RegExp("L\\.hi,\\{[^}]*" + k + ":"), "hi " + k);
  }
});
