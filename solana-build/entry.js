// Solana address from the wallet's 12 words (seed as hex). Path m/44'/501'/0'/0' (SLIP-0010, Ed25519).
import { Keypair } from '@solana/web3.js';
import { derivePath } from 'ed25519-hd-key';
function solanaAddress(seedHex) {
  const { key } = derivePath("m/44'/501'/0'/0'", seedHex);
  return Keypair.fromSeed(key).publicKey.toBase58();
}
window.TAZVERA_SOL = { solanaAddress };
