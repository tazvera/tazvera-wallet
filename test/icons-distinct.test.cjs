#!/usr/bin/env node
"use strict";
/* Rows that looked alike now have their own icons: dApps ≠ Network, Sound ≠ Notifications,
   the 12-word row ≠ Strong lock, Activity / About / Help differ. */
const fs = require("node:fs");
const assert = require("node:assert/strict");
const core = fs.readFileSync("app/js/02-core.js", "utf8");
const menu = fs.readFileSync("app/js/features/top-menu.js", "utf8");
const settings = fs.readFileSync("app/js/25-settings.js", "utf8");
for (const k of ["sound", "pulse", "life", "words"]) assert.ok(new RegExp(",\\s*" + k + ":'<").test(core), "icon " + k + " exists");
assert.match(menu, /row\("dapps",t\("menuDapps"\)/, "dApps row uses the dApps icon, not the globe");
assert.match(settings, /r\("globe",t\("network"\)/, "Network in Settings keeps the globe");
assert.match(settings, /r\("sound",t\("sndT"\)/, "Sound uses the sound icon");
assert.match(settings, /r\("bell",t\("notif"\)/, "Notifications keeps the bell");
assert.match(menu, /tile\("act",t\("act"\)/, "Activity (in the menu, not Settings) uses the activity icon");
assert.match(settings, /r\("life",t\("helpC"\)/, "Help uses the lifebuoy");
assert.match(settings, /r\("tzmark",t\("aboutT"\)/, "About uses the Tazvera line icon (tzmark)");
assert.match(settings, /r\("words",t\("slT"\),'<em>'\+esc\(t\("pinNeedW"\)\)/, "the 12-word row uses the words icon");
assert.match(settings, /r\("key",t\("slT"\),'<em>'\+esc\(passOn\(\)/, "Strong lock keeps the key");
assert.match(settings, /r\("words",t\("words12"\),chev,'data-words="1"'\)/, "the 12 secret words row uses the words icon");
console.log("the look-alike rows have their own icons");
