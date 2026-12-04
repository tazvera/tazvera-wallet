"use strict";
/* Settings: the Theme row uses our own theme icon (from the 23-icon set), not the old moon. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const settings = fs.readFileSync(path.join(__dirname, "..", "app/js/25-settings.js"), "utf8");
test("Theme row uses the theme icon", () => {
  assert.match(settings, /r\("theme",t\("theme"\)/);
  assert.doesNotMatch(settings, /r\("moon",t\("theme"\)/);
});
