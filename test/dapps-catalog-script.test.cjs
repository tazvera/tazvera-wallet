/* catalog.js carries the same data as catalog.json, and the page loads it as a script. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

test("catalog.js matches catalog.json", () => {
  const json = JSON.parse(fs.readFileSync("app/browser/dapps/catalog.json", "utf8"));
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync("app/browser/dapps/catalog.js", "utf8") + ";this.cat=TAZVERA_CATALOG;", ctx);
  assert.deepEqual(JSON.parse(JSON.stringify(ctx.cat)), json);
});

test("index.html loads catalog.js before dapps.js, and the service worker precaches it", () => {
  const html = fs.readFileSync("index.html", "utf8");
  assert.ok(html.indexOf("app/browser/dapps/catalog.js") > 0);
  assert.ok(html.indexOf("app/browser/dapps/catalog.js") < html.indexOf("app/browser/dapps/dapps.js"));
  assert.match(fs.readFileSync("sw.js", "utf8"), /\/app\/browser\/dapps\/catalog\.js/);
});
