// tron-build/entry.js: Tron receive address from the wallet seed (BIP44 coin 195, m/44'/195'/0'/0/index).
// Public functions: tronAddress(seedHex, index), isValidTronAddress(addr).
// Only the address leaves this bundle. The private key stays inside the functions.
import * as ecc from 'tiny-secp256k1';
import BIP32Factory from 'bip32';
import { TronWeb, utils } from 'tronweb';

const bip32 = BIP32Factory(ecc);

function seedBytes(seed) {
  if (typeof seed !== 'string') throw new Error('Invalid seed format');
  const hex = seed.trim();
  if (!/^[0-9a-fA-F]{128}$/.test(hex)) throw new Error('Invalid seed');
  const out = new Uint8Array(64);
  for (let i = 0; i < 64; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

function tronAddress(seedHex, index) {
  const i = Number.isInteger(index) && index >= 0 ? index : 0;
  const node = bip32.fromSeed(seedBytes(seedHex)).derivePath("m/44'/195'/0'/0/" + i);
  const privHex = Array.from(node.privateKey, (b) => b.toString(16).padStart(2, '0')).join('');
  return TronWeb.address.fromPrivateKey(privHex);
}

function isValidTronAddress(addr) {
  return typeof addr === 'string' && /^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(addr) && TronWeb.isAddress(addr);
}

const hexToBytes = (h) => Uint8Array.from(h.match(/../g).map((x) => parseInt(x, 16)));
const bytesToHex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');

/* signs one transaction id with the key at m/44'/195'/0'/0/index. Tron signature: r (32 bytes), s (32 bytes), v = recovery + 27.
   Only the 65-byte signature comes out. The private key stays inside this function. */
function tronSignTxid(seedHex, index, txidHex) {
  const i = Number.isInteger(index) && index >= 0 ? index : 0;
  if (typeof txidHex !== 'string' || !/^[0-9a-f]{64}$/.test(txidHex)) throw new Error('Invalid transaction id');
  const node = bip32.fromSeed(seedBytes(seedHex)).derivePath("m/44'/195'/0'/0/" + i);
  const sig = ecc.signRecoverable(hexToBytes(txidHex), node.privateKey);
  return bytesToHex(sig.signature) + ((sig.recoveryId + 27).toString(16).padStart(2, '0'));
}

/* the transaction must expire within 10 minutes of this phone's clock (a stale or far-future expiry is refused).
   A token transfer must carry a fee cap of 0 < cap <= 50 TRX; a native TRX transfer carries no fee cap.
   Any unreadable raw data counts as a refusal. */
const WINDOW_MS = 10 * 60 * 1000;
const FEE_CAP_SUN = 50000000n;
function nowOf(d) { return typeof d.nowMs === 'number' && Number.isFinite(d.nowMs) ? d.nowMs : Date.now(); }
function timingOk(bytes, nowMs, token) {
  try {
    const top = fieldsOf(bytes);
    const exp = fieldsNum(top, 8), fee = fieldsNum(top, 18);
    if (exp.length !== 1 || exp[0].wire !== 0) return false;
    const now = BigInt(Math.floor(nowMs)), w = BigInt(WINDOW_MS), e = exp[0].v;
    if (e < now - w || e > now + w) return false;
    if (!token) return fee.length === 0;
    if (fee.length !== 1 || fee[0].wire !== 0) return false;
    return fee[0].v > 0n && fee[0].v <= FEE_CAP_SUN;
  } catch (e) { return false; }
}

/* the transaction the server built must match what the user approved: its id is the hash of its raw data, and the raw data
   carries exactly this transfer (the contract, the recipient and the amount in the token call). Otherwise nothing is signed. */
function tronCheckTransfer(d) {
  if (!d || typeof d.rawHex !== 'string' || !/^(?:[0-9a-f]{2})+$/.test(d.rawHex) || typeof d.txid !== 'string') return false;
  if (!isValidTronAddress(d.contract) || !isValidTronAddress(d.to)) return false;
  if (!/^[0-9]+$/.test(String(d.amount))) return false;
  const amt = BigInt(String(d.amount));
  if (amt <= 0n) return false;
  const bytes = hexToBytes(d.rawHex);
  const hash = bytesToHex(utils.crypto.SHA256(bytes));
  if (hash !== d.txid) return false;
  const body = (a) => TronWeb.address.toHex(a).slice(2).toLowerCase();
  const word = (h) => h.padStart(64, '0');
  const call = "a9059cbb" + word(body(d.to)) + word(amt.toString(16));
  const raw = d.rawHex.toLowerCase();
  /* exactly one token transfer in the transaction: a second one (to anyone) is refused */
  if (raw.split("a9059cbb").length !== 2) return false;
  if (!timingOk(bytes, nowOf(d), true)) return false;
  return raw.includes(call) && raw.includes("41" + body(d.contract));
}

/* a minimal protobuf reader: varint and length-delimited fields, which are all a Tron transaction uses */
function readVarint(b, i) {
  let r = 0n, s = 0n;
  for (;;) {
    if (i >= b.length || s > 63n) throw new Error('bad varint');
    const x = b[i++];
    r |= BigInt(x & 0x7f) << s;
    if (!(x & 0x80)) return [r, i];
    s += 7n;
  }
}
function fieldsOf(b) {
  const out = [];
  let i = 0;
  while (i < b.length) {
    const [tag, j] = readVarint(b, i);
    i = j;
    const num = Number(tag >> 3n), wire = Number(tag & 7n);
    if (wire === 0) { const [v, k] = readVarint(b, i); i = k; out.push({ num, wire, v }); }
    else if (wire === 2) {
      const [len, k] = readVarint(b, i);
      i = k;
      const n = Number(len);
      if (i + n > b.length) throw new Error('bad length');
      out.push({ num, wire, v: b.subarray(i, i + n) });
      i += n;
    } else throw new Error('unsupported field');
  }
  return out;
}
const fieldsNum = (fs, num) => fs.filter((f) => f.num === num);

/* a native TRX transfer: the raw data must hold exactly one TransferContract, from this wallet to the approved recipient, for the approved amount (sun).
   Anything else, or an id that is not the hash of the raw data, is refused. */
function tronCheckNative(d) {
  try {
    if (!d || typeof d.rawHex !== 'string' || !/^(?:[0-9a-f]{2})+$/.test(d.rawHex) || typeof d.txid !== 'string') return false;
    if (!isValidTronAddress(d.from) || !isValidTronAddress(d.to)) return false;
    if (!/^[0-9]+$/.test(String(d.amount))) return false;
    const amt = BigInt(String(d.amount));
    if (amt <= 0n) return false;
    const bytes = hexToBytes(d.rawHex);
    if (bytesToHex(utils.crypto.SHA256(bytes)) !== d.txid) return false;
    const contracts = fieldsNum(fieldsOf(bytes), 11);
    if (contracts.length !== 1) return false;
    const c = fieldsOf(contracts[0].v);
    const type = fieldsNum(c, 1);
    if (type.length !== 1 || type[0].wire !== 0 || type[0].v !== 1n) return false;
    const any = fieldsNum(c, 2);
    if (any.length !== 1) return false;
    const a = fieldsOf(any[0].v);
    const url = fieldsNum(a, 1);
    if (url.length !== 1 || new TextDecoder().decode(url[0].v) !== 'type.googleapis.com/protocol.TransferContract') return false;
    const val = fieldsNum(a, 2);
    if (val.length !== 1) return false;
    const tc = fieldsOf(val[0].v);
    const owner = fieldsNum(tc, 1), to = fieldsNum(tc, 2), amount = fieldsNum(tc, 3);
    if (owner.length !== 1 || to.length !== 1 || amount.length !== 1) return false;
    if (amount[0].wire !== 0 || amount[0].v !== amt) return false;
    if (bytesToHex(owner[0].v) !== TronWeb.address.toHex(d.from).toLowerCase()) return false;
    if (bytesToHex(to[0].v) !== TronWeb.address.toHex(d.to).toLowerCase()) return false;
    return timingOk(bytes, nowOf(d), false);
  } catch (e) { return false; }
}

if (typeof window !== 'undefined') window.TAZVERA_TRON = { tronAddress, isValidTronAddress, tronSignTxid, tronCheckTransfer, tronCheckNative };
export { tronAddress, isValidTronAddress, tronSignTxid, tronCheckTransfer };
