/* Solana send, Max, fee text, receive share and history: the pure parts, checked without a browser. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const sol = read("app/js/features/solana.js");
const fn = (name) => {
  const m = new RegExp("^function " + name + "\\([^)]*\\)\\{[\\s\\S]*?\\n\\}", "m").exec(sol);
  assert.ok(m, name + " found");
  return m[0];
};

const ctx = { SOL_NET: "mainnet", SOL_TOKENS: [{ sym: "SOL", dec: 9 }, { sym: "USDC", dec: 6, mint: { mainnet: "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v" } }], solTokBase: {}, solAllTokens: () => [], BigInt, console, setTimeout };
vm.createContext(ctx);
vm.runInContext([fn("solToken"), fn("solKeyTok"), fn("solUnitStr"), fn("solTxRows"), fn("solMapLimit")].join("\n") + "\nthis.solToken=solToken;this.solKeyTok=solKeyTok;this.solUnitStr=solUnitStr;this.solTxRows=solTxRows;this.solMapLimit=solMapLimit;", ctx);

test("amounts print without floating point: lamports and USDC base units", () => {
  assert.equal(ctx.solUnitStr(BigInt(1979995000), 9), "1.979995");
  assert.equal(ctx.solUnitStr(BigInt(5000), 9), "0.000005");
  assert.equal(ctx.solUnitStr(BigInt(18900000), 6), "18.9");
  assert.equal(ctx.solUnitStr(BigInt(2000000000), 9), "2");
});

test("history RPC reads are limited to three concurrent requests and retain signature order", async () => {
  let active = 0, peak = 0;
  const result = await ctx.solMapLimit([1, 2, 3, 4, 5, 6, 7], 3, (value) => {
    active++;
    peak = Math.max(peak, active);
    return new Promise(resolve => setTimeout(() => {
      active--;
      resolve(value * 10);
    }, (8 - value) * 2));
  });
  assert.equal(peak, 3);
  assert.deepEqual(Array.from(result), [10, 20, 30, 40, 50, 60, 70]);
  assert.deepEqual(Array.from(await ctx.solMapLimit([], 3, () => 1)), []);
  assert.match(sol, /solMapLimit\(sigs,3,function\(s\)/);
});

test("history: SOL is the change without the fee we paid; USDC is the token change", () => {
  const me = "HAgk14JpMQLgt6rVgv7cBQFJWFto5Dqxi472uT3DKpqk", other = "11111111111111111111111111111111";
  const usdc = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
  const sent = { meta: { fee: 5000, err: null, preBalances: [2e9, 0], postBalances: [2e9 - 1e7 - 5000, 1e7], preTokenBalances: [], postTokenBalances: [] }, transaction: { message: { accountKeys: [me, other] } } };
  const rows = ctx.solTxRows(sent, me, { signature: "S1", blockTime: 100 });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].type, "out");
  assert.equal(rows[0].amt, "0.01");
  assert.equal(rows[0].symbol, "SOL");
  assert.equal(rows[0].hash, "S1");
  assert.equal(rows[0].time, 100000);

  const got = { meta: { fee: 5000, err: null, preBalances: [0, 0], postBalances: [0, 0], preTokenBalances: [{ owner: me, mint: usdc, uiTokenAmount: { amount: "16400000", decimals: 6, uiAmountString: "16.4" } }], postTokenBalances: [{ owner: me, mint: usdc, uiTokenAmount: { amount: "18900000", decimals: 6, uiAmountString: "18.9" } }] }, transaction: { message: { accountKeys: [other, me] } } };
  const r2 = ctx.solTxRows(got, me, { signature: "S2", blockTime: 200 });
  assert.equal(r2.length, 1);
  assert.equal(r2[0].type, "in");
  assert.equal(r2[0].symbol, "USDC");
  assert.equal(r2[0].amt, "2.5");

  const failed = { meta: { fee: 5000, err: { InstructionError: [] }, preBalances: [2e9, 0], postBalances: [2e9 - 5000, 0] }, transaction: { message: { accountKeys: [me, other] } } };
  const r3 = ctx.solTxRows(failed, me, { signature: "S3", blockTime: 300 });
  assert.equal(r3.length, 1);
  assert.equal(r3[0].ok, false);
});

test("history: USDC token deltas use exact base units across multiple accounts", () => {
  const me = "HAgk14JpMQLgt6rVgv7cBQFJWFto5Dqxi472uT3DKpqk";
  const usdc = "EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v";
  const other = "11111111111111111111111111111111";
  const tx = {
    meta: {
      err: null,
      preBalances: [0, 0],
      postBalances: [0, 0],
      preTokenBalances: [
        { owner: me, mint: usdc, uiTokenAmount: { amount: "9007199254740993", decimals: 6, uiAmountString: "9007199254.740993" } },
        { owner: me, mint: usdc, uiTokenAmount: { amount: "7", decimals: 6, uiAmountString: "0.000007" } },
        { owner: other, mint: usdc, uiTokenAmount: { amount: "500", decimals: 6, uiAmountString: "0.0005" } }
      ],
      postTokenBalances: [
        { owner: me, mint: usdc, uiTokenAmount: { amount: "9007199254741001", decimals: 6, uiAmountString: "9007199254.741001" } },
        { owner: me, mint: usdc, uiTokenAmount: { amount: "9", decimals: 6, uiAmountString: "0.000009" } },
        { owner: other, mint: usdc, uiTokenAmount: { amount: "500", decimals: 6, uiAmountString: "0.0005" } }
      ]
    },
    transaction: { message: { accountKeys: [other, me] } }
  };
  const rows = ctx.solTxRows(tx, me, { signature: "S-EXACT", blockTime: 1 });
  assert.equal(rows.length, 1);
  assert.equal(rows[0].type, "in");
  assert.equal(rows[0].amt, "0.00001");
  assert.equal(rows[0].symbol, "USDC");
});

test("proxy: history methods are read-only and check their input", () => {
  const api = read("api/solana.js");
  assert.match(api, /getSignaturesForAddress: \{ params: 1 \}/);
  assert.match(api, /getTransaction: \{ params: 1 \}/);
  assert.match(api, /limit: 10/);
  assert.doesNotMatch(api, /requestAirdrop|sendTransaction: \{ params: 2/);
});

test("send: Max keeps the fee for SOL and sends the whole token balance for USDC", () => {
  assert.match(sol, /var SOL_FEE_LAM=5000;/);
  assert.match(sol, /return l>0\?solUnitStr\(BigInt\(l\),9\):""/);
  assert.match(sol, /if\(solTokBase\[sym\]===undefined\)return "";var tk=solKeyTok\(sym\);return tk\?solUnitStr\(solTokBase\[sym\],tk\.dec\):""/);
});

test("send: the form keeps Send off until it is valid, with the Solana messages", () => {
  assert.match(sol, /go\.disabled=!\(ok&&addrOk\)/);
  assert.match(sol, /msg=t\("solBadAddr"\)/);
  assert.match(sol, /msg=t\("solOverBal"\)/);
  assert.match(sol, /msg=t\("solNoFunds"\)/);
});

test("confirm sheet shows the network Solana and the fee on its own row", () => {
  assert.match(sol, /t\("solNetRow"\)\)\+'<\/span><b>'\+esc\(t\("solNetVal"\)\)/);
  assert.match(sol, /t\("solFeeRow"\)\)\+'<\/span><b>'\+esc\(solUnitStr\(BigInt\(SOL_FEE_LAM\),9\)\)\+' SOL/);
  assert.doesNotMatch(sol, /gas/i);
});

test("receive: the Solana card has Copy only (share sends text, not a code)", () => {
  assert.doesNotMatch(sol, /data-solshare/);
  assert.match(sol, /data-solcopy="'\+esc\(a\)\+'">/);
});

test("receive: the copy label is short (one line on a phone)", () => {
  assert.match(sol, /solCopy:"Copy address"/);
  assert.match(sol, /solCopy:"पता कॉपी करें"/);
});
