#!/usr/bin/env node
"use strict";
/* Families: General Sans (English text, titles, buttons) with Mukta (Hindi), Clash Display (headings), IBM Plex Mono (addresses, hashes, amounts), Britney (wallet name on the opening screen and the PIN screen only). Poppins and Russo One are not used.
   No text is smaller than 12px except one 9px token badge inside a 40px circle. */
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const css = fs.readFileSync("app/css/app.css", "utf8");
const fonts = fs.readFileSync("app/fonts/fonts.css", "utf8");

assert.match(css, /html,body\{[^}]*font-family:"General Sans", "Mukta",system-ui,sans-serif\}/, "English: General Sans first, Mukta second");
assert.doesNotMatch(css, /html\[lang="hi"\][^{]*\{[^}]*font-family:Mukta/, "Hindi: no switch to Mukta; the same stack for both languages");
assert.match(css, /--mu:#4A515C/, "muted grey is the deeper value");
assert.match(css, /\.addr\{[^}]*font-family:"IBM Plex Mono"/, "addresses use IBM Plex Mono");
assert.match(css, /\.ad\{[^}]*font-family:"IBM Plex Mono"/, "hash lines use IBM Plex Mono");
assert.ok(/@font-face\{font-family:"General Sans";font-weight:400;/.test(fonts), "General Sans 400 face in fonts.css");
assert.ok(fs.existsSync("app/fonts/GeneralSans-Regular.woff2") && fs.existsSync("app/fonts/GeneralSans-SemiBold.woff2"), "General Sans files shipped in app/fonts");
assert.ok(fs.existsSync("app/fonts/ClashDisplay-SemiBold.woff2") && fs.existsSync("app/fonts/ClashDisplay-Bold.woff2"), "Clash Display files shipped in app/fonts");
assert.ok(fs.readFileSync("sw.js", "utf8").includes("/app/fonts/GeneralSans-Regular.woff2"), "General Sans in the precache list");

function walk(dir, out) { for (const f of fs.readdirSync(dir)) { const p = path.join(dir, f); if (fs.statSync(p).isDirectory()) walk(p, out); else if (p.endsWith(".css") && !p.startsWith("app/fonts")) out.push(p); } return out; }
const small = [];
for (const f of walk("app", [])) {
  const s = fs.readFileSync(f, "utf8");
  for (const m of s.matchAll(/font-size\s*:\s*([\d.]+)px|font:\s*\d{3}\s+([\d.]+)px/g)) {
    const v = Number(m[1] || m[2]);
    if (v < 12) small.push(f + ": " + v + "px");
  }
}
assert.deepEqual(small, ["app/features/browser/dapps-mobile.css: 9px"], "only the 9px token badge stays below 12px");
console.log("three font families; no text below 12px except the 9px badge");

/* html[lang="hi"] is set by theme() (start-up in boot(), and after a language change in the language picker).
   These checks fail if either path stops calling it. */
const core = fs.readFileSync("app/js/02-core.js", "utf8");
const boot = fs.readFileSync("app/js/30-render-boot.js", "utf8");
assert.ok(/document\.documentElement\.lang=S\.lang==="hi"\?"hi":"en"/.test(core), "theme() sets the page language from S.lang");
assert.ok(/async function boot\(\)\{theme\(\);/.test(boot), "boot() calls theme() at start-up");
assert.ok(/S\.lang=v;lss\("lang",v\);theme\(\)/.test(boot), "the language picker calls theme() after saving");
console.log("page language is set at start-up and on change");
