/* One place formats every number the user sees: money() in app/js/02-core.js.
   These tests fail if any other file formats a number itself (toLocaleString, Intl,
   decimal options, toFixed for display, toPrecision) or brings back the old helpers. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.join(__dirname, "..");
const CORE = "app/js/02-core.js";
/* chart.js uses toFixed only for SVG coordinates (geometry, not display). */
/* tazvera-btc.js is the generated Bitcoin library (bitcoinjs). Its own internal messages use toFixed; the app never shows those numbers. */
const GEOMETRY_ONLY = new Set(["app/js/features/chart.js", "app/bitcoin/tazvera-btc.js", "app/tron/tazvera-tron.js"]);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
/* app/solana/tazvera-solana.js is a built third-party library bundle (checked by its hash in CI), not app code */
const files = walk(path.join(ROOT, "app")).filter(f => f.endsWith(".js") && !f.endsWith(path.join("app", "solana", "tazvera-solana.js")))
  .concat([path.join(ROOT, "wallet.js")])
  .map(f => ({ rel: path.relative(ROOT, f).split(path.sep).join("/"), src: fs.readFileSync(f, "utf8") }));

const RULES = [
  { re: /\.toLocaleString\s*\(/, why: "toLocaleString formats a number outside money()" },
  { re: /\bIntl\.NumberFormat\b/, why: "Intl.NumberFormat formats a number outside money()" },
  { re: /(minimum|maximum)FractionDigits/, why: "decimal options belong only in money()" },
  { re: /\.toPrecision\s*\(/, why: "toPrecision formats a number outside money()" },
  { re: /\b(fmt|inr|cardMoney|exactAmt)\s*\(/, why: "old formatter; use money()" },
];

for (const { rel, src } of files) {
  if (rel === CORE) continue;
  for (const rule of RULES) {
    test(`${rel}: no ${rule.re} (${rule.why})`, () => {
      const hit = src.split("\n").findIndex(line => rule.re.test(line));
      assert.equal(hit, -1, hit >= 0 ? `line ${hit + 1}: ${src.split("\n")[hit].trim().slice(0, 120)}` : "");
    });
  }
  if (!GEOMETRY_ONLY.has(rel)) {
    test(`${rel}: no toFixed for display (use money())`, () => {
      const hit = src.split("\n").findIndex(line => /\.toFixed\s*\(/.test(line));
      assert.equal(hit, -1, hit >= 0 ? `line ${hit + 1}: ${src.split("\n")[hit].trim().slice(0, 120)}` : "");
    });
  }
}

const core = files.find(f => f.rel === CORE).src;
test("money() is defined exactly once, in 02-core.js", () => {
  assert.equal((core.match(/^function money\(/gm) || []).length, 1);
  for (const { rel, src } of files) {
    if (rel !== CORE) assert.equal(/function\s+money\s*\(/.test(src), false, `money defined again in ${rel}`);
  }
});

/* Behaviour: load the real money() and check the rules. */
function loadMoney(cur) {
  /* money() calls pxMoney() for tiny amounts, so both are loaded (pxMoney comes first in 02-core.js) */
  const i = core.indexOf("function pxMoney(p)");
  const fn = core.slice(i, core.indexOf("\nfunction ago(", i));
  const ctx = { curC: () => cur, isFinite, Number, NaN };
  vm.createContext(ctx);
  vm.runInContext(fn + ";this.money=money;", ctx);
  return ctx.money;
}
const inr = loadMoney("inr");
const usd = loadMoney("usd");
const en = (v, d) => Number(v).toLocaleString("en-IN", { minimumFractionDigits: d, maximumFractionDigits: d });

test("money(): currency, two decimals; ₹ Indian grouping, $ western grouping", () => {
  assert.equal(inr(0), "₹ 0.00");
  assert.equal(inr(0.5), "₹ 0.50");
  assert.equal(inr(1234.5), "₹ 1,234.50");
  assert.equal(inr(123456), "₹ 1,23,456.00");
  assert.equal(usd(123456), "$123,456.00");
  assert.equal(usd(1234.5), "$1,234.50");
});

test("money(): missing value is a dash, never empty", () => {
  for (const v of [null, undefined, NaN, "", Infinity]) {
    assert.equal(inr(v), "₹ —");
    assert.equal(usd(v), "$—");
  }
});

test("money(): coin quantity keeps two decimals, six below 0.01, never 0.00 for a non-zero amount", () => {
  assert.equal(inr(0.0003, "ETH"), "0.000300 ETH");
  assert.equal(inr(0.0099, "ETH"), "0.009900 ETH");
  assert.equal(inr(0.01, "ETH"), "0.01 ETH");
  assert.equal(inr(0, "ETH"), "0.00 ETH");
  assert.equal(inr(0.0000001, "ETH"), "<0.000001 ETH");
  assert.equal(inr(549994800, "TZV"), en(549994800, 2) + " TZV");
  assert.equal(inr(null, "TZV"), "—");
  assert.equal(inr(0, ""), "0.00");
});

test("money(): percentage, two decimals, no space before %", () => {
  assert.equal(inr(1.2, "%"), "1.20%");
  assert.equal(inr(-0.5, "%"), "-0.50%");
});
