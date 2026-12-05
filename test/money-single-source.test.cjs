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
const GEOMETRY_ONLY = new Set(["app/js/features/chart.js"]);

function walk(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap(e =>
    e.isDirectory() ? walk(path.join(dir, e.name)) : [path.join(dir, e.name)]);
}
const files = walk(path.join(ROOT, "app")).filter(f => f.endsWith(".js"))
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
  const line = core.split("\n").find(l => l.startsWith("function money("));
  const ctx = { curC: () => cur, isFinite, Number, NaN };
  vm.createContext(ctx);
  vm.runInContext(line + ";this.money=money;", ctx);
  return ctx.money;
}
const inr = loadMoney("inr");
const usd = loadMoney("usd");
const en = v => Number(v).toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

test("money(): symbol from Settings, two decimals, Indian grouping", () => {
  assert.equal(inr(0), "₹ 0.00");
  assert.equal(inr(1234.5), "₹ 1,234.50");
  assert.equal(usd(1234.5), "$ 1,234.50");
  assert.equal(inr(0.5), "₹ 0.50");
  assert.equal(inr(549994800), "₹ " + en(549994800));
});

test("money(): missing value is an em dash, never empty", () => {
  for (const v of [null, undefined, NaN, "", Infinity]) {
    assert.equal(inr(v), "₹ —");
    assert.equal(usd(v), "$ —");
  }
});

test("money(): quantity with unit, percent without space", () => {
  assert.equal(inr(549994800, "TZV"), en(549994800) + " TZV");
  assert.equal(inr(0, "ETH"), "0.00 ETH");
  assert.equal(inr(1.2, "%"), "1.20%");
  assert.equal(inr(0, ""), "0.00");
  assert.equal(inr(null, "TZV"), "—");
});
