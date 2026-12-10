// Settings: a short main list (Alerts and Security are sub-pages), Activity gone from Settings,
// Diagnostics and the log only behind five taps on About.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const set = fs.readFileSync(path.join(__dirname, '..', 'app/js/25-settings.js'), 'utf8');
const top = fs.readFileSync(path.join(__dirname, '..', 'app/js/30-render-boot.js'), 'utf8');

test('Settings main list: Alerts and Security are rows that open sub-pages', () => {
  assert.match(set, /r\("bell",t\("setAlertsT"\),chev,'data-setsub="alerts"'\)/);
  assert.match(set, /r\("shield",t\("setSecurityT"\),chev,'data-setsub="sec"'\)/);
});

test('Settings main list has no Activity row and no Diagnostics or log', () => {
  const main = set.slice(set.indexOf('var gen='), set.indexOf('return \'<div class="tb">'));
  assert.doesNotMatch(main, /data-tab="act"/);
  assert.doesNotMatch(set, /wcDiagHTML\(\)\+diagLogHTML\(\)/);
});

test('Diagnostics opens after five quick taps on About', () => {
  assert.match(top, /function aboutTap\(\)/);
  assert.match(top, /ABT\.n>=5/);
  assert.match(top, /if\(d\.about\)\{aboutTap\(\);return\}/);
});
