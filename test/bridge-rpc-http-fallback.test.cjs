/* Tazvera wallet: transient HTTP failures on an EVM RPC should fail over to the next configured node. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const bridgeSrc = fs.readFileSync(path.join(__dirname, "..", "app/walletconnect/bridge.js"), "utf8");
const SITE = "example-dapp.test";
const ADDR = "0x2222222222222222222222222222222222222222";

function setup(responses) {
  const calls = [];
  const out = [];
  const win = { tazWalletNative: { postMessage: s => out.push(JSON.parse(s)) } };
  const ctx = vm.createContext({
    window: win, L: { en: {}, hi: {} }, t: k => k, console,
    setTimeout, clearTimeout, AbortController,
    fetch: async (url, init) => {
      calls.push({ url, body: JSON.parse(init.body) });
      const next = responses.shift();
      if (next instanceof Error) throw next;
      return next;
    },
    sessionStorage: { getItem: k => k === "tz_dapp_sites" ? JSON.stringify([SITE]) : null, setItem() {} },
    CPW: { has: () => true, unlocked: () => true, address: () => ADDR, chainHex: () => "0x38" },
    NetworkRegistry: { resolve: () => ({ rpcs: ["https://rpc-primary.test", "https://rpc-backup.test"] }) }
  });
  vm.runInContext(bridgeSrc, ctx);
  return { bridge: win.tazBridgeFromNative, calls, out };
}
const response = (status, body) => ({ ok: status >= 200 && status < 300, status, json: async () => body });
const runRead = async (s) => {
  s.bridge(SITE, "rpc-1", JSON.stringify({ method: "eth_getCode", params: [ADDR, "latest"] }));
  await new Promise(resolve => setTimeout(resolve, 25));
};

test("HTTP 429 rate limit retries the next configured RPC", async () => {
  const s = setup([response(429, {}), response(200, { jsonrpc: "2.0", id: 1, result: "0x6000" })]);
  await runRead(s);
  assert.deepEqual(s.calls.map(x => x.url), ["https://rpc-primary.test", "https://rpc-backup.test"]);
  assert.deepEqual(s.out, [{ id: "rpc-1", out: { result: "0x6000" } }]);
});

test("HTTP 5xx server failure retries the next configured RPC", async () => {
  const s = setup([response(503, {}), response(200, { jsonrpc: "2.0", id: 1, result: "0x6000" })]);
  await runRead(s);
  assert.deepEqual(s.calls.map(x => x.url), ["https://rpc-primary.test", "https://rpc-backup.test"]);
  assert.deepEqual(s.out, [{ id: "rpc-1", out: { result: "0x6000" } }]);
});

test("JSON-RPC application errors are returned without retrying another node", async () => {
  const s = setup([response(200, { jsonrpc: "2.0", id: 1, error: { code: -32000, message: "invalid params" } }), response(200, { result: "0x6000" })]);
  await runRead(s);
  assert.equal(s.calls.length, 1);
  assert.deepEqual(s.out, [{ id: "rpc-1", out: { error: { code: -32000, message: "invalid params" } } }]);
});

test("HTTP 400 with a JSON-RPC error keeps that error and does not retry", async () => {
  const s = setup([response(400, { jsonrpc: "2.0", id: 1, error: { code: -32602, message: "bad params" } }), response(200, { result: "0x6000" })]);
  await runRead(s);
  assert.equal(s.calls.length, 1);
  assert.deepEqual(s.out, [{ id: "rpc-1", out: { error: { code: -32602, message: "bad params" } } }]);
});

test("HTTP 400 with a non-JSON body fails over to the next configured RPC", async () => {
  const bad = { ok: false, status: 400, json: async () => { throw new SyntaxError("not json"); } };
  const s = setup([bad, response(200, { jsonrpc: "2.0", id: 1, result: "0x6000" })]);
  await runRead(s);
  assert.deepEqual(s.calls.map(x => x.url), ["https://rpc-primary.test", "https://rpc-backup.test"]);
  assert.deepEqual(s.out, [{ id: "rpc-1", out: { result: "0x6000" } }]);
});
