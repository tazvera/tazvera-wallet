/* Tazvera wallet · Android provider: EIP-6963 icon is the real Tazvera logo.
   Run with: node --test test/android-provider-logo.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const ROOT = path.resolve(__dirname, "..");
const src = fs.readFileSync(path.join(ROOT, "android/app/src/main/assets/provider.js"), "utf8");

function iconOf(){
  const win = { tazAndroid: { postMessage(){} }, addEventListener(){}, dispatchEvent(ev){ captured = ev.detail } };
  let captured = null;
  win.window = win;
  const ctx = vm.createContext({ window: win, CustomEvent: function(name, init){ this.detail = init.detail }, console });
  vm.runInContext(src, ctx);
  return captured.info;
}

test("the provider announces the Tazvera name and a data-URI SVG icon", () => {
  const info = iconOf();
  assert.strictEqual(info.name, "Tazvera");
  assert.ok(info.icon.startsWith("data:image/svg+xml,"), "icon must be a data URI");
  assert.strictEqual(info.rdns, "app.tazvera.shell");
});

test("the icon is the Tazvera shield mark (logo.svg): one green path, not the old placeholder", () => {
  const svg = decodeURIComponent(iconOf().icon.slice("data:image/svg+xml,".length));
  assert.match(svg, /viewBox="0 0 550 550"/);
  assert.strictEqual((svg.match(/<path /g) || []).length, 1, "one path: the shield with its cut-outs");
  assert.match(svg, /fill="#007F6F"/);
  assert.ok(!/<rect /.test(svg), "the old placeholder was a rect");
});

test("the icon is a square, so dApp pickers show it whole", () => {
  const svg = decodeURIComponent(iconOf().icon.slice("data:image/svg+xml,".length));
  const m = svg.match(/viewBox="0 0 (\d+) (\d+)"/);
  assert.ok(m && m[1] === m[2]);
});
