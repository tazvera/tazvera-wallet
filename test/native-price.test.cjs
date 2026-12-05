/* Every main network's native coin needs a market id, so its balance card shows an amount. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const core = fs.readFileSync(path.join(ROOT, "app/js/02-core.js"), "utf8");
const netsSrc = fs.readFileSync(path.join(ROOT, "app/browser/networks/networks.js"), "utf8");
const market = fs.readFileSync(path.join(ROOT, "api/market.js"), "utf8");

const mapLine = core.split("\n").find(l => l.startsWith("var NATIVE_PRICE_ID="));
const ctx = {};
vm.createContext(ctx);
vm.runInContext(mapLine + ";this.NATIVE_PRICE_ID=NATIVE_PRICE_ID;", ctx);
const MAP = ctx.NATIVE_PRICE_ID;

const coinBlock = market.slice(market.indexOf("const COINS = ["), market.indexOf("];", market.indexOf("const COINS = [")));
const MARKET_IDS = [...coinBlock.matchAll(/id: "([^"]+)"/g)].map(m => m[1]);

/* the networks table: symbol, and whether the network is a test network */
const netCtx = {};
vm.createContext(netCtx);
vm.runInContext(netsSrc + ";this.NETS=NETS;", netCtx);
const NETS = netCtx.NETS;

test("every main network's native coin has a market id (except the known gap)", () => {
  const missing = [];
  for (const [key, n] of Object.entries(NETS)) {
    if (n.test || n.sym === "SHM") continue;
    if (!MAP[n.sym]) missing.push(key + " (" + n.sym + ")");
  }
  assert.deepEqual(missing, []);
});

test("every id in NATIVE_PRICE_ID is listed in api/market.js COINS", () => {
  for (const [sym, id] of Object.entries(MAP)) {
    assert.ok(MARKET_IDS.includes(id), sym + " → " + id + " is not in api/market.js COINS");
  }
});

test("api/market.js: a coin with no exchange pair is priced from CoinGecko", () => {
  const { _shape } = require(path.join(ROOT, "api/market.js"));
  const cg = { "polygon-ecosystem-token": { inr: 20, usd: 0.25, inr_24h_change: 1.5, usd_24h_change: 1.2 } };
  const out = _shape([{}, {}, {}], cg, 83);
  assert.ok(out["polygon-ecosystem-token"], "POL price missing");
  assert.equal(out["polygon-ecosystem-token"].usd, 0.25);
  assert.equal(out["polygon-ecosystem-token"].inr, Math.round(0.25 * 83 * 100) / 100);
});
