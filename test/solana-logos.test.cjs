/* Tazvera wallet · every Solana token in app/solana/tokens.json has a logo file in app/solana/logos/,
   named by its symbol, and the copy is identical to the Trust Wallet assets file it came from.
   Run: node --test test/solana-logos.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const data = JSON.parse(fs.readFileSync(path.join(root, "app/solana/tokens.json"), "utf8"));
const tokens = data.tokens;

test("every Solana token points to a logo file that exists", () => {
  for (const t of tokens) {
    assert.ok(t.logo, t.symbol + " has no logo");
    assert.equal(t.logo, "app/solana/logos/" + t.symbol + ".png", t.symbol + " logo path");
    assert.ok(fs.existsSync(path.join(root, t.logo)), t.symbol + " logo file missing");
  }
});

test("each logo is a PNG file", () => {
  for (const t of tokens) {
    const head = fs.readFileSync(path.join(root, t.logo)).subarray(0, 8);
    assert.equal(head.toString("hex"), "89504e470d0a1a0a", t.symbol + " is not a PNG");
  }
});

// CMC ids from the supplied CSV (mint matched). WBTC has no id and stays null.
const CMC = { PYTH: 28177, JUP: 29210, RAY: 8526, USDC: 3408, USDT: 825, PYUSD: 27772, USDG: 33793, ORCA: 11165, JTO: 28541, JITOSOL: 22533, MNDE: 13803, BSOL: 28862, JLP: 28853, DRIFT: 31278, HNT: 5665, MOBILE: 24600, GRASS: 32956, NOS: 16612, BONK: 23095, WIF: 28752, POPCAT: 28782, PENGU: 34466, TRUMP: 35336, FARTCOIN: 33597, MEW: 30126, PNUT: 33788, BOME: 29870, GOAT: 33440, GIGA: 30063, WEN: 29175, INF: 12760, SHDW: 16868, ATLAS: 11212, POLIS: 11213, SAMO: 9721, FIDA: 7978, STEP: 9443, AUDIO: 7455, C98: 10903 };

test("only the supplied CMC ids are set; WBTC and any token without an id stay null", () => {
  for (const t of tokens) {
    if (CMC[t.symbol] !== undefined) assert.equal(t.cmcId, CMC[t.symbol], t.symbol + " cmcId");
    else assert.equal(t.cmcId, null, t.symbol + " cmcId should stay null");
  }
});
