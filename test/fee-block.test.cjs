/* Native sends are refused when the network fee is larger than the amount sent.
   Checks the guard line that doSend() runs before approval. */
"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(path.join(__dirname, "../app/js/10-send.js"), "utf8");

test("doSend refuses native sends whose fee is above the amount", () => {
  assert.ok(src.includes('if(k.id==="native"&&S.snd.fee!=null&&S.snd.fee>parseFloat(S.snd.amt))'),
    "fee-vs-amount guard missing in doSend");
  assert.ok(src.includes("The network fee is more than the amount you are sending. Nothing was sent."),
    "refusal message missing");
});

test("the guard runs before the approval is requested", () => {
  const guard = src.indexOf("The network fee is more than the amount");
  const approve = src.indexOf("CPW.approveTransaction(tx,", src.indexOf("async function doSend"));
  assert.ok(guard > 0 && approve > guard, "guard must come before approveTransaction");
});
