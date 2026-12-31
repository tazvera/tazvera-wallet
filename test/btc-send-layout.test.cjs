/* Bitcoin send form layout: shared field and button components, stable ids, token-only colours.
   Run: node --test test/btc-send-layout.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const send = fs.readFileSync(path.join(root, "app", "bitcoin", "btc-send.js"), "utf8");
const formSrc = send.slice(send.indexOf("function btcSendSheet("), send.indexOf("function btcReviewSheet("));
const css = fs.readFileSync(path.join(root, "app", "bitcoin", "btc-send.css"), "utf8");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");

test("the form is built from the shared sheet, field and button", () => {
  assert.match(send, /sheet\(tzSheetHTML\(\{title:t\("btcSendT"\)/);
  assert.match(send, /class="tz-field"/);
  assert.match(send, /tzButtonHTML\(t\("btcReview"\),\{variant:"primary",id:"bsGo"\}\)/);
  assert.equal(/class="(lbl2|box inp|soln|sht|b2)/.test(formSrc), false, "no legacy classes left in the form");
});

test("the ids and fee options the send code reads are still there", () => {
  for (const id of ["bsTo", "bsAmt", "bsFee", "bsE1", "bsE2", "bsGo"]) assert.ok(send.includes('"' + id + '"') || send.includes("id=\"" + id + "\""), id);
  assert.match(send, /data-bf="slow"/);
  assert.match(send, /data-bf="normal"/);
  assert.match(send, /data-bf="fast"/);
});

test("the review button still runs the same review step", () => {
  assert.match(send, /document\.getElementById\("bsGo"\)\.onclick=function\(\)\{/);
});

test("the form styles use only tokens and load and precache", () => {
  assert.equal(/#[0-9a-fA-F]{3,6}\b/.test(css), false);
  assert.ok(index.includes("app/bitcoin/btc-send.css"));
  assert.ok(sw.includes('"/app/bitcoin/btc-send.css"'));
});
