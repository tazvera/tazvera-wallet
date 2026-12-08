// Every sheet (except PIN lock sheets) uses one frame: title on top, middle scrolls, button row at the bottom.
const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const js = fs.readFileSync(path.join(root, 'app/js/30-render-boot.js'), 'utf8');
const css = fs.readFileSync(path.join(root, 'app/css/app.css'), 'utf8');

test('sheet() applies sheetFrame to non-lock sheets', () => {
  assert.match(js, /function sheetFrame\(el\)/);
  assert.match(js, /if\(!lock\)sheetFrame\(\$\("sheet"\)\)/);
});

test('sheetFrame keeps the title and the bottom button row outside the scrolling middle', () => {
  assert.match(js, /classList\.contains\("pinlock"\)/);
  assert.match(js, /className="shb"|\.className="shb"/);
});

test('CSS: the middle scrolls, the bottom row is not scrolled away', () => {
  assert.match(css, /\.sheet:not\(\.pinlock\)\{display:flex;flex-direction:column;overflow:hidden\}/);
  assert.match(css, /\.sheet:not\(\.pinlock\)>\.shb\{flex:1 1 auto;min-height:0;overflow-y:auto/);
});
