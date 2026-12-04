"use strict";
/* The nine new icons from the 23-icon set are in the one icon map (02-core.js P), as inner markup only:
   ic() supplies the 24px grid, the 1.8 stroke and currentColor, so no stroke or fill is written here. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/02-core.js"), "utf8");
const NAMES = ["about", "activity", "backup", "currency", "explore", "network", "pin", "receive", "theme"];

test("the nine new icons exist in the icon map", () => {
  const m = src.match(/(?:var )?P=\{[\s\S]*?\};/);
  assert.ok(m, "icon map P found");
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(m[0] + ";this.P=P;", ctx);
  for (const n of NAMES) {
    assert.ok(ctx.P[n], n + " exists");
    assert.doesNotMatch(ctx.P[n], /stroke=|fill=|<svg/, n + " has no own colour or wrapper");
  }
});
