// btc-build/entry.js: Bitcoin receive address from the wallet seed (BIP84, native segwit, m/84'/0'/0'/0/index).
// Public functions: btcAddress(seedHex, index), isValidBtcAddress(addr).
import * as ecc from 'tiny-secp256k1';
import BIP32Factory from 'bip32';
import * as btc from 'bitcoinjs-lib';

const bip32 = BIP32Factory(ecc);
btc.initEccLib(ecc);

function seedBytes(seed) {
  if (typeof seed !== 'string') throw new Error('Invalid seed format');
  const hex = seed.trim();
  if (!/^[0-9a-fA-F]{128}$/.test(hex)) throw new Error('Invalid seed');
  const out = new Uint8Array(64);
  for (let i = 0; i < 64; i++) out[i] = parseInt(hex.substr(i * 2, 2), 16);
  return out;
}

function btcAddress(seedHex, index) {
  const i = Number.isInteger(index) && index >= 0 ? index : 0;
  const node = bip32.fromSeed(seedBytes(seedHex)).derivePath("m/84'/0'/0'/0/" + i);
  const { address } = btc.payments.p2wpkh({ pubkey: new Uint8Array(node.publicKey) });
  return address;
}

function isValidBtcAddress(addr) {
  if (typeof addr !== 'string' || addr.length < 14 || addr.length > 90) return false;
  try { btc.address.toOutputScript(addr, btc.networks.bitcoin); return true; } catch (e) { return false; }
}

if (typeof window !== 'undefined') window.TAZVERA_BTC = { btcAddress, isValidBtcAddress };
export { btcAddress, isValidBtcAddress };
