/* Tron built-in token list: shown to every user, matched by address. Run: node --test test/tron-token-list.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const crypto = require("node:crypto");

const root = path.join(__dirname, "..");
const listSrc = fs.readFileSync(path.join(root, "app", "tron", "tron-token-list.js"), "utf8");
const tokSrc = fs.readFileSync(path.join(root, "app", "tron", "tron-tokens.js"), "utf8");
const ALPH = "123456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

function checksumOk(a) {
  if (!/^T[1-9A-HJ-NP-Za-km-z]{33}$/.test(a)) return false;
  let n = 0n;
  for (const c of a) n = n * 58n + BigInt(ALPH.indexOf(c));
  let hex = n.toString(16); if (hex.length % 2) hex = "0" + hex;
  const raw = Buffer.from(hex, "hex");
  if (raw.length !== 25 || raw[0] !== 0x41) return false;
  const sum = crypto.createHash("sha256").update(crypto.createHash("sha256").update(raw.subarray(0, 21)).digest()).digest().subarray(0, 4);
  return sum.equals(raw.subarray(21));
}

const listCtx = { };
vm.createContext(listCtx);
vm.runInContext(listSrc + ";this.list=TRON_BUILTIN;", listCtx);
const LIST = Array.from(listCtx.list);

test("the built-in list has the 11 tokens from the file, each with a valid address", () => {
  assert.equal(LIST.length, 11);
  for (const t of LIST) assert.ok(checksumOk(t.address), "checksum " + t.symbol);
});

test("no address appears twice, no symbol is TRX, decimals are whole numbers", () => {
  const addrs = LIST.map(t => t.address.toLowerCase());
  assert.equal(new Set(addrs).size, LIST.length);
  for (const t of LIST) {
    assert.notEqual(t.symbol.toUpperCase(), "TRX");
    assert.ok(Number.isInteger(t.decimals) && t.decimals >= 0 && t.decimals <= 36, t.symbol);
    assert.ok(Number.isInteger(t.cmcId) && t.cmcId > 0, "cmc id " + t.symbol);
    assert.ok(t.name && t.name.length > 0, "name " + t.symbol);
  }
});

test("the first token is USDT with 6 decimals, as in the file", () => {
  assert.deepStrictEqual({ s: LIST[0].symbol, a: LIST[0].address, d: LIST[0].decimals }, { s: "USDT", a: "TR7NHqjeKQxGTCi8q8ZY4pL8otSzgjLj6t", d: 6 });
});

/* the app side: tronCustoms() = built-in tokens + the user's own, once per address */
function customsWith(custom) {
  const ctx = { ls: (k, d) => (k === "customTokens" ? custom : d), TRON_BUILTIN: LIST, console };
  vm.createContext(ctx);
  vm.runInContext(listSrc + "\n" + tokSrc + "\n;this.out=tronCustoms();", ctx);
  return Array.from(ctx.out);
}

test("tronCustoms includes every built-in token, marked as built-in", () => {
  const out = customsWith([]);
  assert.equal(out.length, 11);
  assert.ok(out.every(x => x.net === "tron" && x.builtin === true));
});

test("a token the user already added with a built-in address appears once", () => {
  const out = customsWith([{ addr: "tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t", symbol: "USDT", net: "tron", decimals: 6 }]);
  assert.equal(out.length, 11);
  assert.equal(out.filter(x => x.addr.toLowerCase() === "tr7nhqjekqxgtci8q8zy4pl8otszgjlj6t").length, 1);
});

test("the user's own tokens are kept, other networks' tokens are ignored", () => {
  const own = { addr: "TYLdVJRw9UEBu53ujnTYi8ZR6zLbRg28LK", symbol: "OWN", net: "tron", decimals: 6 };
  const other = { addr: "TYLdVJRw9UEBu53ujnTYi8ZR6zLbRg28LK", symbol: "EVM", net: "ethereum", decimals: 6 };
  const out = customsWith([own, other]);
  assert.equal(out.length, 12);
  assert.ok(out.some(x => x.symbol === "OWN"));
  assert.ok(!out.some(x => x.symbol === "EVM"));
});
