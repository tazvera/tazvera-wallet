/* Tazvera wallet · bitcoin send is built (btc-send.js), so the old "coming soon" text must not remain. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("bitcoin wallet has no stale 'coming soon' send text", () => {
  const wallet = fs.readFileSync("app/bitcoin/btc-wallet.js", "utf8");
  assert.doesNotMatch(wallet, /btcSendSoon/, "unused send-soon key removed");
  assert.doesNotMatch(wallet, /coming soon until phase 5c/, "stale header removed");
});

test("bitcoin send sheet is loaded and wired", () => {
  const send = fs.readFileSync("app/bitcoin/btc-send.js", "utf8");
  assert.match(send, /function btcSendSheet\(/);
  const html = fs.readFileSync("index.html", "utf8");
  assert.match(html, /app\/bitcoin\/btc-send\.js/);
});
