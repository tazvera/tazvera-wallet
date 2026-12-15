/* Error messages (.err) use the error red, not --red (which is green in dark theme). */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");
const css = fs.readFileSync(path.join(__dirname, "..", "app/css/app.css"), "utf8");

test(".err uses the error red in both themes", () => {
  const line = css.split("\n").find(l => l.startsWith(".err{"));
  assert.ok(line, ".err rule missing");
  assert.match(line, /color:var\(--chDn\)/);
  assert.ok(!/color:var\(--red\)/.test(line));
});
