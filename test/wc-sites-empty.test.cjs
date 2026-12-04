"use strict";
/* Connected sites, empty state: it says how a site connects and offers a way to the dApps page. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/features/wc-sites.js"), "utf8");

test("empty state has an explanation and a button to the dApps tab", () => {
  assert.match(src, /t\("wcsHow"\)/);
  assert.match(src, /data-tab="dapps"[^>]*>'\+esc\(t\("wcsOpenD"\)\)/);
});

test("the new texts exist in English and Hindi", () => {
  assert.match(src, /Object\.assign\(L\.en,\{wcsHow:/);
  assert.match(src, /Object\.assign\(L\.hi,\{wcsHow:/);
  assert.match(src, /wcsOpenD:"Open dApps"/);
  assert.match(src, /wcsOpenD:"dApps खोलें"/);
});
