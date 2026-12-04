/* Tazvera wallet · WalletConnect transaction sheet shows the network fee (H77).
   Run with: node --test test/wc-tx-fee-row.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const src = fs.readFileSync(path.join(__dirname, "..", "app/walletconnect/connect.js"), "utf8");

function loadFeeRow(ctx) {
  const i = src.indexOf("function wcFeeRow(");
  const j = src.indexOf("Object.assign(L.en,{wcFeeNA", i);
  const sandbox = Object.assign({ BigInt, Promise, console }, ctx);
  vm.createContext(sandbox);
  vm.runInContext(src.slice(i, j) + ";this.wcFeeRow=wcFeeRow;", sandbox);
  return sandbox.wcFeeRow;
}

test("static: the sheet is opened only after the fee row is added", () => {
  const i = src.indexOf("function wcAskTx(");
  const body = src.slice(i, src.indexOf("function wcFeeRow(", i));
  const quote = body.indexOf("wcFeeRow(tx)");
  const sheet = body.indexOf("wcConfirmSheet(t(\"wcTxT\")");
  assert.ok(quote > -1 && sheet > quote, "fee is quoted before the sheet");
  assert.match(body, /rows\.push\(feeRow\)/);
});

test("the fee row shows gas price times gas limit in the network coin", async () => {
  const wcFeeRow = loadFeeRow({
    CPW: { quoteFee: async () => ({ gasPrice: "2000000000", gasLimit: "21000" }) },
    t: (k) => k,
    N: () => ({ sym: "SHM" }),
    ethers: { formatEther: (w) => (Number(w) / 1e18).toFixed(6) },
  });
  const row = await wcFeeRow({});
  assert.deepStrictEqual([...row], ["nfee", "0.000042 SHM"]);
});

test("if the fee cannot be quoted, the row says so instead of hiding it", async () => {
  const wcFeeRow = loadFeeRow({
    CPW: { quoteFee: async () => { throw new Error("rpc down") } },
    t: (k) => k,
    N: () => ({ sym: "SHM" }),
    ethers: { formatEther: () => "0" },
  });
  const row = await wcFeeRow({});
  assert.deepStrictEqual([...row], ["nfee", "wcFeeNA"]);
});

test("static: the fee-unavailable text exists in English and Hindi", () => {
  assert.match(src, /L\.en,\{wcFeeNA:/);
  assert.match(src, /L\.hi,\{wcFeeNA:/);
});
