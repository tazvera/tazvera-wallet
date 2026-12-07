/* Tazvera wallet · one family for English and Hindi: Inter, with Noto Sans Devanagari for Hindi (both in fonts.css).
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

test("the base font is Inter, with Noto Sans Devanagari next", () => {
  assert.match(css, /html,body\{margin:0;background:var\(--bg\);color:var\(--tx\);font-family:"Inter", "Noto Sans Devanagari",system-ui,sans-serif\}/);
});

test("fonts.css has Inter and Noto Sans Devanagari at 400 and 600, from files in this folder", () => {
  const fonts = read("app/fonts/fonts.css");
  for (const [fam, w, file] of [["Inter", 400, "Inter-Regular.woff2"], ["Inter", 600, "Inter-SemiBold.woff2"], ["Noto Sans Devanagari", 400, "NotoSansDevanagari-Regular.woff2"], ["Noto Sans Devanagari", 600, "NotoSansDevanagari-SemiBold.woff2"]]) {
    assert.match(fonts, new RegExp("@font-face\\{font-family:\"" + fam + "\";font-weight:" + w + ";[^}]*font-display:swap;src:url\\(" + file.replace(".", "\\.") + "\\)"));
    assert.ok(fs.existsSync(path.join(__dirname, "..", "app/fonts", file)), file + " is in app/fonts");
  }
  assert.doesNotMatch(fonts, /Poppins/);
  assert.doesNotMatch(fonts, /googleapis/);
});
