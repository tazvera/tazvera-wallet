// Native TRX transfer check (tronCheckNative), run the way the browser runs the bundle.
// The raw transaction is built with test-util.cjs. A valid transfer is accepted; a changed recipient,
// amount, owner, type, type url, second contract, a wrong id, an expiry outside 10 minutes of the clock,
// or a fee cap is refused.
const path = require("node:path"); const fs = require("node:fs"), vm = require("node:vm"), crypto = require("node:crypto");
const { nativeRaw, txid } = require(path.join(__dirname, "test-util.cjs"));
const code = fs.readFileSync(path.join(__dirname, "../app/tron/tazvera-tron.js"), "utf8");
const ctx = { window: {}, console, TextEncoder, TextDecoder, atob, crypto: crypto.webcrypto };
ctx.globalThis = ctx; require("node:vm").createContext(ctx); vm.runInContext(code, ctx, { filename: "tazvera-tron.js" });
const tron = ctx.window.TAZVERA_TRON;

const FROM = "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH";
const TO = "TCFLL5dx5ZJdKnWuesXxi1VPwjLVmWZZy9";
const OTHER = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const URL = "type.googleapis.com/protocol.TransferContract";
const NOW = 1800000000000 - 60000;   // the phone's clock for these tests
const EXP = NOW + 60000;             // the transaction expires one minute from now (as the server sets it)
const MIN = 60 * 1000;

const base = { owner: FROM, to: TO, amount: 1234567, exp: EXP };
const ask = (raw, over = {}) => tron.tronCheckNative(Object.assign({ rawHex: raw, txid: txid(raw), from: FROM, to: TO, amount: "1234567", nowMs: NOW }, over));

const cases = [
  ["the approved transfer is accepted", ask(nativeRaw(base)), true],
  ["a different recipient is refused", ask(nativeRaw({ ...base, to: OTHER })), false],
  ["a different amount is refused", ask(nativeRaw({ ...base, amount: 1234568 })), false],
  ["a transfer from another owner is refused", ask(nativeRaw({ ...base, owner: OTHER })), false],
  ["a second contract in the transaction is refused", ask(nativeRaw({ ...base, contracts: 2 })), false],
  ["a different contract type is refused", ask(nativeRaw({ ...base, type: 2 })), false],
  ["a different type url is refused", ask(nativeRaw({ ...base, url: "type.googleapis.com/protocol.TriggerSmartContract" })), false],
  ["an id that is not the hash of the raw data is refused", ask(nativeRaw(base), { txid: "00".repeat(32) }), false],
  ["a zero amount is refused", ask(nativeRaw({ ...base, amount: 0 }), { amount: "0" }), false],
  ["a bad recipient address is refused", ask(nativeRaw(base), { to: "TNOTVALID" }), false],
  ["garbage bytes are refused", ask("0a", { txid: txid("0a") }), false],
  ["an expiry more than 10 minutes away is refused", ask(nativeRaw({ ...base, exp: NOW + 11 * MIN })), false],
  ["an expiry more than 10 minutes ago is refused", ask(nativeRaw({ ...base, exp: NOW - 11 * MIN })), false],
  ["a transaction with no expiry is refused", ask(nativeRaw({ ...base, exp: null })), false],
  ["a TRX transfer carrying a fee cap is refused", ask(nativeRaw({ ...base, feeLimit: 1000 })), false],
  ["a phone clock 5 minutes behind still accepts a fresh transfer", ask(nativeRaw(base), { nowMs: NOW - 5 * MIN }), true],
];
let bad = 0;
for (const [name, got, want] of cases) {
  if (got !== want) { console.log("FAIL: " + name + " (got " + got + ")"); bad++; }
}
if (bad) process.exit(1);
console.log("native transfer check: " + cases.length + " cases ok");
