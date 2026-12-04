"use strict";
/* H3: the send permit is minted by the user's confirmation (after the PIN), not by the function that sends.
   sendApproved only sends a transaction that was approved just before. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const wallet = fs.readFileSync(path.join(root, "wallet.js"), "utf8");
const connect = fs.readFileSync(path.join(root, "app/walletconnect/connect.js"), "utf8");

test("sendApproved does not approve; it only sends", () => {
  const m = wallet.match(/sendApproved:async function\(tx\)\{[\s\S]*?\},\n?/);
  assert.ok(m, "sendApproved found");
  assert.doesNotMatch(m[0], /approveTransaction/, "sendApproved must not mint the permit");
  assert.match(m[0], /P\.request\(\{method:"eth_sendTransaction"/);
});

test("the WalletConnect confirmation approves after the PIN and before sending", () => {
  const pin = connect.indexOf("CPW.verifyPin(pin)");
  const approve = connect.indexOf("CPW.approveTransaction(tx, fee)");
  const send = connect.indexOf("CPW.sendApproved(tx)");
  assert.ok(pin > 0 && approve > pin && send > approve, "order: PIN, approve, send");
});
