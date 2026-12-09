// Small prices keep their significant digits (0.0000333 must not show as 0.00). 1 and above use money().
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const core = fs.readFileSync(path.join(__dirname, '..', 'app/js/02-core.js'), 'utf8');
const exp = fs.readFileSync(path.join(__dirname, '..', 'app/js/24-explore.js'), 'utf8');

test('pxMoney is defined once, in the shared core, and the market rows use it', () => {
  assert.match(core, /function pxMoney\(p\)/);
  assert.match(exp, /esc\(pxMoney\(p\)\)/);
});

test('pxMoney: three significant digits, 2 to 10 decimals; 1 and above defer to money()', () => {
  assert.match(core, /Math\.abs\(v\)>=1\)return money\(p\)/);
  assert.match(core, /Math\.min\(10,Math\.max\(2,/);
});
