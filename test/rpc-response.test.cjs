"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");

const parserPromise = import("../scripts/rpc-response.mjs");
async function parseRpcChainIdResponse(response) {
  const { parseRpcChainIdResponse: parse } = await parserPromise;
  return parse(response);
}

function response(body, options = {}) {
  return {
    ok: options.ok ?? true,
    status: options.status ?? 200,
    json: async () => body
  };
}

test("accepts a well-formed Ethereum mainnet chainId response", async () => {
  assert.equal(await parseRpcChainIdResponse(response({ jsonrpc: "2.0", id: 1, result: "0x1" })), 1);
});

test("accepts a well-formed Shardeum chainId response", async () => {
  assert.equal(await parseRpcChainIdResponse(response({ jsonrpc: "2.0", id: 1, result: "0x1fb6" })), 8118);
});

test("rejects non-success HTTP responses before parsing JSON", async () => {
  await assert.rejects(parseRpcChainIdResponse(response({ jsonrpc: "2.0", id: 1, result: "0x1" }, { ok: false, status: 503 })), /HTTP 503/);
});

test("rejects invalid JSON", async () => {
  await assert.rejects(parseRpcChainIdResponse({ ok: true, status: 200, json: async () => { throw new Error("bad json"); } }), /invalid JSON response/);
});

test("rejects a missing or non-object JSON-RPC body", async () => {
  for (const body of [null, [], "0x1", 1]) {
    await assert.rejects(parseRpcChainIdResponse(response(body)));
  }
});

test("rejects wrong JSON-RPC version and mismatched response id", async () => {
  await assert.rejects(parseRpcChainIdResponse(response({ jsonrpc: "1.0", id: 1, result: "0x1" })), /envelope/);
  await assert.rejects(parseRpcChainIdResponse(response({ jsonrpc: "2.0", id: "1", result: "0x1" })), /envelope/);
  await assert.rejects(parseRpcChainIdResponse(response({ jsonrpc: "2.0", id: 2, result: "0x1" })), /envelope/);
});

test("rejects JSON-RPC error objects even when a result is also present", async () => {
  await assert.rejects(parseRpcChainIdResponse(response({ jsonrpc: "2.0", id: 1, result: "0x1", error: { code: -32000, message: "bad" } })), /envelope/);
});

test("rejects malformed and non-canonical chainId quantities", async () => {
  for (const result of ["1", "0x", "0x01", "0x1garbage", "0x-1", " 0x1", null, 1]) {
    await assert.rejects(parseRpcChainIdResponse(response({ jsonrpc: "2.0", id: 1, result })));
  }
});

test("rejects chain IDs that cannot be represented safely by the candidate list", async () => {
  await assert.rejects(parseRpcChainIdResponse(response({ jsonrpc: "2.0", id: 1, result: "0x20000000000000" })), /safe integer/);
});
