#!/usr/bin/env node
"use strict";
/* The address picture: same address, same picture; a bad address gives "" so the letter shows. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const vm = require("node:vm");
const src = fs.readFileSync("app/js/03-identicon.js", "utf8");
const ctx = { console };
vm.createContext(ctx);
vm.runInContext(src + "\n;this.identicon=identicon;this.avatarHTML=avatarHTML;this.esc=function(x){return String(x)};", ctx);
const { identicon, avatarHTML } = ctx;
const A = "0x" + "ab".repeat(20);
const B = "0x" + "cd".repeat(20);

assert.equal(identicon(A, 26), identicon(A, 26), "same address, same picture");
assert.equal(identicon(A, 26), identicon(A.toUpperCase().replace("0X", "0x"), 26), "case does not change it");
assert.equal(identicon("nope", 26), "", "bad address gives empty");
assert.equal(avatarHTML("nope", "M"), "M", "bad address shows the letter");
assert.ok(identicon(A, 30).startsWith('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="30" height="30"'), "size is used");
/* the picture is also loaded as an image (the Android top bar), and that needs the namespace */
assert.ok(identicon(A, 72).includes('xmlns="http://www.w3.org/2000/svg"'), "svg has xmlns so it loads as an image");
// 2 x 2 cells, rounded outside
const svg = identicon(A, 26);
assert.equal((svg.match(/<rect x=/g) || []).length, 4, "four cells");
assert.ok(svg.includes('rx="25"'), "outer corner is 25%");
// many addresses: several colour pairs and shades appear
const seen = new Set();
for (let i = 0; i < 400; i++) seen.add(identicon("0x" + i.toString(16).padStart(40, "0"), 26));
assert.ok(seen.size > 300, "addresses give different pictures");
console.log("identicon: deterministic, valid-address check, 4 cells, 25% corner");
