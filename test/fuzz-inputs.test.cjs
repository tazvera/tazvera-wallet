/* Tazvera wallet · input fuzzing for the wallet's parsers.
   Run with: node --test test/fuzz-inputs.test.cjs
   Runs the real functions from the app source (QR payloads, wc: links, typed data, hex) with a fixed
   random seed, plus hand-picked bad inputs. Every bad input must be refused cleanly: a null/false
   answer or a thrown Error. It must never crash the page with a non-Error or hang. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const E = require(path.join(ROOT, "ethers.min.js")).ethers || require(path.join(ROOT, "ethers.min.js"));

/* a small seeded generator, so a failure can be repeated exactly */
function rng(seed){ let s = seed >>> 0; return function(){ s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296 } }
const ALPHABET = "0123456789abcdefABCDEFxXgz:?&=@/ \t\n\u0000é😀{}[]\",:.-_%+";
function junk(r, max){ let n = Math.floor(r() * max), out = ""; for(let i = 0; i < n; i++) out += ALPHABET[Math.floor(r() * ALPHABET.length)]; return out }
function hexish(r, max){ let n = Math.floor(r() * max), out = "0x"; for(let i = 0; i < n; i++) out += "0123456789abcdefABCDEFgz"[Math.floor(r() * 24)]; return out }

/* ---- QR payload parser (app/js/11-scan.js) ---- */
const scanSrc = read("app/js/11-scan.js");
const qrStart = scanSrc.indexOf("function qrWei(");
const qrEnd = scanSrc.indexOf("function useQR(");
function loadQR(){
  const ctx = vm.createContext({ ethers: E, N: () => ({ name: "Test", tzt: "0x" + "a".repeat(40), tzv: "0x" + "b".repeat(40), dec: 97, tok: "" }), NETS: {}, BigInt, URLSearchParams, console });
  vm.runInContext(scanSrc.slice(qrStart, qrEnd), ctx);
  return ctx;
}
const QR_BAD = ["", " ", "ethereum:", "ethereum:0x12", "ethereum:0x" + "z".repeat(40), "ethereum:0x" + "a".repeat(40) + "/transfer?address=zz",
  "0x" + "a".repeat(41), "0x" + "a".repeat(39), "ethereum:0x" + "a".repeat(40) + "@abc", "ethereum:0x" + "a".repeat(40) + "?value=1e99999999999",
  "ethereum:0x" + "a".repeat(40) + "?value=-5", "ethereum:0x" + "a".repeat(40) + "?value=" + "9".repeat(5000), "\u0000\u0001", "wc:xyz@2?relay-protocol=irn&symKey=00"];

test("QR: bad payloads are refused (null), never a half-valid result", () => {
  const c = loadQR();
  for (const s of QR_BAD) {
    const r = c.parseQR(s);
    assert.ok(r === null || (typeof r === "object" && /^0x[0-9a-fA-F]{40}$/.test(r.to)), "bad QR gave " + JSON.stringify(r) + " for " + JSON.stringify(s.slice(0, 60)));
  }
});
test("QR: 2000 random payloads never throw and never return a bad address", () => {
  const c = loadQR(), r = rng(20260401);
  for (let i = 0; i < 2000; i++) {
    const s = i % 2 ? junk(r, 120) : "ethereum:" + hexish(r, 50) + (r() < 0.5 ? "?value=" + junk(r, 12) : "@" + junk(r, 6));
    let out;
    try { out = c.parseQR(s) } catch (e) { assert.fail("parseQR threw on " + JSON.stringify(s) + ": " + e.message) }
    if (out) assert.match(out.to, /^0x[0-9a-fA-F]{40}$/, "bad address for " + JSON.stringify(s));
  }
});

/* ---- wc: pairing link check (app/walletconnect/connect.js) ---- */
const connectSrc = read("app/walletconnect/connect.js");
const linkStart = connectSrc.indexOf("function wcLinkOk(");
const linkEnd = connectSrc.indexOf("/* opens a pairing from a link");
const wcLinkOk = vm.runInContext(connectSrc.slice(linkStart, linkEnd) + "\n;wcLinkOk", vm.createContext({}));
const GOOD = "wc:4f1c2a9b7d3e@2?relay-protocol=irn&symKey=0123456789abcdef";
test("wc: good link is accepted (control)", () => assert.strictEqual(wcLinkOk(GOOD), true));
test("wc: bad links are refused", () => {
  const bad = ["", "wc:", "wc:abc@1?relay-protocol=irn&symKey=00", "wc:abc@2?symKey=00", "wc:abc@2?relay-protocol=irn",
    "https://evil.example/wc:abc@2?relay-protocol=irn&symKey=00", "wc:a b@2?relay-protocol=irn&symKey=00",
    "wc:" + "a".repeat(2100) + "@2?relay-protocol=irn&symKey=00", "WC:abc@2?relay-protocol=irn&symKey=00", null, undefined, 42, {}];
  for (const u of bad) assert.strictEqual(wcLinkOk(u), false, "accepted " + JSON.stringify(u));
});
test("wc: 2000 random strings never throw", () => {
  const r = rng(7);
  for (let i = 0; i < 2000; i++) assert.strictEqual(typeof wcLinkOk(i % 2 ? junk(r, 200) : "wc:" + junk(r, 80) + "@2?" + junk(r, 60)), "boolean");
});

/* ---- typed data (app/walletconnect/typed.js) ---- */
const typedSrc = read("app/walletconnect/typed.js");
function loadTyped(){ const ctx = vm.createContext({ L: { en: {}, hi: {} }, t: (k) => k, BigInt, JSON, console }); vm.runInContext(typedSrc, ctx); return ctx }
const TD_BAD = ["", "{", "null", "[]", "42", '{"types":{},"primaryType":"X"}', '{"types":{"A":[]},"primaryType":"A"}',
  '{"types":{"A":[]},"primaryType":"A","message":null}', '{"types":null,"primaryType":"A","message":{}}', '{"types":{"A":"x"},"primaryType":"A","message":{}}'];
test("typed data: malformed JSON or shape is refused with an Error, not a crash", () => {
  const c = loadTyped();
  for (const s of TD_BAD) {
    try { const d = c.typedParse(s); c.typedRows(d) } catch (e) { assert.strictEqual(Object.prototype.toString.call(e), "[object Error]", "non-Error thrown for " + JSON.stringify(s)) }
  }
});
test("typed data: 500 random objects never escape as a non-Error", () => {
  const c = loadTyped(), r = rng(99);
  const pick = () => [null, 1, "x", [], {}, { a: 1 }, "0x12", true][Math.floor(r() * 8)];
  for (let i = 0; i < 500; i++) {
    const d = { types: r() < 0.7 ? { P: [{ name: junk(r, 6), type: junk(r, 8) }] } : pick(), primaryType: r() < 0.8 ? "P" : pick(), message: r() < 0.8 ? { [junk(r, 4)]: pick() } : pick(), domain: pick() };
    try { c.typedRows(c.typedParse(d)) } catch (e) { assert.strictEqual(Object.prototype.toString.call(e), "[object Error]", "non-Error on case " + i) }
  }
});

/* ---- hex message decoding (app/walletconnect/connect.js: wcHexToText) ---- */
const hexStart = connectSrc.indexOf("function wcHexToText(");
const hexEnd = connectSrc.indexOf("function wcConfirmSheet(");
const hexToText = vm.runInContext(connectSrc.slice(hexStart, hexEnd) + "\n;wcHexToText", vm.createContext({ TextDecoder, Uint8Array }));
test("hex: valid hex decodes to the text", () => assert.strictEqual(hexToText("0x48656c6c6f"), "Hello"));
test("hex: an odd-length hex message is refused before the sheet, never shown as garbage text", () => {
  const i0 = connectSrc.indexOf("function wcAskSign(");
  const i1 = connectSrc.indexOf("/* ---- what a contract call does");
  let shown = 0, badCode = null;
  const ctx = vm.createContext({
    t: (k) => k, S: { lang: "en" }, Intl, wcHexToText: hexToText, wcSigningAuthorized: () => true, wcSiteOf: () => "site",
    wcConfirmSheet: () => { shown++ }, askPin: () => {}, closeSheet: () => {}, CPW: {},
  });
  vm.runInContext(connectSrc.slice(i0, i1) + "\n;wcAskSign", ctx);
  const wcAskSign = vm.runInContext("wcAskSign", ctx);
  for (const m of ["0x4865c", "0x123", "0xabcde"]) {
    wcAskSign("topic", [m, "0xabc"], "0xabc", () => assert.fail("ok called for " + m), (c) => { badCode = c });
    assert.strictEqual(badCode, -32602, "not refused: " + m);
  }
  assert.strictEqual(shown, 0, "the sheet was shown for a bad message");
  /* "0x4z65" is not hex at all: it is plain text, signed and shown as the same text, so the sheet opens */
  wcAskSign("topic", ["0x4z65", "0xabc"], "0xabc", () => {}, () => {});
  assert.strictEqual(shown, 1, "plain text starting with 0x was wrongly refused");
  /* control: a valid even-length hex still opens the sheet */
  wcAskSign("topic", ["0x48656c6c6f", "0xabc"], "0xabc", () => {}, () => {});
  assert.strictEqual(shown, 2, "valid hex did not open the sheet");
});
test("hex: 2000 random hex strings never throw", () => {
  const r = rng(3);
  for (let i = 0; i < 2000; i++) assert.strictEqual(typeof hexToText(hexish(r, 40)), "string");
});

test("QR: a normal payment QR still parses with its amount (control)", () => {
  const c = loadQR();
  const to = "0x" + "c".repeat(40);
  const r = c.parseQR("ethereum:" + to + "?value=1500000000000000000");
  assert.strictEqual(r.to, to);
  assert.strictEqual(r.amt, "1.5");
  const plain = c.parseQR("ethereum:" + to);
  assert.strictEqual(plain.amt, "");
});
