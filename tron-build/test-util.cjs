// Test helpers: build real Tron transaction bytes (raw_data) with a small protobuf writer.
// Used by test-sign.cjs and test-native.cjs. Nothing here is shipped in the app.
const crypto = require("node:crypto");
const T = require("tronweb"); const TW = T.TronWeb;

const varint = (n) => { let v = BigInt(n); const b = []; do { let x = Number(v & 0x7fn); v >>= 7n; if (v) x |= 0x80; b.push(x); } while (v); return Uint8Array.from(b); };
const cat = (...as) => { const L = as.reduce((a, b) => a + b.length, 0); const o = new Uint8Array(L); let i = 0; for (const a of as) { o.set(a, i); i += a.length; } return o; };
const fv = (num, n) => cat(varint((num << 3) | 0), varint(n));
const fb = (num, bytes) => cat(varint((num << 3) | 2), varint(bytes.length), bytes);
const bytesOf = (s) => new TextEncoder().encode(s);
const addrBytes = (a) => Buffer.from(TW.address.toHex(a), "hex");
const hexBytes = (h) => Uint8Array.from(h.match(/../g).map((x) => parseInt(x, 16)));
const txid = (rawHex) => crypto.createHash("sha256").update(Buffer.from(rawHex, "hex")).digest("hex");

/* raw_data of a token transfer: TriggerSmartContract calling transfer(to, amount) on the contract.
   feeLimit null leaves the fee cap out. */
function tokenRaw({ owner, contract, to, amount, exp, feeLimit = 30000000 }) {
  const word = (h) => h.padStart(64, "0");
  const body = (a) => TW.address.toHex(a).slice(2).toLowerCase();
  const call = hexBytes("a9059cbb" + word(body(to)) + word(BigInt(amount).toString(16)));
  const tsc = cat(fb(1, addrBytes(owner)), fb(2, addrBytes(contract)), fb(4, call));
  const any = cat(fb(1, bytesOf("type.googleapis.com/protocol.TriggerSmartContract")), fb(2, tsc));
  const contractMsg = cat(fv(1, 31), fb(2, any));
  const parts = [fv(14, exp != null ? exp - 60000 : 1700000000000)];
  if (exp != null) parts.push(fv(8, exp));
  parts.push(fb(11, contractMsg));
  if (feeLimit != null) parts.push(fv(18, feeLimit));
  return Buffer.from(cat(...parts)).toString("hex");
}

/* raw_data of a native TRX transfer (TransferContract), amount in sun */
function nativeRaw({ owner, to, amount, exp, feeLimit = null, url = "type.googleapis.com/protocol.TransferContract", type = 1, contracts = 1 }) {
  const tc = cat(fb(1, addrBytes(owner)), fb(2, addrBytes(to)), fv(3, amount));
  const any = cat(fb(1, bytesOf(url)), fb(2, tc));
  const contractMsg = cat(fv(1, type), fb(2, any));
  const parts = [fv(14, exp != null ? exp - 60000 : 1700000000000)];
  if (exp != null) parts.push(fv(8, exp));
  for (let i = 0; i < contracts; i++) parts.push(fb(11, contractMsg));
  if (feeLimit != null) parts.push(fv(18, feeLimit));
  return Buffer.from(cat(...parts)).toString("hex");
}

module.exports = { tokenRaw, nativeRaw, txid, varint, cat, fv, fb, bytesOf, addrBytes };
