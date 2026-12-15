// Runs the built Tron bundle the way the browser does (no Node globals) and checks it against an independent derivation.
// Phrase: 11 x "abandon" + "about", path m/44'/195'/0'/0/0.
// The reference uses ethers (its own BIP32 and secp256k1), then converts the EVM-style address to Tron base58 with the bundle's TronWeb.
const path = require("node:path"); const fs = require("node:fs"), vm = require("node:vm"), crypto = require("node:crypto");
const { HDNodeWallet, Mnemonic } = require("ethers");
const code = fs.readFileSync(path.join(__dirname, "../app/tron/tazvera-tron.js"), "utf8");
const ctx = { window: {}, console, TextEncoder, TextDecoder, atob, crypto: crypto.webcrypto };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx, { filename: "tazvera-tron.js" });
const tron = ctx.window.TAZVERA_TRON;
const phrase = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const seedHex = crypto.pbkdf2Sync(phrase, "mnemonic", 2048, 64, "sha512").toString("hex");

// reference: ethers derives the key, then the Tron base58 address is built from the same 20 bytes
const ref = HDNodeWallet.fromSeed(Buffer.from(seedHex, "hex")).derivePath("m/44'/195'/0'/0/0");
const evm = ref.address.slice(2).toLowerCase();
const TronWeb = require("tronweb").TronWeb;
const want = TronWeb.address.fromHex("41" + evm);

const addr = tron.tronAddress(seedHex, 0);
console.log("address:", addr, "reference:", want);
if (addr !== want) { console.log("NO MATCH"); process.exit(1); }
if (!tron.isValidTronAddress(addr) || tron.isValidTronAddress("TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6x") || tron.isValidTronAddress("0x" + evm)) { console.log("validator wrong"); process.exit(1); }
if (tron.tronAddress(seedHex, 1) === addr) { console.log("index 1 must differ"); process.exit(1); }
console.log("MATCH");
