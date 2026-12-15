// Tron signing and the transfer check, run the way the browser runs the bundle (no Node globals).
// 1) the signature equals tronweb's own signature for the same key and id, and recovers to the wallet's Tron address
// 2) a token transfer is accepted only when its id is the hash of its raw data, the raw data carries exactly the approved transfer,
//    and it expires within 10 minutes of the clock and pays at most 50 TRX of fee
const path = require("node:path"); const fs = require("node:fs"), vm = require("node:vm"), crypto = require("node:crypto");
const { HDNodeWallet } = require("ethers");
const T = require("tronweb"); const TW = T.TronWeb;
const { tokenRaw, txid } = require(path.join(__dirname, "test-util.cjs"));
const code = fs.readFileSync(path.join(__dirname, "../app/tron/tazvera-tron.js"), "utf8");
const ctx = { window: {}, console, TextEncoder, TextDecoder, atob, crypto: crypto.webcrypto };
ctx.globalThis = ctx; vm.createContext(ctx); vm.runInContext(code, ctx, { filename: "tazvera-tron.js" });
const tron = ctx.window.TAZVERA_TRON;
const fail = (m) => { console.log("FAIL: " + m); process.exit(1); };

const phrase = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const seedHex = crypto.pbkdf2Sync(phrase, "mnemonic", 2048, 64, "sha512").toString("hex");
const ref = HDNodeWallet.fromSeed(Buffer.from(seedHex, "hex")).derivePath("m/44'/195'/0'/0/0");
const privHex = ref.privateKey.slice(2);
const address = tron.tronAddress(seedHex, 0);

// 1) signing
const sigTxid = crypto.createHash("sha256").update("tazvera tron test").digest("hex");
const sig = tron.tronSignTxid(seedHex, 0, sigTxid);
const want = T.utils.crypto.ECKeySign(Buffer.from(sigTxid, "hex"), Buffer.from(privHex, "hex"));
if (sig.length !== 130) fail("signature is " + sig.length / 2 + " bytes, want 65");
if (sig.toLowerCase() !== want.toLowerCase()) fail("signature differs from tronweb's:\n " + sig + "\n " + want);
const rec = T.utils.crypto.ecRecover(sigTxid, sig);
if (TW.address.fromHex(rec.replace(/^0x/, "")) !== address && rec !== address) fail("recovered " + rec + " is not " + address);
console.log("signature: MATCH tronweb, recovers to the wallet address");
try { tron.tronSignTxid(seedHex, 0, "ab"); fail("a short id was signed"); } catch (e) { /* refused, as it should be */ }

// 2) token transfer check: a real TriggerSmartContract that calls transfer(to, amount) on the contract
const NOW = 1800000000000 - 60000;      // the phone's clock for these tests
const MIN = 60 * 1000;
const contract = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"; // USDT
const to = "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH";
const body = (a) => TW.address.toHex(a).slice(2).toLowerCase();
const word = (h) => h.padStart(64, "0");
const build = (over = {}) => tokenRaw(Object.assign({ owner: address, contract, to, amount: "1000000", exp: NOW + MIN, feeLimit: 30000000 }, over));
const raw = build();
const ok = { rawHex: raw, txid: txid(raw), contract, to, amount: "1000000", nowMs: NOW };
if (tron.tronCheckTransfer(ok) !== true) fail("the correct transfer was refused");
const second = build();
const cases = {
  "amount changed": { ...ok, amount: "2000000" },
  "recipient changed": { ...ok, to: "TAFjULxiVgT4qWk6UZwjqwZXTSaGaqnVp4" },
  "contract changed": { ...ok, contract: "TAFjULxiVgT4qWk6UZwjqwZXTSaGaqnVp4" },
  "id is not the hash of the raw data": { ...ok, txid: "00".repeat(32) },
  "zero amount": { ...ok, amount: "0" },
  "amount not a number": { ...ok, amount: "1e6" },
  "odd hex": { ...ok, rawHex: raw + "0" },
  "expires more than 10 minutes away": { ...ok, rawHex: build({ exp: NOW + 11 * MIN }), txid: txid(build({ exp: NOW + 11 * MIN })) },
  "expired more than 10 minutes ago": { ...ok, rawHex: build({ exp: NOW - 11 * MIN }), txid: txid(build({ exp: NOW - 11 * MIN })) },
  "no expiry": { ...ok, rawHex: build({ exp: null }), txid: txid(build({ exp: null })) },
  "fee cap above 50 TRX": { ...ok, rawHex: build({ feeLimit: 60000000 }), txid: txid(build({ feeLimit: 60000000 })) },
  "no fee cap": { ...ok, rawHex: build({ feeLimit: null }), txid: txid(build({ feeLimit: null })) },
  "zero fee cap": { ...ok, rawHex: build({ feeLimit: 0 }), txid: txid(build({ feeLimit: 0 })) },
  "a second transfer appended": { ...ok, rawHex: raw + second.slice(0, 40), txid: txid(raw + second.slice(0, 40)) },
};
for (const [name, c] of Object.entries(cases)) if (tron.tronCheckTransfer(c) !== false) fail("accepted: " + name);
const okFee = { ...ok, rawHex: build({ feeLimit: 50000000 }), txid: txid(build({ feeLimit: 50000000 })) };
if (tron.tronCheckTransfer(okFee) !== true) fail("a fee cap of exactly 50 TRX was refused");
console.log("transfer check: accepts the approved transfer, refuses " + Object.keys(cases).length + " changed versions");
console.log("ALL MATCH");
