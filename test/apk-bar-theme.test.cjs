// The native top bar follows the page theme: the page calls TazveraApp.setDark, and the shell has that method.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'app/js/features/apk-top-bar.js'), 'utf8');
const java = fs.readFileSync(path.join(root, 'android/app/src/main/java/app/tazvera/shell/MainActivity.java'), 'utf8');

test('page reports dark mode to the shell', () => {
  assert.match(js, /TazveraApp\.setDark\(/);
});

test('shell exposes setDark and applies the theme to the bar', () => {
  assert.match(java, /@android\.webkit\.JavascriptInterface\s+public void setDark\(boolean on\)/);
  assert.match(java, /private void applyBarTheme\(boolean dark\)/);
  assert.doesNotMatch(java, /bar\.setBackgroundColor\(0xFFF4F6F5\)/);
});
