/* Tazvera wallet · one family for English and Hindi: Poppins everywhere (its Devanagari part is in fonts.css).
   No screen switches to Mukta for Hindi. IBM Plex Mono stays for addresses and code only (on purpose).
   Run: node --test test/one-font-family.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = (p) => fs.readFileSync(path.join(__dirname, "..", p), "utf8");
const css = read("app/css/app.css");

test("the Hindi language does not switch the font", () => {
  assert.doesNotMatch(css, /html\[lang="hi"\][^{]*\{[^}]*font-family:Mukta/);
  assert.doesNotMatch(css, /font-family:\s*Mukta/);
});

test("the base font is Poppins", () => {
  assert.match(css, /html,body\{margin:0;background:var\(--bg\);color:var\(--tx\);font-family:Poppins,system-ui,sans-serif\}/);
});

test("the Poppins Devanagari part stays in fonts.css (Hindi uses it)", () => {
  const fonts = read("app/fonts/fonts.css");
  assert.match(fonts, /@font-face\{font-family:Poppins;font-weight:400;[^}]*base64/);
});
