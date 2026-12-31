/* Bitcoin send screen (app/bitcoin/btc-send.js) and the wallet's approval (wallet.js btcApprove / btcSign). Run: node --test test/btc-send.test.cjs */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const send = fs.readFileSync(path.join(root, "app/bitcoin/btc-send.js"), "utf8");
const wallet = fs.readFileSync(path.join(root, "wallet.js"), "utf8");
const api = fs.readFileSync(path.join(root, "api/bitcoin.js"), "utf8");


test("UTXO response: confirmed coins are validated, deduplicated, and bounded by Bitcoin supply", () => {
  const source = send.slice(send.indexOf("function btcValidateUtxos"), send.indexOf("async function btcCoins"));
  const ctx = { Object, Array, Number, Error };
  vm.createContext(ctx);
  vm.runInContext(source + "\nglobalThis.validate=btcValidateUtxos;", ctx);
  const txid = "ab".repeat(32);
  const result = ctx.validate([
    { txid, vout: 0, value: 5000, confirmed: true },
    { txid: "cd".repeat(32), vout: 1, value: 9000, confirmed: false },
  ]);
  assert.deepEqual(JSON.parse(JSON.stringify(result)), [{ txid, vout: 0, value: 5000, index: 0 }]);
  assert.throws(() => ctx.validate([
    { txid, vout: 0, value: 5000, confirmed: true },
    { txid, vout: 0, value: 5000, confirmed: true },
  ]), /Duplicate UTXO/);
  for (const value of [-1, 0, Number.MAX_SAFE_INTEGER + 1, 2100000000000001, "5000"]) {
    assert.throws(() => ctx.validate([{ txid, vout: 0, value, confirmed: true }]), /Invalid UTXO/);
  }
  assert.throws(() => ctx.validate([
    { txid, vout: 0, value: 2100000000000000, confirmed: true },
    { txid: "cd".repeat(32), vout: 1, value: 1, confirmed: true },
  ]), /Invalid UTXO total/);
  assert.throws(() => ctx.validate([{ txid, vout: -1, value: 5000, confirmed: true }]), /Invalid UTXO/);
  assert.throws(() => ctx.validate([{ txid, vout: 0, value: 5000, confirmed: 1 }]), /Invalid UTXO/);
  assert.throws(() => ctx.validate(null), /Invalid UTXO response/);
  assert.throws(() => ctx.validate(new Array(201).fill({ txid, vout: 0, value: 5000, confirmed: true })), /Invalid UTXO response/);
});

test("amounts: BTC text to satoshi, exact, with limits", () => {
  const ctx = { console, String, Number, Math, Number, Array, Object, JSON, localStorage: { getItem: () => null, setItem() {}, removeItem() {} } };
  vm.createContext(ctx);
  vm.runInContext(send.replace(/if\(typeof L!=="undefined"\)\{[\s\S]*$/, "") + "\n;globalThis.__p=btcParseSats;globalThis.__f=btcFmtSats;", ctx);
  assert.equal(ctx.__p("0.0001"), 10000);
  assert.equal(ctx.__p("1"), 100000000);
  assert.equal(ctx.__p("0.00000001"), 1);
  assert.equal(ctx.__p("0.123456789"), null, "more than 8 decimals is refused");
  assert.equal(ctx.__p("0"), null);
  assert.equal(ctx.__p("abc"), null);
  assert.equal(ctx.__f(10000), "0.0001");
  assert.equal(ctx.__f(100000000), "1");
  assert.equal(ctx.__f(123456789), "1.23456789");
  assert.equal(ctx.__f(1), "0.00000001");
});

test("every translated key the screen uses exists in English and Hindi", () => {
  const used = new Set([...send.matchAll(/t\("(btc[A-Za-z_]+)"\)/g)].map(m => m[1]));
  used.add("btcFee_slow"); used.add("btcFee_normal"); used.add("btcFee_fast");
  for (const k of used) {
    assert.match(send + fs.readFileSync(path.join(root, "app/bitcoin/btc-wallet.js"), "utf8"), new RegExp("(?:L\\.en|L\\.hi)[\\s\\S]*?\\b" + k + ":\"", "g"), "missing " + k);
  }
  const bw = fs.readFileSync(path.join(root, "app/bitcoin/btc-wallet.js"), "utf8"); // some keys (btcNoAddr) live in the wallet file
  const both = send + "\n" + bw;
  const blocks = both.split("Object.assign(L.").slice(1);
  const en = blocks.filter(x => x.startsWith("en,")).join("\n");
  const hi = blocks.filter(x => x.startsWith("hi,")).join("\n");
  for (const k of used) {
    assert.ok(new RegExp("\\b" + k + ":\"").test(en), "English missing " + k);
    assert.ok(new RegExp("\\b" + k + ":\"").test(hi), "Hindi missing " + k);
  }
});

test("the wallet approves one exact send for 30 seconds, and signing needs that approval", () => {
  const block = wallet.slice(wallet.indexOf("btcApprove:function"), wallet.indexOf("lock:function(){W=null"));
  assert.match(block, /Date\.now\(\)\+30000/);
  assert.match(block, /if\(!BTC_PERMIT\|\|BTC_PERMIT\.key!==btcKey\(d\)\|\|Date\.now\(\)>BTC_PERMIT\.until\)/, "signing checks key and expiry");
  assert.match(block, /BTC_PERMIT=null;var b=window\.TAZVERA_BTC/, "the approval is single use");
  assert.doesNotMatch(block, /return\s+seed|return\s*\{\s*seed|seedHex\s*:\s*seed\s*[,}].*return/, "the seed is never returned");
  assert.match(wallet, /function btcKey\(d\)\{return JSON\.stringify\(\[String\(d\.to\),String\(d\.amount\),String\(d\.feeRate\)/);
});

test("nothing is sent before the PIN is checked", () => {
  const step = send.slice(send.indexOf("function btcPinStep"), send.indexOf("if(typeof L!==\"undefined\")"));
  assert.ok(step.indexOf("CPW.verifyPin(pin)") < step.indexOf("CPW.btcSign("), "PIN first, then sign");
  assert.ok(step.indexOf("CPW.btcSign(") < step.indexOf('action:"broadcast"'), "sign first, then broadcast");
  assert.match(step, /btcPendingSet\(\{hex:r\.hex/, "the signed payment is saved before the broadcast");
});

test("a dropped connection keeps the saved payment; a clear refusal clears it", () => {
  assert.match(send, /if\(x\.status===400&&x\.j\.error==="rejected"\)\{var m=String\(x\.j\.reason\|\|""\);btcPendingSet\(null\);/);
  assert.match(send, /function btcResendPending/);
  assert.match(send, /function btcIsAlreadySent/);
  assert.match(send, /function btcIsStale/);
  assert.match(send, /function btcIsFeeLow/);
});

test("only 'already' answers count as sent; stale coins and low fee are not success", () => {
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(send.match(/function btcIsAlreadySent[^\n]*\n[^\n]*\n[^\n]*\n/)[0], ctx);
  const sent = ctx.btcIsAlreadySent;
  assert.equal(sent("already known"), true);
  assert.equal(sent("txn-already-in-mempool"), true);
  assert.equal(sent("txn-already-known"), true);
  assert.equal(sent("Transaction already in block chain"), true);
  assert.equal(sent("bad-txns-inputs-missingorspent"), false);
  assert.equal(sent("min relay fee not met"), false);
  assert.equal(sent("txn-mempool-conflict"), false);
});

test("stale coins and low fee are recognised, and not confused with each other", () => {
  const ctx = {}; vm.createContext(ctx);
  vm.runInContext(send.match(/function btcIsStale[^\n]*\n/)[0] + send.match(/function btcIsFeeLow[^\n]*\n/)[0], ctx);
  assert.equal(ctx.btcIsStale("Missing inputs"), true);
  assert.equal(ctx.btcIsStale("bad-txns-inputs-missingorspent"), true);
  assert.equal(ctx.btcIsStale("txn-mempool-conflict"), true);
  assert.equal(ctx.btcIsStale("min relay fee not met"), false);
  assert.equal(ctx.btcIsFeeLow("mempool min fee not met"), true);
  assert.equal(ctx.btcIsFeeLow("insufficient fee"), true);
  assert.equal(ctx.btcIsFeeLow("Missing inputs"), false);
});

test("the status action exists and is read only", () => {
  assert.match(api, /action === "status"/);
  assert.match(api, /BASE \+ "\/tx\/" \+ txid \+ "\/status"/);
});


test("locking or removing the wallet revokes any pending Bitcoin signing approval", () => {
  assert.match(wallet, /lock:function\(\)\{BTC_PERMIT=null;W=null;clearSendPermit\(\);clearS\(\)\}/);
  assert.match(wallet, /remove:function\(\)\{BTC_PERMIT=null;localStorage.removeItem\(KS\);W=null;clearSendPermit\(\);clearS\(\)\}/);
});
