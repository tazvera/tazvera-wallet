// Explore: a price under 1 keeps its decimals (it used to show as 0.00). Prices of 1 and above use money().
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '..', 'app/js/24-explore.js'), 'utf8');

test('the market row price uses pxMoney', () => {
  assert.match(src, /function pxMoney\(p\)/);
  assert.match(src, /esc\(pxMoney\(p\)\)/);
});

test('pxMoney keeps 2 to 8 decimals for small prices and defers to money() for 1 and above', () => {
  assert.match(src, /Math\.abs\(v\)>=1\)return money\(p\)/);
  assert.match(src, /Math\.min\(8,Math\.max\(2,/);
});
