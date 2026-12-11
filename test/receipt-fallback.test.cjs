/* A receipt missing on the main RPC is asked on the backup RPC too. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const src = fs.readFileSync(path.join(__dirname, "../app/js/22-wallets-help-backup.js"), "utf8");
const line = src.split("\n").find(l => l.startsWith("async function receipt("));
assert.ok(line, "receipt() not found");

function run(responses) {
  const calls = [];
  const ctx = {
    NETS: { x: { rpc: "https://main", alt: ["https://backup"] } },
    rpc: async (url) => { calls.push(url); const r = responses[url]; if (r instanceof Error) throw r; return r; },
    calls,
  };
  vm.createContext(ctx);
  vm.runInContext(line + "\nthis.receipt=receipt;", ctx);
  return ctx.receipt("x", "0xabc").then(v => ({ v, calls }));
}

test("main RPC has the receipt: no backup call", async () => {
  const { v, calls } = await run({ "https://main": { status: "0x1" } });
  assert.equal(v, "ok"); assert.deepEqual(calls, ["https://main"]);
});

test("main RPC has no receipt: backup RPC answers", async () => {
  const { v, calls } = await run({ "https://main": null, "https://backup": { status: "0x0" } });
  assert.equal(v, "fail"); assert.deepEqual(calls, ["https://main", "https://backup"]);
});

test("main RPC errors: backup RPC still asked", async () => {
  const { v } = await run({ "https://main": new Error("down"), "https://backup": { status: "0x1" } });
  assert.equal(v, "ok");
});

test("nobody has it: null (still pending)", async () => {
  const { v } = await run({ "https://main": null, "https://backup": null });
  assert.equal(v, null);
});
