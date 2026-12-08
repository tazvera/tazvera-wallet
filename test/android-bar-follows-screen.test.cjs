// The native top bar hides only while the PIN keypad is on screen, and its state is sent again on every change.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const src = fs.readFileSync(path.join(__dirname, '..', 'app/js/features/apk-top-bar.js'), 'utf8');

test('bar visibility follows the PIN keypad, not the unlock flag', () => {
  assert.match(src, /lockShowing\(\)\s*\{[^}]*\[data-pk\]/);
  assert.match(src, /setBarShown\(!lockShowing\(\)/);
  assert.doesNotMatch(src, /setBarShown\([^)]*CPW\.unlocked/);
});

test('bar state is sent again after DOM changes (MutationObserver on body)', () => {
  assert.match(src, /new MutationObserver\(/);
  assert.match(src, /observe\(document\.body,\{childList:true,subtree:true\}\)/);
});
