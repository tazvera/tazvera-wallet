/* Shared components: escaping, structure, and only token colours in the styles. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const css = fs.readFileSync(path.join(root, "app", "layout", "components.css"), "utf8");
const js = fs.readFileSync(path.join(root, "app", "layout", "components.js"), "utf8");
const icons = fs.readFileSync(path.join(root, "app", "layout", "icons.js"), "utf8");
const buttons = fs.readFileSync(path.join(root, "app", "layout", "buttons.js"), "utf8");
const index = fs.readFileSync(path.join(root, "index.html"), "utf8");
const ctx = {};
vm.createContext(ctx);
vm.runInContext(icons + ";" + buttons + ";" + js + ";this.F=tzFieldHTML;this.R=tzInfoRowHTML;this.S=tzSheetHTML;this.B=tzButtonHTML;", ctx);

test("the token field shows the label, amount, balance, MAX and the token button", () => {
  const h = ctx.F({ label: "From", amount: "0.5", balance: "1.2", symbol: "BNB", max: true, id: "amt" });
  assert.match(h, /class="tz-field"/);
  assert.match(h, /Balance: 1\.2/);
  assert.match(h, /data-max="1"/);
  assert.match(h, /data-token="1"/);
  assert.match(h, /id="amt"/);
});

test("a read-only field has no input and no MAX", () => {
  const h = ctx.F({ label: "To", amount: "10", symbol: "CAKE", readonly: true, max: true });
  assert.equal(/<input/.test(h), false);
  assert.equal(/data-max/.test(h), false);
  assert.match(h, /aria-live="polite"/);
});

test("the info row escapes its text and applies the tone", () => {
  const h = ctx.R("Price <script>", "15 CAKE", "ok");
  assert.match(h, /tz-row-value--ok/);
  assert.match(h, /Price &lt;script&gt;/);
  assert.equal(/<script>/.test(h), false);
});

test("the sheet has a dialog role, title, rows and actions", () => {
  const h = ctx.S({ title: "Review swap", note: "Input is estimated.", body: [ctx.R("Pay", "0.1 BNB")], actions: [ctx.B("Confirm swap", { variant: "primary" })] });
  assert.match(h, /role="dialog"/);
  assert.match(h, /aria-modal="true"/);
  assert.match(h, /Review swap/);
  assert.match(h, /Confirm swap/);
});

test("the sheet escapes the title and note", () => {
  const h = ctx.S({ title: "<img src=x onerror=1>", note: "<b>x</b>" });
  assert.equal(/<img/.test(h), false);
  assert.equal(/<b>/.test(h), false);
});

test("component styles use only token colours", () => {
  assert.equal(/#[0-9a-fA-F]{3,6}\b/.test(css), false);
});

test("components load in the page and are precached", () => {
  assert.ok(index.indexOf("app/layout/components.css") > -1 && index.indexOf("app/layout/components.js") > -1);
  const sw = fs.readFileSync(path.join(root, "sw.js"), "utf8");
  assert.ok(sw.includes("/app/layout/components.css") && sw.includes("/app/layout/components.js"));
});
