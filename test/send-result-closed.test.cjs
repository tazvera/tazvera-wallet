/* Tazvera wallet · the send-result sheet is not reopened after the user closed it (M43).
   Run: node --test test/send-result-closed.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/10-send.js"), "utf8");

test("the tracker redraws the sheet only when it is open and still the latest send", () => {
  assert.match(src, /if\(SEND_WATCH===watch&&\$\("sheet"\)\.classList\.contains\("on"\)\)\{sheet\(stepsHTML\(st,amtTxt,toN,hash\),true\);bindOk\(\)\}load\(\)/);
});

test("each send gets its own watch token", () => {
  assert.match(src, /var watch=\{\};SEND_WATCH=watch;/);
  assert.match(src, /var SEND_WATCH=null;/);
});

test("the balance still refreshes after the result, even if the sheet was closed", () => {
  assert.match(src, /classList\.contains\("on"\)\)\{sheet\(stepsHTML\(st,amtTxt,toN,hash\),true\);bindOk\(\)\}load\(\)\}/);
});
