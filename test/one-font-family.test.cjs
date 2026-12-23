/* Tazvera wallet · one family for English and Hindi: Space Grotesk, with Mukta for Hindi (both in fonts.css).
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

test("the base font is Space Grotesk, with Mukta next", () => {
  assert.match(css, /html,body\{margin:0;background:var\(--bg\);color:var\(--tx\);font-family:"Space Grotesk", "Mukta",system-ui,sans-serif\}/);
});

test("fonts.css has Space Grotesk and Mukta at 400 and 600, from files in this folder", () => {
  const fonts = read("app/fonts/fonts.css");
  for (const [fam, w, file] of [["Space Grotesk", 400, "SpaceGrotesk-Regular.woff2"], ["Space Grotesk", 600, "SpaceGrotesk-SemiBold.woff2"], ["Mukta", 400, "Mukta-Regular-latin.woff2"], ["Mukta", 600, "Mukta-SemiBold-latin.woff2"]]) {
    assert.match(fonts, new RegExp("@font-face\\{font-family:\"" + fam + "\";font-weight:" + w + ";[^}]*font-display:swap;src:url\\(" + file.replace(".", "\\.") + "\\)"));
    assert.ok(fs.existsSync(path.join(__dirname, "..", "app/fonts", file)), file + " is in app/fonts");
  }
  assert.doesNotMatch(fonts, /Poppins/);
  assert.doesNotMatch(fonts, /googleapis/);
});
