"use strict";
/* Coin logos in Explore come from our own files only: no CoinGecko picture is asked for, and the image CSP does not allow CoinGecko. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("CG coin logos are local paths (or empty), never a web address", () => {
  /* only the CG line is read: the rest of 00-config.js needs other globals */
  const line = read("app/js/00-config.js").match(/var CG=\{[^}]*\}/);
  assert.ok(line, "CG map found in 00-config.js");
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(line[0] + ";this.CG=CG;", ctx);
  for (const [coin, src] of Object.entries(ctx.CG)) {
    assert.doesNotMatch(src, /^https?:/, coin + " must not point to the web");
    if (src) assert.ok(fs.existsSync(path.join(root, src)), coin + " logo file must exist: " + src);
  }
});

test("the image CSP does not allow CoinGecko", () => {
  assert.doesNotMatch(read("index.html"), /img-src[^;"]*assets\.coingecko\.com/);
  assert.doesNotMatch(read("vercel.json"), /img-src[^;"]*assets\.coingecko\.com/);
});
