// Native TRX transfer check (tronCheckNative), run the way the browser runs the bundle.
// The raw transaction is built here with a small protobuf writer. A valid transfer is accepted;
// a changed recipient, amount, owner, type, type url, second contract, or a wrong id is refused.
const path = require("node:path"); const fs = require("node:fs"), vm = require("node:vm"), crypto = require("node:crypto");
const T = require("tronweb"); const TW = T.TronWeb;
const code = fs.readFileSync(path.join(__dirname, "../app/tron/tazvera-tron.js"), "utf8");
const ctx = { window: {}, console, TextEncoder, TextDecoder, atob, crypto: crypto.webcrypto };
ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(code, ctx, { filename: "tazvera-tron.js" });
const tron = ctx.window.TAZVERA_TRON;
const fail = (m) => { console.log("FAIL: " + m); process.exit(1); };

const FROM = "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH";
const TO = "TCFLL5dx5ZJdKnWuesXxi1VPwjLVmWZZy9";
const OTHER = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t";
const URL = "type.googleapis.com/protocol.TransferContract";

const varint = (n) => { let v = BigInt(n); const b = []; do { let x = Number(v & 0x7fn); v >>= 7n; if (v) x |= 0x80; b.push(x); } while (v); return Uint8Array.from(b); };
const cat = (...as) => { const L = as.reduce((a, b) => a + b.length, 0); const o = new Uint8Array(L); let i = 0; for (const a of as) { o.set(a, i); i += a.length; } return o; };
const fv = (num, n) => cat(varint((num << 3) | 0), varint(n));
const fb = (num, bytes) => cat(varint((num << 3) | 2), varint(bytes.length), bytes);
const bytesOf = (s) => new TextEncoder().encode(s);
const addrBytes = (a) => Buffer.from(TW.address.toHex(a), "hex");

function raw({ owner = FROM, to = TO, amount = 1234567, type = 1, url = URL, contracts = 1 } = {}) {
  const tc = cat(fb(1, addrBytes(owner)), fb(2, addrBytes(to)), fv(3, amount));
  const any = cat(fb(1, bytesOf(url)), fb(2, tc));
  const contract = cat(fv(1, type), fb(2, any));
  const parts = [fv(8, 1800000000000), fv(14, 1700000000000)];
  for (let i = 0; i < contracts; i++) parts.push(fb(11, contract));
  return Buffer.from(cat(...parts)).toString("hex");
}
const txidOf = (hex) => crypto.createHash("sha256").update(Buffer.from(hex, "hex")).digest("hex");
const ask = (hex, over = {}) => tron.tronCheckNative(Object.assign({ rawHex: hex, txid: txidOf(hex), from: FROM, to: TO, amount: "1234567" }, over));

const cases = [
  ["the approved transfer is accepted", ask(raw()), true],
  ["a different recipient is refused", ask(raw({ to: OTHER })), false],
  ["a different amount is refused", ask(raw({ amount: 1234568 })), false],
  ["a transfer from another owner is refused", ask(raw({ owner: OTHER })), false],
  ["a second contract in the transaction is refused", ask(raw({ contracts: 2 })), false],
  ["a different contract type is refused", ask(raw({ type: 2 })), false],
  ["a different type url is refused", ask(raw({ url: "type.googleapis.com/protocol.TriggerSmartContract" })), false],
  ["an id that is not the hash of the raw data is refused", ask(raw(), { txid: "00".repeat(32) }), false],
  ["a zero amount is refused", ask(raw({ amount: 0 }), { amount: "0" }), false],
  ["a bad recipient address is refused", ask(raw(), { to: "TNOTVALID" }), false],
  ["garbage bytes are refused", ask("0a", { txid: txidOf("0a") }), false],
];
let bad = 0;
for (const [name, got, want] of cases) {
  if (got !== want) { console.log("FAIL: " + name + " (got " + got + ")"); bad++; }
}
if (bad) process.exit(1);
console.log("native transfer check: " + cases.length + " cases ok");
