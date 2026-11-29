// One version for the whole app: APP_VERSION in app/js/00-config.js.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("APP_VERSION is defined in one file only", () => {
  assert.match(read("app/js/00-config.js"), /var APP_VERSION="\d+\.\d+\.\d+";/);
  const dir = path.join(root, "app/js");
  const defs = fs.readdirSync(dir).filter((f) => f.endsWith(".js") && /var APP_VERSION=/.test(read("app/js/" + f)));
  assert.deepEqual(defs, ["00-config.js"]);
});

test("no screen shows a hard-coded version number", () => {
  for (const f of ["app/js/25-settings.js", "app/js/20-faucet-security.js", "app/js/01-i18n.js", "app/js/26-v8-trust.js"]) {
    assert.doesNotMatch(read(f), /["'][^"'\n]*(Version|वर्शन) [89]\b/, f);
  }
});

test("the APK takes its version from APP_VERSION", () => {
  const gradle = read("android/app/build.gradle");
  assert.match(gradle, /file\("\.\.\/\.\.\/app\/js\/00-config\.js"\)/);
  assert.match(gradle, /versionName "\$\{appMajor\}\.\$\{appMinor\}\.\$\{appPatch\}"/);
  assert.doesNotMatch(gradle, /versionName '\d/);
});
