// Feature registry: every flag is off by default; a flagged feature starts only when registered and on;
// a failing feature never stops the others. Run: node --test test/feature-registry.test.cjs
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(root, "app", "js", "00-features.js"), "utf8");

// values from the vm context use another realm; compare them as plain JSON
const plain = (v) => JSON.parse(JSON.stringify(v));

function load() {
  const listeners = {};
  const ctx = { document: { addEventListener: (ev, fn) => { listeners[ev] = fn; } }, console };
  vm.createContext(ctx);
  vm.runInContext(src, ctx);
  return { ctx, listeners };
}

test("every planned feature is declared and off by default", () => {
  const { ctx } = load();
  const flags = vm.runInContext("TZ_FEATURE_FLAGS", ctx);
  assert.ok(Object.keys(flags).length >= 5);
  for (const [name, on] of Object.entries(flags)) assert.equal(on, false, name);
});

test("with every flag off, nothing starts at boot", () => {
  const { ctx } = load();
  vm.runInContext("tzRegister('homeStats', function(){ })", ctx);
  assert.deepEqual(plain(vm.runInContext("tzStartFeatures()", ctx)), []);
});

test("a flagged feature that is registered starts; a flagged feature without code says not built yet", () => {
  const { ctx } = load();
  vm.runInContext("var __ran=[]; tzRegister('homeStats', function(){ __ran.push('homeStats') });", ctx);
  vm.runInContext("TZ_FEATURE_FLAGS.homeStats=true; TZ_FEATURE_FLAGS.tokenPrices=true;", ctx);
  const out = plain(vm.runInContext("tzStartFeatures()", ctx));
  assert.deepEqual(plain(vm.runInContext("__ran", ctx)), ["homeStats"]);
  assert.ok(out.includes("homeStats: started"));
  assert.ok(out.includes("tokenPrices: not built yet"));
});

test("a feature that throws is reported and the rest still start", () => {
  const { ctx } = load();
  vm.runInContext("var __ran=[]; tzRegister('homeStats', function(){ throw new Error('boom') }); tzRegister('sectionAccent', function(){ __ran.push('sectionAccent') });", ctx);
  vm.runInContext("TZ_FEATURE_FLAGS.homeStats=true; TZ_FEATURE_FLAGS.sectionAccent=true;", ctx);
  const out = plain(vm.runInContext("tzStartFeatures()", ctx));
  assert.deepEqual(plain(vm.runInContext("__ran", ctx)), ["sectionAccent"]);
  assert.ok(out.some((l) => l.startsWith("homeStats: failed")));
});

test("registering a bad name or start is refused", () => {
  const { ctx } = load();
  assert.equal(vm.runInContext("tzRegister('x', 'not a function')", ctx), false);
  assert.equal(vm.runInContext("tzRegister(3, function(){})", ctx), false);
});

test("the file loads before the rest of the app, and the service worker caches it", () => {
  const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  const iFeat = index.indexOf("app/js/00-features.js");
  assert.ok(iFeat > -1, "script tag present");
  assert.ok(iFeat < index.indexOf("app/js/01-i18n.js"), "loads before i18n");
  assert.ok(sw.includes('"/app/js/00-features.js"'), "precached");
});
