// Runs the built bundle the way the browser does (no Node globals) and checks the public BIP84 test vector.
// Phrase: 11 x "abandon" + "about", path m/84'/0'/0'/0/0.
const path = require("node:path"); const fs = require("node:fs"), vm = require("node:vm"), crypto = require("node:crypto");
const code = fs.readFileSync(path.join(__dirname, "../app/bitcoin/tazvera-btc.js"), "utf8");
const ctx = { window: {}, console, TextEncoder, TextDecoder, atob, crypto: crypto.webcrypto };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx, { filename: "tazvera-btc.js" });
const btc = ctx.window.TAZVERA_BTC;
const phrase = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const seedHex = crypto.pbkdf2Sync(phrase, "mnemonic", 2048, 64, "sha512").toString("hex");
const addr = btc.btcAddress(seedHex, 0);
const want = "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu";
console.log("address:", addr);
if (addr !== want) { console.log("NO MATCH, expected " + want); process.exit(1); }
if (!btc.isValidBtcAddress(addr) || btc.isValidBtcAddress("bc1qnotanaddress")) { console.log("validator wrong"); process.exit(1); }
console.log("MATCH");

// ---- sending: the built transaction must decode, add up, and carry a valid signature ----
{
  const btcjs = require("bitcoinjs-lib"), ecc = require("tiny-secp256k1");
  btcjs.initEccLib(ecc);
  const to = "bc1qcr8te4kr609gcawutmrza0j4xv80jy8z306fyu";
  const utxo = { txid: "11".repeat(32), vout: 0, value: 100000, index: 0 };
  const r = btc.buildSend({ seedHex, utxos: [utxo], to, amount: 30000, feeRate: 5, changeIndex: 0 });
  const tx = btcjs.Transaction.fromHex(r.hex);
  const vsize = 11 + 68 + 2 * 31; // one p2wpkh input, two outputs
  const fee = vsize * 5;
  const outSum = tx.outs.reduce((a, o) => a + Number(o.value), 0);
  const fail = (m) => { console.log("SEND FAIL: " + m); process.exit(1); };
  if (tx.ins.length !== 1 || tx.outs.length !== 2) fail("shape");
  if (r.fee !== fee || r.change !== 100000 - 30000 - fee) fail("fee/change " + r.fee + " " + r.change);
  if (outSum + r.fee !== 100000) fail("sum does not add up");
  if (!Buffer.from(tx.outs[0].script).equals(Buffer.from(btcjs.address.toOutputScript(to, btcjs.networks.bitcoin)))) fail("payee script");
  // change must go to the address the app reads (receive chain, index 0), or the balance cannot see it
  const changeScript = Buffer.from(btcjs.address.toOutputScript(addr, btcjs.networks.bitcoin));
  if (tx.outs.length === 2 && !Buffer.from(tx.outs[1].script).equals(changeScript)) fail("change not on the app address");
  const pub = Buffer.from(btcjs.payments.p2wpkh({ pubkey: Buffer.from(require("bip32").BIP32Factory(ecc).fromSeed(Buffer.from(seedHex, "hex")).derivePath("m/84'/0'/0'/0/0").publicKey) }).output);
  const sighash = tx.hashForWitnessV0(0, btcjs.payments.p2pkh({ hash: pub.slice(2) }).output, 100000n, btcjs.Transaction.SIGHASH_ALL);
  const w = tx.ins[0].witness; const sig = Buffer.from(btcjs.script.signature.decode(Buffer.from(w[0])).signature); const pk = Buffer.from(w[1]);
  if (!ecc.verify(sighash, pk, sig)) fail("signature does not verify");
  if (btc.buildSend.length !== 1 && false) fail("never");
  // errors: not enough money, a bad address, a dust amount
  const tryIt = (o) => { try { btc.buildSend(o); return "no error"; } catch (e) { return "error"; } };
  if (tryIt({ seedHex, utxos: [utxo], to, amount: 200000, feeRate: 5, changeIndex: 0 }) !== "error") fail("should refuse: not enough money");
  if (tryIt({ seedHex, utxos: [utxo], to: "bc1qnotanaddress", amount: 30000, feeRate: 5, changeIndex: 0 }) !== "error") fail("should refuse: bad address");
  if (tryIt({ seedHex, utxos: [utxo], to, amount: 100, feeRate: 5, changeIndex: 0 }) !== "error") fail("should refuse: dust amount");
  // change below dust: no change output, the rest goes to the fee
  const d = btc.buildSend({ seedHex, utxos: [{ txid: "22".repeat(32), vout: 1, value: 30000 + 700, index: 0 }], to, amount: 30000, feeRate: 5, changeIndex: 0 });
  if (btcjs.Transaction.fromHex(d.hex).outs.length !== 1 || d.change !== 0) fail("dust change should be dropped");
  console.log("SEND MATCH: signed, decodes, amounts add up, refusals hold");
}
