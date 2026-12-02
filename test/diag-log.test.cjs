#!/usr/bin/env node
"use strict";
/* The on-phone log: in memory only, no keys or addresses, and the wallet writes its steps into it. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const log = fs.readFileSync("app/js/features/diag-log.js", "utf8");
const conn = fs.readFileSync("app/walletconnect/connect.js", "utf8");
const render = fs.readFileSync("app/js/30-render-boot.js", "utf8");
const html = fs.readFileSync("index.html", "utf8");
assert.doesNotMatch(log, /localStorage|sessionStorage|fetch\(|XMLHttpRequest|sendBeacon|WebSocket/, "nothing saved or sent");
assert.ok(log.length > 0 && /lines: function/.test(log), "store has lines()");
// the steps that matter for signing: start, request, reply, sheet
for (const needle of ['wcTrace("wc: start")', 'wcTrace("request: "', 'wcTrace("reply: "', 'wcTrace("sheet: "', 'wcTrace("wc: " + s']) {
  assert.ok(conn.includes(needle), "connect.js traces " + needle);
}
// no address or transaction data in the request line: the topic is cut to 6 characters, only the method is written
assert.match(conn, /String\(topic \|\| ""\)\.slice\(0, 6\)/);
assert.match(render, /tzLog\("screen: "/, "screen name on each render");
assert.ok(html.indexOf("app/js/features/diag-log.js") > 0 && html.indexOf("app/js/features/diag-log.js") < html.indexOf("app/js/30-render-boot.js"), "loaded before boot");
console.log("on-phone log: in memory, steps traced, no keys or addresses");
