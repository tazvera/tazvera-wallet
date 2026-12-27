/* The button system: one base, the roles and states, and a run-once helper that blocks double presses. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(root, "app", "layout", "buttons.css"), "utf8");
const js = fs.readFileSync(path.join(root, "app", "layout", "buttons.js"), "utf8");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");

test("every role and state has a rule", () => {
  for (const sel of [".tz-btn--primary", ".tz-btn--secondary", ".tz-btn--ghost", ".tz-btn--success", ".tz-btn--danger",
    ":active", ":focus-visible", "[disabled]", '[aria-busy="true"]', "hover:hover"]) {
    assert.ok(css.includes(sel), sel);
  }
});

test("colours and sizes come from the tokens, not literal values (except the success ink)", () => {
  const body = css.replace(/#06210F|#FFFFFF/g, "");
  assert.equal(/#[0-9a-fA-F]{3,6}\b/.test(body), false);
});

test("the markup helper escapes the label and sets disabled", () => {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(js + ";this.h=tzButtonHTML;", ctx);
  const html = ctx.h('<b>Swap</b>', { variant: "primary", disabled: true, id: "go" });
  assert.match(html, /class="tz-btn tz-btn--primary"/);
  assert.match(html, /disabled aria-disabled="true"/);
  assert.match(html, /&lt;b&gt;Swap&lt;\/b&gt;/);
});

test("tzRun blocks a second press while the first is running and restores the button after", async () => {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(js + ";this.run=tzRun;", ctx);
  const attrs = {};
  const btn = { disabled: false, getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v }, removeAttribute: (k) => { delete attrs[k] } };
  let calls = 0;
  let release;
  const work = () => { calls++; return new Promise((r) => { release = r }) };
  const first = ctx.run(btn, work);
  assert.equal(btn.disabled, true);
  assert.equal(attrs["aria-busy"], "true");
  const second = ctx.run(btn, work);
  await second;
  assert.equal(calls, 1, "a double press runs the action once");
  release("done");
  assert.equal(await first, "done");
  assert.equal(btn.disabled, false);
  assert.equal(attrs["aria-busy"], undefined);
});

test("a failed action still releases the button", async () => {
  const ctx = {};
  vm.createContext(ctx);
  vm.runInContext(js + ";this.run=tzRun;", ctx);
  const attrs = {};
  const btn = { disabled: false, getAttribute: (k) => attrs[k] ?? null, setAttribute: (k, v) => { attrs[k] = v }, removeAttribute: (k) => { delete attrs[k] } };
  await assert.rejects(ctx.run(btn, () => Promise.reject(new Error("no"))), /no/);
  assert.equal(btn.disabled, false);
  assert.equal(attrs["aria-busy"], undefined);
});

test("the styles and helper load in the page and are precached", () => {
  assert.ok(index.indexOf("app/layout/buttons.css") > -1);
  assert.ok(index.indexOf("app/layout/buttons.js") > -1);
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.ok(sw.includes("/app/layout/buttons.css") && sw.includes("/app/layout/buttons.js"));
});
