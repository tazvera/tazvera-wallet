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

/* the transaction the server built must match what the user approved: its id is the hash of its raw data, and the raw data
   carries exactly this transfer (the contract, the recipient and the amount in the token call). Otherwise nothing is signed. */
function tronCheckTransfer(d) {
  if (!d || typeof d.rawHex !== 'string' || !/^(?:[0-9a-f]{2})+$/.test(d.rawHex) || typeof d.txid !== 'string') return false;
  if (!isValidTronAddress(d.contract) || !isValidTronAddress(d.to)) return false;
  if (!/^[0-9]+$/.test(String(d.amount))) return false;
  const amt = BigInt(String(d.amount));
  if (amt <= 0n) return false;
  const hash = bytesToHex(utils.crypto.SHA256(hexToBytes(d.rawHex)));
  if (hash !== d.txid) return false;
  const body = (a) => TronWeb.address.toHex(a).slice(2).toLowerCase();
  const word = (h) => h.padStart(64, '0');
  const call = "a9059cbb" + word(body(d.to)) + word(amt.toString(16));
  const raw = d.rawHex.toLowerCase();
  /* exactly one token transfer in the transaction: a second one (to anyone) is refused */
  if (raw.split("a9059cbb").length !== 2) return false;
  return raw.includes(call) && raw.includes("41" + body(d.contract));
}

if (typeof window !== 'undefined') window.TAZVERA_TRON = { tronAddress, isValidTronAddress, tronSignTxid, tronCheckTransfer };
export { tronAddress, isValidTronAddress, tronSignTxid, tronCheckTransfer };
