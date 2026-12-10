/* Shardeum mainnet: only the top 5 community tokens are listed by default. The other 9 stay in the file (hidden)
   and appear only when the user adds their address. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");
const cfg = read("app/js/00-config.js");
const core = read("app/js/02-core.js");
const add = read("app/tokens/add-token.js");

test("the hidden list is inside the generated block, not a separate hand-written line", () => {
  const b = cfg.indexOf("/* BEGIN EXTRA_UNVERIFIED_LIST"), e = cfg.indexOf("/* END EXTRA_UNVERIFIED_LIST */");
  const h = cfg.indexOf("var EXTRA_UNVERIFIED_HIDDEN=");
  assert.ok(b >= 0 && e > b && h > b && h < e, "HIDDEN sits between the markers");
});

test("customs() reads only the shown list, never the hidden one", () => {
  const custom = /^function customs\(\).*$/m.exec(core)[0];
  assert.ok(!/HIDDEN/.test(custom), "customs() does not use EXTRA_UNVERIFIED_HIDDEN");
});

test("adding a hidden address saves it as unverified, so it shows with the amber icon", () => {
  assert.match(add, /EXTRA_UNVERIFIED_HIDDEN\[n\.chainId\]/);
  assert.match(add, /unv:hid\|\|undefined/);
});

test("the hidden tokens are not refused as duplicates when they are added (only saved ones are)", () => {
  const m = /var inList=\[\]\.concat\([^)]*\)/.exec(add);
  assert.ok(m, "the built-in duplicate check is found");
  assert.ok(!/HIDDEN/.test(m[0]), "the built-in duplicate check does not include the hidden list");
});

test("the shown five are fixed by name and address in the script, not picked by holders", () => {
  const script = read("scripts/build-shardeum-token-list.py");
  assert.ok(!/SHOW_TOP/.test(script), "no holders-based cut-off");
  const names = [...script.matchAll(/\("([^"]+)", "0x[0-9a-fA-F]{40}"\)/g)].map((m) => m[1]);
  assert.deepEqual(names, ["TRUMP", "12", "CAT", "DOGESHM", "SPCX"]);
});
