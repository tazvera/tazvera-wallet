// Regression: Manage tokens threw "nets is not defined" (the declaration was lost in #508),
// so the sheet never opened. This checks that manageTokSheet declares every name it uses for the chips.
const test = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");

const src = fs.readFileSync(path.join(__dirname, "..", "app", "tokens", "add-token.js"), "utf8");
const start = src.indexOf("function manageTokSheet(");
const end = src.indexOf("\nfunction solAddSheet(", start);
const fn = src.slice(start, end);

test("manageTokSheet declares the network list it renders", () => {
  assert.ok(start >= 0 && end > start, "manageTokSheet found");
  assert.match(fn, /var nets=\[\{key:"all",name:"ALL"\}\]\.concat\(mtNets\(\)\)/);
  const usesNets = /\bnets\.map\(/.test(fn);
  assert.ok(usesNets, "chips use nets");
  assert.ok(fn.indexOf("var nets=") < fn.indexOf("nets.map("), "declared before use");
});

test("the scroll position is restored after the full-height class, and a switch does not redraw the list", () => {
  const tall = fn.indexOf('classList.add("tall")');
  const restore = fn.indexOf("$(\"sheet\").scrollTop=keepY");
  assert.ok(tall > -1 && restore > tall, "scroll restored after tall");
  const toggle = fn.slice(fn.indexOf('[data-mttok]'));
  assert.equal(/manageTokSheet\(\)/.test(toggle), false, "a switch does not redraw the sheet");
  assert.match(toggle, /aria-checked/);
});
