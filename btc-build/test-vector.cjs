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
