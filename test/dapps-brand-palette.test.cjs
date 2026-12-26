/* The dApps screen uses the wallet's brand orange, not the old green. Colours live in the token block. */
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");

test("dApps accent is the brand orange in both themes, and no green accent remains", () => {
  const css = fs.readFileSync("app/features/browser/dapps-mobile.css", "utf8");
  assert.match(css, /--dz-accent:#F06D0D;--dz-accent-fill:#F06D0D/);
  assert.equal((css.match(/--dz-accent:#F06D0D/g) || []).length, 2);
  assert.doesNotMatch(css, /--dz-accent:#(008055|4cf07a)/i);
  assert.doesNotMatch(css, /rgba\(22,160,93/);
});
