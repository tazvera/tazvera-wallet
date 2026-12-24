// test/solana.test.cjs
const test = require('node:test');
const assert = require('node:assert/strict');
const crypto = require('node:crypto');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const WEB3_PATH = path.resolve(__dirname, '../solana-build/node_modules/@solana/web3.js');
if (!fs.existsSync(WEB3_PATH)) {
  throw new Error('solana-build/node_modules not found. Run "npm ci" inside solana-build/ first.');
}
const { Transaction, PublicKey } = require(WEB3_PATH);

const BUNDLE_PATH = path.resolve(__dirname, '../app/solana/tazvera-solana.js');
const TEST_PHRASE =
  'abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about';
const EXPECTED_ADDRESS = 'HAgk14JpMQLgt6rVgv7cBQFJWFto5Dqxi472uT3DKpqk';

function phraseToSeed(phrase) {
  return crypto.pbkdf2Sync(phrase.normalize('NFKD'), 'mnemonic', 2048, 64, 'sha512');
}

function loadSolanaBundle() {
  const code = fs.readFileSync(BUNDLE_PATH, 'utf8');
  assert.doesNotMatch(code, /^\s*(import|export)\s/m, 'Bundle must not contain ESM import/export');

  const sandbox = {
    window: {},
    globalThis: {},
    btoa: (str) => Buffer.from(str, 'binary').toString('base64'),
    atob: (b64) => Buffer.from(b64, 'base64').toString('binary'),
    crypto: globalThis.crypto,
    TextEncoder,
    TextDecoder,
    Uint8Array,
    ArrayBuffer,
    console
  };
  sandbox.window = sandbox;
  sandbox.globalThis = sandbox;
  vm.createContext(sandbox);
  vm.runInContext(code, sandbox);
  return sandbox.window.TAZVERA_SOL;
}

test('Solana Step 1: bundle exposes window.TAZVERA_SOL and derives exact Phantom address', () => {
  const sol = loadSolanaBundle();
  assert.ok(sol, 'window.TAZVERA_SOL must exist');

  for (const fn of [
    'solanaAddress',
    'unlockSolana',
    'lockSolana',
    'isValidSolanaAddress',
    'buildAndSignSolTransfer'
  ]) {
    assert.equal(typeof sol[fn], 'function', `${fn} missing on window.TAZVERA_SOL`);
  }
  // Step 1 has no way to send: no balance lookup, no broadcast, and no network call in the bundle.
  assert.equal(sol.sendSolana, undefined, 'sendSolana must not be in the bundle');
  assert.equal(sol.getSolanaBalance, undefined, 'getSolanaBalance must not be in the bundle');
  const code = fs.readFileSync(BUNDLE_PATH, 'utf8');
  assert.doesNotMatch(code, /sendSolana|getSolanaBalance|\/api\/solana/, 'no send or network names in the bundle');

  assert.equal(sol.isValidSolanaAddress(EXPECTED_ADDRESS), true);
  assert.equal(sol.isValidSolanaAddress('invalid-address'), false);

  const seed = phraseToSeed(TEST_PHRASE);
  assert.equal(sol.solanaAddress(seed), EXPECTED_ADDRESS);
  assert.equal(sol.solanaAddress(seed.toString('hex')), EXPECTED_ADDRESS);
});

test('Solana Step 1: Ed25519 transaction signature verifies against public key and fails if tampered', async () => {
  const sol = loadSolanaBundle();
  const seed = phraseToSeed(TEST_PHRASE);

  const unlocked = sol.unlockSolana(seed);
  assert.equal(unlocked, EXPECTED_ADDRESS);

  const dummyBlockhash = '4vJ9JU1bJJE96FWSJKvHsmmFADCg4gpZQff4P3bkLKi';
  // जानबूझकर System Program का पता (11111111111111111111111111111111) उपयोग किया गया है — यह कोई लाइव वॉलेट नहीं है
  const recipient = '11111111111111111111111111111111';

  const signedTxBase64 = sol.buildAndSignSolTransfer({
    toAddress: recipient,
    amountSol: 0.001,
    recentBlockhash: dummyBlockhash
  });

  // 1. वास्तविक Ed25519 हस्ताक्षर और सार्वजनिक कुंजी जाँच
  const rawBytes = Buffer.from(signedTxBase64, 'base64');
  const parsedTx = Transaction.from(rawBytes);
  assert.equal(await parsedTx.verifySignatures(), true, 'Ed25519 signature must be valid');
  assert.equal(
    parsedTx.feePayer.toBase58(),
    EXPECTED_ADDRESS,
    'Fee payer public key must match derived address'
  );
  assert.equal(
    parsedTx.signatures[0].publicKey.equals(new PublicKey(EXPECTED_ADDRESS)),
    true,
    'Signer public key must match EXPECTED_ADDRESS'
  );

  // 2. यदि हस्ताक्षर में 1 बाइट भी बदला जाए तो सत्यापन फेल होना चाहिए
  const tamperedBytes = Buffer.from(rawBytes);
  tamperedBytes[10] ^= 0xff;
  const tamperedTx = Transaction.from(tamperedBytes);
  assert.equal(
    await tamperedTx.verifySignatures(),
    false,
    'Tampered Ed25519 signature must fail verification'
  );

  // 3. लॉक होने पर कुंजी मेमोरी से मिट जानी चाहिए
  sol.lockSolana();
  assert.throws(() => {
    sol.buildAndSignSolTransfer({
      toAddress: recipient,
      amountSol: 0.001,
      recentBlockhash: dummyBlockhash
    });
  }, /Wallet is locked/);
});
