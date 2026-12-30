// The fee estimate asks for the gas price and the gas limit at the same time, not one after the other.
// Run: node --test test/fee-estimate-parallel.test.cjs
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/10-send.js"), "utf8");

test("both RPC calls start before either one finishes", async () => {
  const start = src.indexOf("async function estFee(){");
  assert.ok(start >= 0, "estFee exists");
  const next = src.indexOf("\nfunction ", start + 10);
  const nextAsync = src.indexOf("\nasync function ", start + 10);
  const ends = [next, nextAsync].filter((i) => i > 0);
  const body = src.slice(start, Math.min(...ends));
  const calls = [];
  let finishGp, finishGas;
  const ctx = {
    console, BigInt, Number, Date, Promise, Error, String, Math, JSON,
    S: { snd: { to: "", amt: "0" } },
    N: () => ({ rpc: "https://rpc", kind: "evm" }),
    curTok: () => ({ id: "native", dec: 18 }),
    rpc: (url, method) => {
      calls.push(method);
      return new Promise((res) => { if (method === "eth_gasPrice") finishGp = () => res("0x3b9aca00"); else finishGas = () => res("0x5208"); });
    },
    amtWei: () => 0n, tokDec: () => 18,
    EvmAdapter: { estimateTx: () => ({}) },
    toast() {}, render() {}, notify() {},
  };
  vm.createContext(ctx);
  vm.runInContext(body + "\n;this.estFee=estFee;", ctx);
  const p = ctx.estFee();
  // both requests are already out before any answer comes back
  await new Promise((r) => setTimeout(r, 0));
  assert.deepEqual(calls.sort(), ["eth_estimateGas", "eth_gasPrice"]);
  finishGas(); finishGp();
  await p.catch(() => {});
});

test("the estimate code keeps the same-request check and the no-guess rule", () => {
  assert.match(src, /if\(fq!==S\.snd\.feeSeq\)return;/);
  assert.match(src, /if\(gas==null\)throw new Error\("fee estimate failed"\);/);
});
