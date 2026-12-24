/* Tron, step 1: the receive address and the TRX balance (api/tron.js, app/tron/, wallet.js tronAddress).
   Run with: node --test test/tron-address-balance.test.cjs */
"use strict";
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const root = path.join(__dirname, "..");
const guardPath = path.join(root, "lib", "guard.js");
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: { originOk: () => true, check: async () => true } };
const handler = require(path.join(root, "api", "tron.js"));

const ADDR = "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH"; // derived from the BIP39 test phrase, m/44'/195'/0'/0/0
let calls, realFetch, reply;

function fakeRes() {
  return { statusCode: 200, body: null, status(c) { this.statusCode = c; return this; }, json(b) { this.body = b; return this; } };
}
async function run(body, method = "POST") {
  const res = fakeRes();
  await handler({ method, body, headers: {} }, res);
  return res;
}

beforeEach(() => {
  calls = [];
  reply = { status: 200, json: { data: [{ address: ADDR, balance: 1234567 }], success: true } };
  realFetch = global.fetch;
  global.fetch = async (url, init) => { calls.push({ url: String(url), headers: (init && init.headers) || {} }); return { status: reply.status, ok: reply.status < 300, json: async () => reply.json }; };
});
afterEach(() => { global.fetch = realFetch; delete process.env.TRONGRID_API_KEY; });

test("GET is refused", async () => {
  assert.equal((await run(undefined, "GET")).statusCode, 405);
  assert.equal(calls.length, 0);
});

test("a Tron address gives the TRX balance in sun, read from TronGrid", async () => {
  const r = await run({ action: "balance", address: ADDR });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.body, { sun: "1234567" });
  assert.equal(calls.length, 1);
  assert.equal(calls[0].url, "https://api.trongrid.io/v1/accounts/" + ADDR);
});

test("an address with no account on chain has balance 0", async () => {
  reply = { status: 200, json: { data: [], success: true } };
  const r = await run({ address: ADDR });
  assert.deepEqual(r.body, { sun: "0" });
});

test("the API key goes in a header only when it is set on the server", async () => {
  await run({ address: ADDR });
  assert.equal(calls[0].headers["TRON-PRO-API-KEY"], undefined);
  process.env.TRONGRID_API_KEY = "test-key-not-real";
  await run({ address: ADDR });
  assert.equal(calls[1].headers["TRON-PRO-API-KEY"], "test-key-not-real");
});

test("a bad or non-Tron address is refused before any call", async () => {
  for (const bad of ["", "0x" + "1".repeat(40), "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu", "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH/../x", "T0000000000000000000000000000000000", "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdI"]) {
    const r = await run({ address: bad });
    assert.equal(r.statusCode, 400, "refused: " + bad);
  }
  assert.equal(calls.length, 0);
});

test("an upstream failure or a bad reply is 502, never a made-up balance", async () => {
  reply = { status: 500, json: {} };
  assert.equal((await run({ address: ADDR })).statusCode, 502);
  reply = { status: 200, json: { unexpected: true } };
  assert.equal((await run({ address: ADDR })).statusCode, 502);
  reply = { status: 200, json: { data: [{ balance: -5 }] } };
  assert.equal((await run({ address: ADDR })).statusCode, 502);
});

test("unknown actions are refused: this step has no sending", async () => {
  assert.equal((await run({ action: "broadcast", hex: "00" })).statusCode, 400);
  assert.equal((await run({ action: "send", address: ADDR })).statusCode, 400);
  assert.equal(calls.length, 0);
});

test("the Tron bundle and page are wired in: script, precache, network entry, receive and send sheet", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const net = fs.readFileSync(path.join(root, "app/browser/networks/networks.js"), "utf8");
  const core = fs.readFileSync(path.join(root, "app/js/02-core.js"), "utf8");
  const wallet = fs.readFileSync(path.join(root, "wallet.js"), "utf8");
  const page = fs.readFileSync(path.join(root, "app/tron/tron-wallet.js"), "utf8");
  const tronPage = html.indexOf('src="app/tron/tron-wallet.js"');
  assert.ok(tronPage > html.indexOf('src="app/bitcoin/btc-send.js"'), "the Tron page loads after the Bitcoin pages");
  assert.match(sw, /"\/app\/tron\/tron-wallet\.js"/, "precached");
  assert.match(net, /"tron":\{name:"Tron",kind:"tron",chainId:"tron",sym:"TRX",rpc:""/, "network entry with no EVM rpc");
  assert.match(core, /if\(n\.kind==="tron"\)\{tronHomeLoad\(\);return\}/);
  assert.match(core, /if\(n\.kind==="tron"\)return tronTokens\(\);/);
  assert.match(core, /TRX:"tron"\}/, "TRX price id");
  assert.match(wallet, /tronAddress:function\(\)\{inSync\(\);var b=window\.TAZVERA_TRON,s=solSeedHex\(\)/, "address from the seed, seed never returned");
  assert.doesNotMatch(page, /toFixed/, "no toFixed in the page");
  const solana = fs.readFileSync(path.join(root, "app/js/features/solana.js"), "utf8");
  assert.match(solana, /function solCurAddr\(\)\{if\(N\(\)\.kind==="bitcoin"\)return BTC_STATE\.addr\|\|"";if\(N\(\)\.kind==="tron"\)return TRON_STATE\.addr\|\|"";/, "the header, copy and share use the Tron address on Tron");
  assert.match(page, /tron-copy/);
  assert.match(page, /document\.addEventListener\("click"[\s\S]*\[data-tron-copy\]/, "copy button is found by the same attribute it is written with");
  assert.doesNotMatch(page, /tronSendSoon/, "the coming-soon text is gone: send is offered");
  assert.match(page, /function tronHomeLoad\(\)\{\s*\/\*[^*]*\*\/\s*if\(typeof loadMk==="function"\)loadMk\(\)/, "the TRX price is requested on home (load() returns early for Tron)");
});

test("Tron is kept out of the EVM-only tools and the dApp list", () => {
  const tools = fs.readFileSync(path.join(root, "app/js/21-tools.js"), "utf8");
  const dapps = fs.readFileSync(path.join(root, "app/browser/dapps/dapps.js"), "utf8");
  assert.match(tools, /n\.kind!=="tron"/, "gas scan skips Tron");
  assert.match(dapps, /n\.kind!=="tron"/, "dApp list skips Tron");
});

test("the network RPC check skips Tron (not an EVM chain)", () => {
  const chk = fs.readFileSync(path.join(root, "scripts/check-networks.mjs"), "utf8");
  assert.match(chk, /n\.kind === "tron"\) continue;/);
});

test("the Tron build is reproducible from the locked versions (CI rebuilds and compares)", () => {
  const wf = fs.readFileSync(path.join(root, ".github/workflows/tron-build.yml"), "utf8");
  assert.match(wf, /npm ci/);
  assert.match(wf, /sha256sum tron-build\/tazvera-tron\.js/);
  assert.match(wf, /node tron-build\/test-vector\.cjs/);
});
