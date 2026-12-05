/* Tazvera wallet · announcements from the network: a broken entry is skipped, and the sheet never reads a
   missing line (M47). Run with: node --test test/announcements-shape.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/26-v8-trust.js"), "utf8");
const pick = (name) => { const i = src.indexOf("function " + name + "("); return src.slice(i, src.indexOf("\n", i)); };
const ctx = {}; vm.createContext(ctx);
vm.runInContext([pick("annOk"), pick("annLines")].join("\n") + "\n;this.annOk=annOk;this.annLines=annLines;", ctx);
const good = { id: 5, d: "2026-12-01", en: ["Title", "Body"], hi: ["शीर्षक", "विवरण"] };

test("a good entry passes", () => assert.equal(ctx.annOk(good), true));
test("entries with a missing or text id, or missing English lines, are skipped", () => {
  assert.equal(ctx.annOk({ id: "5", en: ["a", "b"] }), false);
  assert.equal(ctx.annOk({ en: ["a", "b"] }), false);
  assert.equal(ctx.annOk({ id: 6 }), false);
  assert.equal(ctx.annOk({ id: 6, en: ["only one"] }), false);
  assert.equal(ctx.annOk(null), false);
});
test("a Hindi entry with a missing line falls back to English, never throws", () => {
  assert.deepEqual(ctx.annLines({ en: ["a", "b"], hi: ["x"] }, "hi"), ["a", "b"]);
  assert.deepEqual(ctx.annLines({ en: ["a", "b"] }, "hi"), ["a", "b"]);
  assert.deepEqual(ctx.annLines(good, "hi"), ["शीर्षक", "विवरण"]);
});
test("the network list is filtered before it is used", () => {
  assert.match(src, /var clean=Array\.isArray\(j\)\?j\.filter\(annOk\):\[\];if\(clean\.length\)\{ANN=clean/);
});
