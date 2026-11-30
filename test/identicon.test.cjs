/* Tazvera wallet · identicon (one picture per wallet address).
   Run with: node --test test/identicon.test.cjs
   Runs the real app/js/03-identicon.js: same address, same picture; different addresses, different pictures;
   no library; the header, Settings and wallet list use it. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(ROOT, f), "utf8");
const src = read("app/js/03-identicon.js");
const ctx = vm.createContext({ esc: (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;"), Math, console });
vm.runInContext(src, ctx);
const { identicon, avatarHTML } = ctx;

function randomAddr(seed){
  let x = seed >>> 0, out = "0x";
  for(let i = 0; i < 40; i++){ x = (Math.imul(x, 1103515245) + 12345) >>> 0; out += (x >>> 28).toString(16) }
  return out;
}

test("the same address gives the same picture, every time", () => {
  const a = "0x2222222222222222222222222222222222222222";
  assert.strictEqual(identicon(a, 36), identicon(a, 36));
  assert.strictEqual(identicon(a, 36), identicon(a, 36));
});

test("letter case and the 0x prefix do not change the picture", () => {
  const a = "0xAbCdEf0123456789AbCdEf0123456789AbCdEf01";
  assert.strictEqual(identicon(a, 36), identicon(a.toLowerCase(), 36));
  assert.strictEqual(identicon(a, 36), identicon(a.slice(2), 36));
});

test("different addresses give different pictures (50 random addresses, all distinct)", () => {
  const seen = new Set();
  for(let i = 1; i <= 50; i++) seen.add(identicon(randomAddr(i * 7919), 36));
  assert.strictEqual(seen.size, 50);
});

test("the picture is an SVG with a colour and a pattern taken from the address", () => {
  const svg = identicon("0x1111111111111111111111111111111111111111", 36);
  assert.match(svg, /^<svg viewBox="0 0 5 5"/);
  assert.match(svg, /fill="hsl\(\d+,45%,88%\)"/, "background colour from the address");
  assert.match(svg, /<g fill="hsl\(\d+,62%,40%\)">/, "pattern colour from the address");
  assert.ok((svg.match(/<rect x=/g) || []).length >= 2, "some cells are filled");
});

test("the pattern is mirrored: every filled cell has its mirror", () => {
  const svg = identicon("0x3333333333333333333333333333333333333333", 36);
  const cells = [...svg.matchAll(/<rect x="(\d)" y="(\d)"/g)].map((m) => m[1] + "," + m[2]);
  for(const c of cells){
    const [x, y] = c.split(",").map(Number);
    if(x !== 2) assert.ok(cells.indexOf((4 - x) + "," + y) >= 0, "mirror of " + c + " is filled");
  }
});

test("an invalid address gives no picture, and the avatar falls back to the letter", () => {
  assert.strictEqual(identicon("", 36), "");
  assert.strictEqual(identicon("0x1234", 36), "");
  assert.strictEqual(identicon("not an address", 36), "");
  assert.strictEqual(avatarHTML("", "W"), "W");
  assert.match(avatarHTML("0x1111111111111111111111111111111111111111", "W"), /^<svg/);
});

test("no library: the file has no imports, no outside links, no script tags", () => {
  const code = src.split("\n").slice(1).join("\n"); // the first line is the standard header with the repo link
  assert.ok(!/\bimport\b|require\(|https?:\/\/|<script/.test(code));
});

test("the header, Settings and the wallet list use the picture; the logo is not used", () => {
  const core = read("app/js/02-core.js"), settings = read("app/js/25-settings.js"), list = read("app/js/22-wallets-help-backup.js");
  assert.match(core, /avatarHTML\(S\.addr,/);
  assert.match(settings, /avatarHTML\(S\.addr,/);
  assert.match(list, /avatarHTML\(w\.addr,/);
  assert.ok(!/class="av">'\+esc\(String\(wName\(\)\)\.charAt\(0\)/.test(core + settings), "the letter-only avatar is gone from header and Settings");
});

test("the picture file is in the page and in the precache list", () => {
  assert.match(read("index.html"), /app\/js\/03-identicon\.js/);
  assert.match(read("sw.js"), /"\/app\/js\/03-identicon\.js"/);
});
