/* Shardeum mainnet: 5 community tokens shown by default (9 hidden), marked "Not verified", no logo, no letter, not in the verified list. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const cfg = read("app/js/00-config.js");
const core = read("app/js/02-core.js");

const line = /^var EXTRA_UNVERIFIED_LIST=(.*);$/m.exec(cfg);
assert.ok(line, "EXTRA_UNVERIFIED_LIST is defined");
const list = JSON.parse(line[1])["0x1fb6"];
const hiddenLine = /^var EXTRA_UNVERIFIED_HIDDEN=(.*);$/m.exec(cfg);
assert.ok(hiddenLine, "EXTRA_UNVERIFIED_HIDDEN is defined");
const hidden = JSON.parse(hiddenLine[1])["0x1fb6"];

test("shown by default: the top 5 by holders; the other 9 are hidden; 18 decimals, unique addresses", () => {
  assert.equal(list.length, 5);
  assert.equal(hidden.length, 9);
  assert.deepEqual(list.map((t) => t.symbol), ["TRUMP", "12", "CAT", "DOGESHM", "SPCX"]);
  const all = list.concat(hidden);
  const addrs = all.map((t) => t.address.toLowerCase());
  assert.equal(new Set(addrs).size, 14, "no duplicates");
  for (const t of all) {
    assert.match(t.address, /^0x[0-9a-fA-F]{40}$/);
    assert.equal(t.decimals, 18);
    assert.equal(typeof t.symbol, "string");
  }
});

test("none of them is in the verified list or the Trust Wallet list", () => {
  const verified = JSON.parse(/^var EXTRA_TOKEN_LIST=(.*);$/m.exec(cfg)[1])["0x1fb6"].map((t) => t.address.toLowerCase());
  for (const t of list.concat(hidden)) assert.ok(!verified.includes(t.address.toLowerCase()), t.symbol);
});

test("the list is merged by customs() on one line, verified entries first, duplicates removed", () => {
  const custom = /^function customs\(\).*$/m.exec(core);
  assert.ok(custom, "customs() is on one line");
  assert.match(custom[0], /EXTRA_UNVERIFIED_LIST\[n\.chainId\]/);
  assert.match(custom[0], /listed\.concat\(unv,top,l\)/);
});

test("unverified tokens: no verified mark, no letter, no logo file", () => {
  assert.match(core, /noLetter:!!c\.unv/);
  assert.match(core, /\(k\.sol\|\|k\.noLetter\?'':'<b style="font-size:13px">'/);
  const v = fs.readFileSync(path.join(root, "app/js/26-v8-trust.js"), "utf8");
  assert.match(v, /function isVer\(k\)\{if\(!k\)return false;if\(k\.id==='native'\|\|k\.id==='tzt'\|\|k\.id==='tzv'\)return true;/);
  assert.match(v, /return !!TV\[key\]\}/);
  assert.doesNotMatch(v, /0x1fb6/, "Shardeum has no server verdict, so no tick there");
  for (const t of list) assert.ok(!fs.existsSync(path.join(root, "app/assets/tokens/" + t.address.toLowerCase() + ".png")), t.symbol);
});

test("the total balance does not include these tokens (EVM total is the native balance only)", () => {
  assert.match(core, /tot=n\.kind==="solana"\?solTotal\(\):n\.kind==="bitcoin"\?btcTotal\(\):(?:n\.kind==="tron"\?tronTotal\(\):)?\(\(S\.bal!=null&&px!=null&&!n\.test\)\?S\.bal\*px:null\)/);
});

test("the unverified badge is an amber warning icon only, no word on the row", () => {
  const v = read("app/js/26-v8-trust.js");
  assert.match(v, /class="ub" title="'\+esc\(t\("unv"\)\)\+'" aria-label="'\+esc\(t\("unv"\)\)\+'">⚠<\/span>/);
  const css = read("app/css/app.css");
  assert.match(css, /\.ub\{[^}]*color:#B45309/);
});

test("on Shardeum only TZV and the native token get the green tick; listed QNTM/STM do not", () => {
  const v = read("app/js/26-v8-trust.js");
  assert.doesNotMatch(v, /!!k\.listed/, "the hand-written listed flag no longer gives the tick");
});
