#!/usr/bin/env node
"use strict";
/* Settings is grouped into General, Security and privacy, Transactions and assets, More.
   Every row keeps its action: the same data attribute is still on the screen. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const src = fs.readFileSync("app/js/25-settings.js", "utf8");
const i18n = fs.readFileSync("app/js/01-i18n.js", "utf8");

// the four group headings, in order
const order = ["grpGen", "grpSec", "grpTx", "grpMore"].map((k) => src.indexOf('t("' + k + '")'));
order.forEach((at, n) => assert.ok(at > 0, "group " + n + " is on the screen"));
assert.ok(order[0] < order[1] && order[1] < order[2] && order[2] < order[3], "groups in order");

// every action the old screen had is still on the new one
for (const attr of ['data-net="1"', 'data-lang="1"', 'data-thm="1"', 'data-notif="1"', 'data-sndsw="1"',
  'data-dk="1"', 'data-tab="chk"', 'data-pinsheet="1"', 'data-slock="1"', 'data-words="1"', 'data-needw="1"',
  'data-tab="act"', 'data-curset="1"', 'data-bk="1"', 'data-tab="helpc"', 'data-about="1"']) {
  assert.ok(src.includes(attr), "still on screen: " + attr);
}

// each group label exists in English and Hindi
for (const k of ["grpGen", "grpSec", "grpTx", "grpMore"]) {
  assert.equal((i18n.match(new RegExp(k + ':"', "g")) || []).length, 2, k + " in en and hi");
}
console.log("settings groups: four groups in order, all actions kept");
