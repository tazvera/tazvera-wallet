// solana-build/entry.js
import {
  Keypair,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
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

// SPL tokens (USDC). Hand-built instructions, no extra package: the token program and the
// associated-token-account program are fixed addresses.
const TOKEN_PROGRAM = new PublicKey('TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA');
const ATA_PROGRAM = new PublicKey('ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL');

function ataFor(owner, mint) {
  return PublicKey.findProgramAddressSync(
    [owner.toBuffer(), TOKEN_PROGRAM.toBuffer(), mint.toBuffer()],
    ATA_PROGRAM
  )[0];
}

// amountBase is the amount in the token's smallest unit, as a string of digits (no decimals point).
function buildAndSignSplTransfer({ toAddress, mintAddress, amountBase, decimals, recentBlockhash }) {
  if (!activeKeypair) throw new Error('Wallet is locked');
  if (!isValidSolanaAddress(toAddress)) throw new Error('Invalid recipient Solana address');
  if (!isValidSolanaAddress(mintAddress)) throw new Error('Invalid token mint address');
  if (!/^[1-9][0-9]*$/.test(String(amountBase))) throw new Error('Invalid token amount');
  if (!Number.isInteger(decimals) || decimals < 0 || decimals > 18) throw new Error('Invalid decimals');
  const owner = activeKeypair.publicKey;
  const mint = new PublicKey(mintAddress);
  const to = new PublicKey(toAddress);
  const fromAta = ataFor(owner, mint);
  const toAta = ataFor(to, mint);

  // Create the recipient's token account if it is missing (idempotent: does nothing if it exists).
  // The sender pays its rent, so the SOL check on the page must include it.
  const createAta = new TransactionInstruction({
    programId: ATA_PROGRAM,
    keys: [
      { pubkey: owner, isSigner: true, isWritable: true },
      { pubkey: toAta, isSigner: false, isWritable: true },
      { pubkey: to, isSigner: false, isWritable: false },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
      { pubkey: TOKEN_PROGRAM, isSigner: false, isWritable: false }
    ],
    data: Buffer.from([1])
  });

  // TransferChecked: instruction 12, amount (u64 little-endian), decimals (u8).
  const data = Buffer.alloc(10);
  data[0] = 12;
  data.writeBigUInt64LE(BigInt(amountBase), 1);
  data[9] = decimals;
  const transfer = new TransactionInstruction({
    programId: TOKEN_PROGRAM,
    keys: [
      { pubkey: fromAta, isSigner: false, isWritable: true },
      { pubkey: mint, isSigner: false, isWritable: false },
      { pubkey: toAta, isSigner: false, isWritable: true },
      { pubkey: owner, isSigner: true, isWritable: false }
    ],
    data
  });

  const tx = new Transaction({ recentBlockhash, feePayer: owner }).add(createAta, transfer);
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
  buildAndSignSolTransfer,
  buildAndSignSplTransfer
};

if (typeof window !== 'undefined') {
  window.TAZVERA_SOL = api;
}
if (typeof module !== 'undefined' && module.exports) {
  module.exports = api;
}
