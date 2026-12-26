/* EVM chain adapter (phase 2): same encoding as the send screen, behaviour unchanged. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const ROOT = path.join(__dirname, "..");
const ctx = { BigInt, console };
vm.createContext(ctx);
const cfg = fs.readFileSync(path.join(ROOT, "app/js/10-send.js"), "utf8");
const amt = cfg.split("\n").find(l => l.startsWith("function amtWei("));
const ethers = require(path.join(ROOT, "ethers.min.js")).ethers || require(path.join(ROOT, "ethers.min.js"));
vm.runInContext("var ethers=this.ethers;", Object.assign(ctx, { ethers }));
vm.runInContext(amt + "\n" + fs.readFileSync(path.join(ROOT, "app/chains/evm.js"), "utf8") + "\nthis.EvmAdapter=EvmAdapter;", ctx);
const A = ctx.EvmAdapter;
const USDT = "0xdAC17F958D2ee523a2206206994597C13D831ec7";
const TO = "0x1111111111111111111111111111111111111111";

test("handles only hex chain ids", () => {
  assert.equal(A.handles("0x1"), true);
  assert.equal(A.handles("0x38"), true);
  assert.equal(A.handles("solana"), false);
});

test("address check", () => {
  assert.equal(A.isAddress(USDT), true);
  assert.equal(A.isAddress("0x123"), false);
});

test("amount to base units matches the send screen rule", () => {
  assert.equal(A.amountToBase("1.5", 6), 1500000n);
  assert.equal(A.amountToBase("1.1234567", 6), null);
  assert.equal(A.amountToBase("0", 18), null);
});

test("ERC-20 transfer data matches the send screen encoding", () => {
  const base = 1500000n;
  const sendScreen = "0xa9059cbb" + TO.slice(2).toLowerCase().padStart(64, "0") + base.toString(16).padStart(64, "0");
  assert.equal(A.transferData(TO, base), sendScreen);
});

test("native and ERC-20 transactions are built as before", () => {
  const n = A.txFor("0xabc", "native", TO, 10n);
  assert.deepEqual({ ...n }, { from: "0xabc", to: TO, value: "0xa" });
  const t = A.txFor("0xabc", USDT, TO, 10n);
  assert.equal(t.to, USDT);
  assert.equal(t.value, "0x0");
  assert.ok(t.data.startsWith("0xa9059cbb"));
});

/* Phase 2 step: balance reads and the gas estimate build the same RPC payloads the app sent before. */
test("balance and estimate payloads are unchanged", () => {
  const ADDR = "0x2222222222222222222222222222222222222222";
  assert.deepEqual([...A.nativeBalanceParams(ADDR)], [ADDR, "latest"]);
  assert.equal(A.balanceOfData(ADDR), "0x70a08231" + ADDR.slice(2).toLowerCase().padStart(64, "0"));
  const wei = 5n;
  assert.deepEqual({ ...A.estimateTx(ADDR, { id: "native" }, TO, wei) }, { from: ADDR, to: TO, value: "0x5" });
  assert.deepEqual(
    { ...A.estimateTx(ADDR, { id: "usdt", addr: USDT }, TO, wei) },
    { from: ADDR, to: USDT, data: "0xa9059cbb" + TO.slice(2).toLowerCase().padStart(64, "0") + "5".padStart(64, "0") }
  );
});
