// tron-build/entry.js: Tron receive address from the wallet seed (BIP44 coin 195, m/44'/195'/0'/0/index).
// Public functions: tronAddress(seedHex, index), isValidTronAddress(addr).
// Only the address leaves this bundle. The private key stays inside the functions.
import * as ecc from 'tiny-secp256k1';
import BIP32Factory from 'bip32';
import { TronWeb } from 'tronweb';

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

if (typeof window !== 'undefined') window.TAZVERA_TRON = { tronAddress, isValidTronAddress };
export { tronAddress, isValidTronAddress };
