#!/usr/bin/env node
"use strict";
/* The Android top bar must hear every render. apk-top-bar.js loads before render exists, so 30-render-boot.js
   wraps render after it is defined. This test pins the load order and runs the wrap for real. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const html = fs.readFileSync("index.html", "utf8");
const boot = fs.readFileSync("app/js/30-render-boot.js", "utf8");
const bar = fs.readFileSync("app/js/features/apk-top-bar.js", "utf8");

const iBar = html.indexOf("app/js/features/apk-top-bar.js");
const iBoot = html.indexOf("app/js/30-render-boot.js");
assert.ok(iBar > 0 && iBoot > iBar, "apk-top-bar.js loads before 30-render-boot.js");
assert.ok(!/window\.render\s*=/.test(bar.replace(/\/\*[\s\S]*?\*\//g, "")), "the bar script does not wrap render itself (it runs before render exists)");
assert.ok(bar.includes("window.tzTopBarPush=push"), "the bar script exposes its push");

const marker = "/* Android top bar: after every render";
const at = boot.indexOf(marker);
assert.ok(at > 0, "the render wrap is in 30-render-boot.js");
assert.ok(boot.includes('tzLog("top bar: render hook on")'), "the log says when the hook is on, so the phone log shows which code runs");
assert.ok(boot.includes('"cache: "'), "the log shows the offline cache name");
assert.ok(boot.indexOf("function render(") < at && at < boot.lastIndexOf("\nboot();"), "wrap comes after render is defined and before boot() runs");
const wrapStart = boot.indexOf("(function(){var r=window.render", at);
const wrap = boot.slice(wrapStart, boot.indexOf("\nboot();", wrapStart));

const calls = [];
const ctx = { document: { documentElement: { classList: { add() {} } } }, TazveraApp: { setTitle: (t) => calls.push(["title", t]), setBadge: () => {}, setAvatar: () => calls.push(["avatar"]) },
  wName: () => "Main wallet", annUnread: () => false, identicon: () => "", S: { addr: "" }, Image: function () {}, btoa, unescape, encodeURIComponent };
ctx.window = ctx;
vm.createContext(ctx);
vm.runInContext(bar, ctx);
// a render defined later, as in 30-render-boot.js
vm.runInContext("function render(){ return 'drawn' }", ctx);
vm.runInContext(wrap, ctx);
calls.length = 0;
assert.equal(vm.runInContext("render()", ctx), "drawn", "render still draws");
assert.ok(calls.some((c) => c[0] === "title" && c[1] === "Main wallet"), "the title is pushed after a render");
ctx.wName = () => "Savings";
calls.length = 0;
vm.runInContext("render()", ctx);
assert.ok(calls.some((c) => c[0] === "title" && c[1] === "Savings"), "a renamed wallet shows on the next render");
console.log("top bar hears every render; load order pinned");
