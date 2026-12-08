// Import wallet: the word boxes come from PB (phrase-boxes.js). chart.js once declared a global PB=24,
// which replaced the module and made "Import wallet" show no boxes and fail on Continue.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8');

test('chart.js does not declare a global PB (it clashes with the phrase-box module)', () => {
  assert.doesNotMatch(read('app/js/features/chart.js'), /\bPB\b/);
});

test('phrase-boxes.js still defines PB with mount()', () => {
  const src = read('app/js/features/phrase-boxes.js');
  assert.match(src, /var PB\s*=/);
  assert.match(src, /mount\s*[:=(]/);
});

test('New wallet path shows the new 12 words (wBackup), never the import screen', () => {
  const src = read('app/js/22-wallets-help-backup.js');
  const start = src.indexOf('function wAdd(kind)');
  const end = src.indexOf('function wBackup(', start);
  const body = src.slice(start, end);
  const newBranch = body.slice(body.indexOf('if(kind==="new")'), body.indexOf('else{sheet('));
  assert.match(newBranch, /wBackup\(/);
  assert.doesNotMatch(newBranch, /impT|PB\.mount|iPB2/);
});
