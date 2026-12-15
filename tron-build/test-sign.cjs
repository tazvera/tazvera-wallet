// Tron signing and the transfer check, run the way the browser runs the bundle (no Node globals).
// 1) the signature equals tronweb's own signature for the same key and id, and recovers to the wallet's Tron address
// 2) a transfer is accepted only when its id is the hash of its raw data and the raw data carries exactly the approved transfer
const path = require("node:path"); const fs = require("node:fs"), vm = require("node:vm"), crypto = require("node:crypto");
const { HDNodeWallet } = require("ethers");
const T = require("tronweb"); const TW = T.TronWeb;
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
const txid = crypto.createHash("sha256").update("tazvera tron test").digest("hex");
const sig = tron.tronSignTxid(seedHex, 0, txid);
const want = T.utils.crypto.ECKeySign(Buffer.from(txid, "hex"), Buffer.from(privHex, "hex"));
if (sig.length !== 130) fail("signature is " + sig.length / 2 + " bytes, want 65");
if (sig.toLowerCase() !== want.toLowerCase()) fail("signature differs from tronweb's:\n " + sig + "\n " + want);
const rec = T.utils.crypto.ecRecover(txid, sig);
if (TW.address.fromHex(rec.replace(/^0x/, "")) !== address && rec !== address) fail("recovered " + rec + " is not " + address);
console.log("signature: MATCH tronweb, recovers to the wallet address");
try { tron.tronSignTxid(seedHex, 0, "ab"); fail("a short id was signed"); } catch (e) { /* refused, as it should be */ }

// 2) transfer check: a raw transaction that carries transfer(to, amount) on the contract
const contract = "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t"; // USDT
const to = "TUEZSdKsoDHQMeZwihtdoBiN46zxhGWYdH";
const body = (a) => TW.address.toHex(a).slice(2).toLowerCase();
const word = (h) => h.padStart(64, "0");
const callHex = "a9059cbb" + word(body(to)) + word((1000000n).toString(16)); // 1 USDT (6 decimals)
const raw = "0a0208012208" + "00".repeat(8) + "5a" + "ae01" + "41" + body(address) + "41" + body(contract) + callHex + "1234";
const rawTxid = crypto.createHash("sha256").update(Buffer.from(raw, "hex")).digest("hex");
const ok = { rawHex: raw, txid: rawTxid, contract, to, amount: "1000000" };
if (tron.tronCheckTransfer(ok) !== true) fail("the correct transfer was refused");
const cases = {
  "amount changed": { ...ok, amount: "2000000" },
  "recipient changed": { ...ok, to: "TAFjULxiVgT4qWk6UZwjqwZXTSaGaqnVp4" },
  "contract changed": { ...ok, contract: "TAFjULxiVgT4qWk6UZwjqwZXTSaGaqnVp4" },
  "id is not the hash of the raw data": { ...ok, txid: "00".repeat(32) },
  "a second transfer added": ((r2) => ({ ...ok, rawHex: r2, txid: crypto.createHash("sha256").update(Buffer.from(r2, "hex")).digest("hex") }))(raw + "a9059cbb" + word(body(address)) + word("5")),
  "zero amount": { ...ok, amount: "0" },
  "amount not a number": { ...ok, amount: "1e6" },
  "odd hex": { ...ok, rawHex: raw + "0" },
};
for (const [name, c] of Object.entries(cases)) if (tron.tronCheckTransfer(c) !== false) fail("accepted: " + name);
console.log("transfer check: accepts the approved transfer, refuses " + Object.keys(cases).length + " changed versions");
console.log("ALL MATCH");
