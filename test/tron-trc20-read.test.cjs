/* Tron, TRC-20 step 1: read a token from the chain (symbol, name, decimals) and its balance; add it by address.
   Run with: node --test test/tron-trc20-read.test.cjs */
"use strict";
const { test, beforeEach, afterEach } = require("node:test");
const assert = require("node:assert/strict");
const path = require("node:path");
const fs = require("node:fs");

const root = path.join(__dirname, "..");
const guardPath = path.join(root, "lib", "guard.js");
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: { originOk: () => true, check: async () => true } };
const handler = require(path.join(root, "api", "tron.js"));

const USDT = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const HOLDER = "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH";
let calls, realFetch, answers;

/* ABI encodings the way a token returns them */
const str = (s) => { const hex = Buffer.from(s).toString("hex"); return "0".repeat(62) + "20" + ("0".repeat(62) + s.length.toString(16).padStart(2, "0")) + hex.padEnd(64, "0"); };
const uint = (n) => n.toString(16).padStart(64, "0");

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
  answers = {
    "symbol()": { result: { result: true }, constant_result: [str("USDT")] },
    "name()": { result: { result: true }, constant_result: [str("Tether USD")] },
    "decimals()": { result: { result: true }, constant_result: [uint(6)] },
    "balanceOf(address)": { result: { result: true }, constant_result: [uint(1234567890n)] },
  };
  realFetch = global.fetch;
  global.fetch = async (url, init) => {
    calls.push({ url: String(url), body: init && init.body ? JSON.parse(init.body) : null });
    const b = init && init.body ? JSON.parse(init.body) : {};
    const a = answers[b.function_selector];
    if (a === "upstream") return { ok: false, status: 500, json: async () => ({}) };
    if (!a) return { ok: true, status: 200, json: async () => ({ result: { result: false }, constant_result: [] }) };
    return { ok: true, status: 200, json: async () => a };
  };
});
afterEach(() => { global.fetch = realFetch; });

test("a TRC-20 contract is read from the chain: symbol, name and decimals", async () => {
  const r = await run({ action: "tokeninfo", contract: USDT });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.body, { symbol: "USDT", name: "Tether USD", decimals: 6 });
  assert.equal(calls.length, 3);
  assert.ok(calls.every((c) => c.url === "https://api.trongrid.io/wallet/triggerconstantcontract"));
  assert.equal(calls[0].body.contract_address, USDT);
  assert.equal(calls[0].body.visible, true);
});

test("a contract that cannot be read is 'unreadable' (422), not added", async () => {
  delete answers["decimals()"];
  assert.equal((await run({ action: "tokeninfo", contract: USDT })).statusCode, 422);
  answers["decimals()"] = { result: { result: true }, constant_result: [uint(40)] };
  assert.equal((await run({ action: "tokeninfo", contract: USDT })).statusCode, 422, "decimals above 36 refused");
});

test("a symbol that is not plain text is refused", async () => {
  answers["symbol()"] = { result: { result: true }, constant_result: [str("<img src=x>")] };
  assert.equal((await run({ action: "tokeninfo", contract: USDT })).statusCode, 422);
});

test("a bad contract address is refused before any call", async () => {
  for (const bad of ["", "0x" + "1".repeat(40), "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6x", "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj"]) {
    assert.equal((await run({ action: "tokeninfo", contract: bad })).statusCode, 400, "refused: " + bad);
  }
  assert.equal(calls.length, 0);
});

test("the balance of one TRC-20 for one address is the raw amount (no rounding)", async () => {
  const r = await run({ action: "tokenbalance", address: HOLDER, contract: USDT });
  assert.equal(r.statusCode, 200);
  assert.deepEqual(r.body, { raw: "1234567890" });
  assert.equal(calls[0].body.function_selector, "balanceOf(address)");
  assert.equal(calls[0].body.parameter.length, 64, "one padded address word");
  assert.equal(calls[0].body.parameter, "0".repeat(24) + "c8599111f29c1e1e061265b4af93ea1f274ad78a", "the holder address, zero-padded to 32 bytes");
});

test("an upstream failure is 502, never a made-up number", async () => {
  answers["balanceOf(address)"] = "upstream";
  assert.equal((await run({ action: "tokenbalance", address: HOLDER, contract: USDT })).statusCode, 502);
});

test("the address checksum is checked on the server too", async () => {
  const r = await run({ action: "tokenbalance", address: "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdI", contract: USDT });
  assert.equal(r.statusCode, 400);
  assert.equal(calls.length, 0);
});

test("the app reads only its own network's tokens and refuses the native symbol and duplicates", () => {
  const tron = fs.readFileSync(path.join(root, "app/tron/tron-tokens.js"), "utf8");
  assert.match(tron, /x\.net==="tron"/, "tokens of other networks never show here");
  assert.match(tron, /sym\.toUpperCase\(\)==="TRX"/, "a token named TRX is refused");
  assert.match(tron, /tronCustoms\(\)\.some\(function\(x\)\{return x\.addr\.toLowerCase\(\)===a\.toLowerCase\(\)\}\)/, "a duplicate is refused, by address");
  assert.match(tron, /net:"tron"/, "the added token is stored on Tron only");
  assert.match(tron, /TRON_ADDR_RE=\/\^T\[1-9A-HJ-NP-Za-km-z\]\{33\}\$\//);
});

test("Tron wiring: the add button opens the Tron sheet, the page loads, and the home reads the tokens", () => {
  const html = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const boot = fs.readFileSync(path.join(root, "app/js/30-render-boot.js"), "utf8");
  const page = fs.readFileSync(path.join(root, "app/tron/tron-wallet.js"), "utf8");
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.ok(html.indexOf('src="app/tron/tron-tokens.js"') > html.indexOf('src="app/tron/tron-wallet.js"'));
  assert.match(sw, /"\/app\/tron\/tron-tokens\.js"/);
  assert.match(boot, /if\(d\.addtok\)\{if\(N\(\)\.kind==="bitcoin"\)\{toast\(t\("btcNoTokens"\)\);return\}if\(N\(\)\.kind==="tron"\)\{addTronTokenSheet\(\);return\}/);
  assert.match(page, /tronCustoms\(\)\.forEach/, "the home rows include the added tokens");
  assert.match(page, /action:"tokenbalance"/, "each token's balance is read");
  assert.doesNotMatch(page, /toFixed/);
});
