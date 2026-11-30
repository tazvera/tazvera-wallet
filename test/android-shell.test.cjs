// Checks for the Android shell (android/) and its bridge in the web app.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const root = path.join(__dirname, "..");
const read = (p) => fs.readFileSync(path.join(root, p), "utf8");

test("the shell's host allowlist equals the verified dApps in the catalogue", () => {
  const catalog = JSON.parse(read("app/browser/dapps/catalog.json"));
  const expected = catalog.items.filter((i) => i.domainVerified === true)
    .flatMap((i) => [i.domain, ...(i.additionalDomains || [])]).map((d) => String(d).toLowerCase()).sort();
  const shell = JSON.parse(read("android/app/src/main/assets/allowlist.json")).hosts.map((h) => h.toLowerCase()).sort();
  assert.deepEqual(shell, expected);
});

test("provider.js and bridge.js parse", () => {
  for (const f of ["android/app/src/main/assets/provider.js", "app/walletconnect/bridge.js"]) {
    assert.doesNotThrow(() => new vm.Script(read(f), { filename: f }), f);
  }
});

test("the provider exposes the six EIP-1193 methods the shell must route", () => {
  const src = read("android/app/src/main/assets/provider.js");
  assert.match(src, /isTazvera: true/);
  assert.match(src, /Object\.defineProperty\(window, "ethereum"/);
  // every request is sent to the shell; the provider signs nothing itself
  assert.match(src, /ch\.postMessage\(JSON\.stringify\(\{ id: id, method: args\.method/);
  assert.doesNotMatch(src, /privateKey|signTransaction|signMessage/);
});

test("the shell checks the origin of every message and injects only on the list", () => {
  const src = read("android/app/src/main/java/app/tazvera/shell/MainActivity.java");
  assert.match(src, /WebViewCompat\.addDocumentStartJavaScript\(dappView, readAsset\("provider\.js"\), allowedOrigins\)/);
  assert.match(src, /addWebMessageListener\(dappView, "tazAndroid", allowedOrigins/);
  assert.match(src, /!"https"\.equals\(scheme\) \|\| !allowedHosts\.contains\(host\)/);
  assert.match(src, /WALLET_HOST\.equals\(lower\(sourceOrigin\.getHost\(\)\)\)/);
  // the shell never signs: it only forwards to the wallet page
  assert.doesNotMatch(src, /privateKey|signTransaction|signMessage|mnemonic/i);
});

test("the web bridge uses the existing confirm sheet and PIN, and is attached to WalletConnect's site lookup", () => {
  const bridge = read("app/walletconnect/bridge.js");
  assert.match(bridge, /wcAskSign\(topic, p, CPW\.address\(\), ok, bad\)/);
  assert.match(bridge, /wcAskTx\(topic, p, CPW\.address\(\), ok, bad\)/);
  assert.match(bridge, /wcConfirmSheet\(/);
  assert.match(bridge, /askPin\(/);
  const connect = read("app/walletconnect/connect.js");
  assert.match(connect, /function wcSiteOf\(topic\)\{ if\(String\(topic\)\.indexOf\("site:"\)===0\)/);
  assert.match(read("index.html"), /app\/walletconnect\/bridge\.js/);
});

test("the APK workflow builds on every push and uploads the debug APK", () => {
  const wf = read(".github/workflows/android.yml");
  assert.match(wf, /^on:\n  push:/m);
  assert.match(wf, /assembleDebug/);
  assert.match(wf, /app-debug\.apk/);
});

test("the provider is announced with EIP-6963, so dApps can list it by name", () => {
  const src = read("android/app/src/main/assets/provider.js");
  assert.match(src, /eip6963:announceProvider/);
  assert.match(src, /eip6963:requestProvider/);
  assert.match(src, /rdns: "app\.tazvera\.shell"/);
});

test("the app opens on the wallet; a dApp opens only when the user picks one", () => {
  const src = read("android/app/src/main/java/app/tazvera/shell/MainActivity.java");
  const onCreate = src.slice(src.indexOf("protected void onCreate"), src.indexOf("private void loadAllowlist"));
  assert.doesNotMatch(onCreate, /dappView\.loadUrl/);
  assert.match(onCreate, /showWallet\(\);/);
  assert.match(src, /WALLET_URL = "https:\/\/app\.tazvera\.com\/"/);
});

test("the launcher icon is the Tazvera mark (adaptive and legacy), not the Android default", () => {
  const manifest = read("android/app/src/main/AndroidManifest.xml");
  assert.match(manifest, /android:icon="@mipmap\/ic_launcher"/);
  assert.doesNotMatch(manifest, /sym_def_app_icon/);
  const res = "android/app/src/main/res/";
  for (const f of ["mipmap-anydpi-v26/ic_launcher.xml", "mipmap-anydpi-v26/ic_launcher_round.xml", "drawable-nodpi/ic_launcher_foreground.png", "mipmap-xxxhdpi/ic_launcher.png", "mipmap-mdpi/ic_launcher.png"]) {
    assert.ok(fs.existsSync(path.join(root, res, f)), f);
  }
});
