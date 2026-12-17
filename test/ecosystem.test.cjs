const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.resolve(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("wallet loads the separate Ecosystem feature without changing transaction modules", () => {
  const html = read("index.html");
  const menu = read("app/js/features/top-menu.js");
  const feature = read("app/js/features/ecosystem.js");
  const css = read("app/features/ecosystem/ecosystem.css");
  assert.match(html, /app\/features\/ecosystem\/ecosystem\.css/);
  assert.match(html, /app\/js\/features\/ecosystem\.js/);
  assert.match(menu, /data-ecosystem/);
  assert.match(feature, /tazvera\.com\/chain\//);
  assert.match(feature, /tazvera\.com\/ai\//);
  assert.match(feature, /not a public testnet or mainnet/i);
  assert.match(feature, /not yet been verified or released/i);
  assert.match(css, /\.eco-/);
});

test("public website exposes independently indexable Chain and AI pages", () => {
  const home = read("web/index.html");
  const chain = read("web/chain/index.html");
  const ai = read("web/ai/index.html");
  const sitemap = read("web/sitemap.xml");
  assert.match(home, /id="ecosystem"/);
  assert.match(home, /href="chain\//);
  assert.match(home, /href="ai\//);
  assert.match(chain, /<link rel="canonical" href="https:\/\/tazvera\.com\/chain\/"\s*\/>/);
  assert.match(ai, /<link rel="canonical" href="https:\/\/tazvera\.com\/ai\/"\s*\/>/);
  assert.match(chain, /application\/ld\+json/);
  assert.match(ai, /application\/ld\+json/);
  assert.match(sitemap, /https:\/\/tazvera\.com\/chain\//);
  assert.match(sitemap, /https:\/\/tazvera\.com\/ai\//);
});
