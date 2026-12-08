// solana-build/entry.js
import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  LAMPORTS_PER_SOL
} from '@solana/web3.js';
import { derivePath } from 'ed25519-hd-key';

let activeKeypair = null;

function normalizeSeedHex(seed) {
  if (typeof seed === 'string') return seed.trim();
  if (seed && typeof seed.length === 'number') {
    return Array.from(seed, (b) => b.toString(16).padStart(2, '0')).join('');
  }
  throw new Error('Invalid seed format');
}

function solanaAddress(seed) {
  const seedHex = normalizeSeedHex(seed);
  const { key } = derivePath("m/44'/501'/0'/0'", seedHex);
  const kp = Keypair.fromSeed(key);
  key.fill(0);
  return kp.publicKey.toBase58();
}

function unlockSolana(seed) {
  const seedHex = normalizeSeedHex(seed);
  const { key } = derivePath("m/44'/501'/0'/0'", seedHex);
  activeKeypair = Keypair.fromSeed(key);
  key.fill(0);
  return activeKeypair.publicKey.toBase58();
}

function lockSolana() {
  if (activeKeypair && activeKeypair.secretKey) {
    activeKeypair.secretKey.fill(0);
  }
  activeKeypair = null;
}

function isValidSolanaAddress(addr) {
  if (typeof addr !== 'string' || addr.length < 32 || addr.length > 44) return false;
  try {
    const pk = new PublicKey(addr);
    return pk.toBase58() === addr;
  } catch (_) {
    return false;
  }
}

function buildAndSignSolTransfer({ toAddress, amountSol, recentBlockhash }) {
  if (!activeKeypair) throw new Error('Wallet is locked');
  if (!isValidSolanaAddress(toAddress)) throw new Error('Invalid recipient Solana address');
  const lamports = Math.round(Number(amountSol) * LAMPORTS_PER_SOL);
  if (!Number.isFinite(lamports) || lamports <= 0) {
    throw new Error('Invalid SOL amount');
  }

  const tx = new Transaction({
    recentBlockhash,
    feePayer: activeKeypair.publicKey
  }).add(
    SystemProgram.transfer({
      fromPubkey: activeKeypair.publicKey,
      toPubkey: new PublicKey(toAddress),
      lamports
    })
  );

  tx.sign(activeKeypair);
  const serialized = tx.serialize();
  let binary = '';
  for (let i = 0; i < serialized.length; i++) {
    binary += String.fromCharCode(serialized[i]);
  }
  return btoa(binary);
}

const api = {
  solanaAddress,
  unlockSolana,
  lockSolana,
  isValidSolanaAddress,
  buildAndSignSolTransfer
};

if (typeof window !== 'undefined') {
  window.TAZVERA_SOL = api;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
}
