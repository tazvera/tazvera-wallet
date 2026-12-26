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

// ---- sending (phase 5c) ----
// Coins are picked largest first. The fee is the size of the transaction (p2wpkh: about 68 vbytes per input, 31 per output)
// times the fee rate. A change output is added only when the change is above the dust limit (546 sat).
const DUST = 546;
function vsize(nIn, nOut) { return 11 + nIn * 68 + nOut * 31; }
function deriveKey(seedHex, chain, index) { return bip32.fromSeed(seedBytes(seedHex)).derivePath("m/84'/0'/0'/" + chain + "/" + index); }
function txidOf(s) { if (typeof s !== 'string' || !/^[0-9a-fA-F]{64}$/.test(s)) throw new Error('Invalid txid'); return s.toLowerCase(); }

/* The coin selection and the fee. Used by the send preview (no seed needed) and by buildSend (which then signs). */
function planSend({ utxos, to, amount, feeRate }) {
  if (!isValidBtcAddress(to)) throw new Error('Invalid address');
  if (!Number.isSafeInteger(amount) || amount < DUST) throw new Error('Amount too small');
  if (!Number.isSafeInteger(feeRate) || feeRate < 1 || feeRate > 1000) throw new Error('Invalid fee rate');
  if (!Array.isArray(utxos) || utxos.length === 0) throw new Error('No coins');
  const coins = utxos.map(u => {
    if (!Number.isSafeInteger(u.value) || u.value <= 0) throw new Error('Invalid coin');
    if (!Number.isSafeInteger(u.vout) || u.vout < 0) throw new Error('Invalid coin');
    if (!Number.isSafeInteger(u.index) || u.index < 0) throw new Error('Invalid coin');
    return { txid: txidOf(u.txid), vout: u.vout, value: u.value, index: u.index };
  }).sort((a, b) => b.value - a.value);

  const picked = []; let total = 0, fee = 0, change = 0, done = false;
  for (const c of coins) {
    picked.push(c); total += c.value;
    const feeWithChange = vsize(picked.length, 2) * feeRate;
    if (total >= amount + feeWithChange) {
      const ch = total - amount - feeWithChange;
      if (ch >= DUST) { change = ch; fee = feeWithChange; } else { change = 0; fee = total - amount; }
      done = true; break;
    }
    const feeNoChange = vsize(picked.length, 1) * feeRate;
    if (total >= amount + feeNoChange) { change = 0; fee = total - amount; done = true; break; }
  }
  if (!done) throw new Error('Not enough balance for the amount and fee');
  return { picked, fee, change, total };
}

/* utxos: [{txid, vout, value (sat), index (receive index of the address that holds it)}]
   returns {hex, txid, fee, change, inputs}; throws when the amount and fee cannot be covered */
function buildSend({ seedHex, utxos, to, amount, feeRate, changeIndex }) {
  const chg = Number.isSafeInteger(changeIndex) && changeIndex >= 0 ? changeIndex : 0;
  const { picked, fee, change } = planSend({ utxos, to, amount, feeRate });

  const psbt = new btc.Psbt({ network: btc.networks.bitcoin });
  const keys = [];
  for (const c of picked) {
    const node = deriveKey(seedHex, 0, c.index);
    const script = btc.payments.p2wpkh({ pubkey: new Uint8Array(node.publicKey) }).output;
    psbt.addInput({ hash: c.txid, index: c.vout, witnessUtxo: { script, value: BigInt(c.value) } });
    keys.push(node);
  }
  psbt.addOutput({ address: to, value: BigInt(amount) });
  if (change > 0) {
    // change goes to the receive chain (0): the app only reads chain 0 addresses, so change stays visible in the balance
    const cn = deriveKey(seedHex, 0, chg);
    psbt.addOutput({ address: btc.payments.p2wpkh({ pubkey: new Uint8Array(cn.publicKey) }).address, value: BigInt(change) });
  }
  keys.forEach((node, i) => psbt.signInput(i, { publicKey: new Uint8Array(node.publicKey), sign: (h) => node.sign(h) }));
  psbt.finalizeAllInputs();
  const tx = psbt.extractTransaction();
  return { hex: tx.toHex(), txid: tx.getId(), fee, change, inputs: picked.length };
}

if (typeof window !== 'undefined') window.TAZVERA_BTC = { btcAddress, isValidBtcAddress, planSend, buildSend };
export { btcAddress, isValidBtcAddress, planSend, buildSend };
