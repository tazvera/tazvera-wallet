/* Result sheets: shared sheet and rows, status tone, explorer link only when there is a hash. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const panel = fs.readFileSync(path.join(root, "app", "swap", "swap-panel.js"), "utf8");
const css = fs.readFileSync(path.join(root, "app", "swap", "swap.css"), "utf8");

test("every result uses the shared sheet, not the old markup", () => {
  assert.match(panel, /function resultSheet\(title,text,btn,onBtn,hash,tone\)/);
  assert.match(panel, /sheet\(tzSheetHTML\(\{title:title/);
  assert.equal(/tz-swap-go"\s+id=\\"tzSwapDone|class="sht">'\+esc2\(title\)/.test(panel), false);
});

test("the explorer link appears only when there is a hash and opens safely", () => {
  assert.match(panel, /if\(hash\)\{/);
  assert.match(panel, /rel="noopener noreferrer"/);
  assert.match(panel, /PancakeRouter\.info\(\)\.explorer/);
});

test("the pending sheet shows the hash and the status tone is passed through", () => {
  assert.match(panel, /"Pending","Waiting for the chain/);
  assert.match(panel, /tone\)\]|tzInfoRowHTML\("Status",title,tone\)/);
});

test("result styles use tokens only", () => {
  assert.equal(/#[0-9a-fA-F]{3,6}\b/.test(css), false);
});
