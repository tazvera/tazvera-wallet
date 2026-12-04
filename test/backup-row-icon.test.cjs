"use strict";
/* Settings: the Backup row uses the backup icon, not the download arrow. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const settings = fs.readFileSync(path.join(__dirname, "..", "app/js/25-settings.js"), "utf8");
test("Backup row uses the backup icon", () => {
  assert.match(settings, /r\("backup",t\("bkupT"\)/);
  assert.doesNotMatch(settings, /r\("dl",t\("bkupT"\)/);
});
