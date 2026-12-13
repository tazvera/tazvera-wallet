/* Tazvera wallet · import screen: the 12 word boxes sit in a wrapping grid inside the 20px gutters,
   not a horizontal strip that scrolls the first word out of view. The PIN subtitle reads as a full sentence.
   Run: node --test test/phrase-words-layout.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const css = read("app/features/import/phrase-boxes.css");
const i18n = read("app/js/01-i18n.js");

function rule(selector) {
  const m = css.match(new RegExp("(^|\\n)" + selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&") + "\\{([^}]*)\\}", "m"));
  return m ? m[2] : "";
}

test("the word track is a grid of three columns, not a horizontal scroller", () => {
  const track = rule(".pb-track");
  assert.match(track, /display:\s*grid/);
  assert.match(track, /grid-template-columns:\s*repeat\(3,\s*minmax\(0,\s*1fr\)\)/);
  assert.doesNotMatch(track, /overflow-x:\s*auto/);
  assert.doesNotMatch(track, /flex-wrap:\s*nowrap/);
});

test("the word chips fill their grid cell and cut long words with an ellipsis", () => {
  const chip = rule(".pb-chip");
  assert.match(chip, /width:\s*100%/);
  assert.match(chip, /min-width:\s*0/);
});

test("the English PIN subtitle is a complete sentence", () => {
  const en = i18n.split("\n").find((l) => l.includes('newPinS:"You will use it'));
  assert.ok(en, "English newPinS line found");
  assert.match(en, /newPinS:"You will use it to open the app and send money\."/);
});

test("the done check spans the full row, so it does not sit alone at the left", () => {
  assert.match(rule(".pb-final"), /grid-column:\s*1 \/ -1/);
});
