// Runs the built bundle the way the browser does (no Node globals) and checks a public test vector.
// BIP-39 test phrase (11 x "abandon" + "about"), path m/44'/501'/0'/0'.
const path = require("node:path"); const fs = require("node:fs"), vm = require("node:vm"), crypto = require("node:crypto");
const code = fs.readFileSync(path.join(__dirname, "../app/solana/tazvera-solana.js"), "utf8");
const ctx = { window: {}, console };
ctx.globalThis = ctx;
vm.createContext(ctx);
vm.runInContext(code, ctx, { filename: "tazvera-solana.js" });
const sol = ctx.window.TAZVERA_SOL;
const phrase = "abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon abandon about";
const seedHex = crypto.pbkdf2Sync(phrase, "mnemonic", 2048, 64, "sha512").toString("hex");
const addr = sol.solanaAddress(seedHex);
const want = "HAgk14JpMQLgt6rVgv7cBQFJWFto5Dqxi472uT3DKpqk";
console.log("address:", addr);
if (addr !== want) { console.log("NO MATCH, expected " + want); process.exit(1); }
console.log("MATCH");
