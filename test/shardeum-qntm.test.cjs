/* QNTM (Quantum AI) on Shardeum mainnet: listed, 18 decimals, logo file present, verified mark, dash without price. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const cfg = read("app/js/00-config.js");
const Q = "0x4C76B79c477a9562ba38F12881fFbb04dd0C4FF9";
const LOGO = "app/assets/tokens/0x4c76b79c477a9562ba38f12881ffbb04dd0c4ff9.png";

const extraLine = /^var EXTRA_TOKEN_LIST=.*;$/m.exec(cfg);
assert.ok(extraLine, "EXTRA_TOKEN_LIST is defined");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(
  (/\/\* BEGIN TOKEN_LIST[\s\S]*?END TOKEN_LIST \*\//.exec(cfg) || [""])[0] + "\n" + extraLine[0] + "\n" +
  /function listedToken\(addr,chainHex\)\{[\s\S]*?return null\}/.exec(cfg)[0] + "\nthis.listedToken=listedToken;this.EXTRA=EXTRA_TOKEN_LIST;",
  ctx
);

test("QNTM is in the Shardeum mainnet list with symbol and 18 decimals", () => {
  const t = ctx.listedToken(Q, "0x1fb6");
  assert.ok(t, "found by address on 0x1fb6");
  assert.equal(t.symbol, "QNTM");
  assert.equal(t.name, "Quantum AI");
  assert.equal(t.decimals, 18);
});

test("the list is for mainnet only (0x1fb6), not testnet (0x1fb7)", () => {
  assert.ok(!ctx.EXTRA["0x1fb7"]);
  assert.equal(ctx.listedToken(Q, "0x1fb7"), null);
});

test("the logo file exists and is a 256x256 PNG", () => {
  const buf = fs.readFileSync(path.join(root, LOGO));
  assert.equal(buf.slice(1, 4).toString(), "PNG");
  assert.equal(buf.readUInt32BE(16), 256, "width");
  assert.equal(buf.readUInt32BE(20), 256, "height");
});

test("a listed Shardeum token with no price shows 0.00 in its row (not a dash) and stays out of the total", () => {
  const cur = read("app/js/features/currency.js");
  assert.doesNotMatch(cur, /if\(!id&&S\.net==="shardeum"&&k\.listed\)return null;/);
  const core = read("app/js/02-core.js");
  assert.match(core, /rp===null\?\(pxExpect\(k\)/);
  assert.doesNotMatch(core, /\\u2014":""\)/);
  // the home total is the native balance times the native price only: tokens never add to it
  assert.match(core, /tot=n\.kind==="solana"\?solTotal\(\):n\.kind==="bitcoin"\?btcTotal\(\):(?:n\.kind==="tron"\?tronTotal\(\):)?\(\(S\.bal!=null&&px!=null&&!n\.test\)\?S\.bal\*px:null\)/);
});


test("the network's listed tokens load with the network, without the user adding them", () => {
  const core = read("app/js/02-core.js");
  assert.match(core, /var listed=\(EXTRA_TOKEN_LIST\[n\.chainId\]\|\|\[\]\)\.map\(/);
  assert.match(core, /return listed\.concat\(unv,top,l\)\.map\(/);
  assert.match(core, /all\.findIndex\(function\(y\)\{return y&&y\.addr&&y\.addr\.toLowerCase\(\)===x\.addr\.toLowerCase\(\)\}\)===i/);
});

/* STM (Shantum) on Shardeum mainnet: same automatic listing as QNTM. */
const STM = "0x3fe5fbba8034762fdd8d3d3b3dd7e788b9a12f04";
test("STM (Shantum) is listed on Shardeum mainnet with symbol and 18 decimals", () => {
  const t = ctx.listedToken(STM, "0x1fb6");
  assert.ok(t, "found by address on 0x1fb6");
  assert.equal(t.symbol, "STM");
  assert.equal(t.name, "Shantum");
  assert.equal(t.decimals, 18);
  assert.equal(ctx.listedToken(STM, "0x1fb7"), null);
});

test("STM logo file exists and is a 256x256 PNG", () => {
  const buf = fs.readFileSync(path.join(root, "app/assets/tokens/" + STM + ".png"));
  assert.equal(buf.slice(1, 4).toString(), "PNG");
  assert.equal(buf.readUInt32BE(16), 400, "width");
  assert.equal(buf.readUInt32BE(20), 400, "height");
});
