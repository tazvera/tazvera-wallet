#!/usr/bin/env node
"use strict";
/* WalletConnect starts with the app, not only when the dApps screen opens or a pairing starts. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const boot = fs.readFileSync("app/js/30-render-boot.js", "utf8");
const wc = fs.readFileSync("app/walletconnect/connect.js", "utf8");
// boot schedules the start after the first screen, and before the lock branch so a locked wallet also listens
const at = boot.indexOf("setTimeout(function(){try{wcStart()}catch(e){}},1500);");
assert.ok(at > 0, "boot schedules wcStart");
assert.ok(at < boot.indexOf('if(S.mode==="inapp"&&!unl){lockScreen();'), "before the lock branch");
// the start is still guarded: off switch and single start
assert.match(wc, /function wcStart\(\)\{\s*if\(!wcOn\(\) \|\| WC_STARTED\)\{[^}]*\}\s*WC_STARTED = true;/);
// session requests are listened to on init
assert.match(wc, /kit\.on\("session_request", wcOnRequest\)/);
console.log("WalletConnect: starts with the app, after the first screen");
