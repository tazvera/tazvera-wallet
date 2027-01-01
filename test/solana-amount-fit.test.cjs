/* The Solana send amount box grows with its text (it was 2ch wide and got cut off on the left). */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const sol = fs.readFileSync(path.join(__dirname, "..", "app/js/features/solana.js"), "utf8");

test("the amount box is resized as the user types", () => {
  assert.match(sol, /am\.oninput=function\(\)\{fitAmt\(\);solCheckForm\(\)\}/);
});

test("MAX also resizes the amount box", () => {
  assert.match(sol, /am\.value=solMaxStr\(k\?k\.value:"SOL"\);fitAmt\(\)/);
});

test("the amount box is sized once when the page opens", () => {
  assert.match(sol, /fitAmt\(\);\n/);
});
