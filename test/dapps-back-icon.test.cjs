/* The dApps back button draws the in-house back icon, not a text arrow glyph. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.join(__dirname, "..");
const src = fs.readFileSync(path.join(root, "app", "browser", "dapps", "dapps.js"), "utf8");
const css = fs.readFileSync(path.join(root, "app", "features", "browser", "dapps-mobile.css"), "utf8");

test("the dApps back button uses the icon set", () => {
  assert.match(src, /class="tz-dapps-back"[^>]*aria-label="Back">'\+tzIcon\("back",22\)\+'<\/button>/);
  assert.equal(src.includes(">←</button>"), false);
});

test("the back button rule no longer sets a text size for the glyph", () => {
  const rule = css.slice(css.indexOf(".scr.tab-brw .tz-dapps-back{"), css.indexOf("}", css.indexOf(".scr.tab-brw .tz-dapps-back{")));
  assert.equal(/font-size/.test(rule), false);
});
