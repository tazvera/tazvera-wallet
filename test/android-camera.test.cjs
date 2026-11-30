/* Tazvera wallet · camera for the scanner in the APK.
   Run with: node --test test/android-camera.test.cjs
   Checks that only the wallet's own WebView can get the camera, and only for video. */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const root = path.resolve(__dirname, "..");
const read = p => fs.readFileSync(path.join(root, p), "utf8");
const manifest = read("android/app/src/main/AndroidManifest.xml");
const main = read("android/app/src/main/java/app/tazvera/shell/MainActivity.java");

test("manifest asks for the camera and does not require the hardware", () => {
  assert.match(manifest, /<uses-permission android:name="android\.permission\.CAMERA" \/>/);
  assert.match(manifest, /<uses-feature android:name="android\.hardware\.camera" android:required="false" \/>/);
});

test("camera permission is given only to the wallet page, only for video", () => {
  const block = main.slice(main.indexOf("walletView.setWebChromeClient("), main.indexOf("walletView.loadUrl(WALLET_URL)"));
  assert.match(block, /RESOURCE_VIDEO_CAPTURE\.equals\(res\[0\]\)/);
  assert.match(block, /res\.length != 1/);
  assert.match(block, /WALLET_HOST\.equals\(lower\(u\.getHost\(\)\)\)/);
  assert.match(block, /"https"\.equals\(u\.getScheme\(\)\)/);
  assert.match(block, /request\.deny\(\)/);
  assert.match(block, /requestPermissions\(new String\[\] \{ Manifest\.permission\.CAMERA \}, REQ_CAMERA\)/);
});

test("the dApp view gets no camera handler", () => {
  const dapp = main.slice(main.indexOf("private void setupDapp()"), main.indexOf("private void setupWallet()"));
  assert.doesNotMatch(dapp, /setWebChromeClient|onPermissionRequest/);
});

test("the permission answer grants or denies the waiting request", () => {
  assert.match(main, /public void onRequestPermissionsResult\(int requestCode/);
  assert.match(main, /PackageManager\.PERMISSION_GRANTED\) r\.grant\(r\.getResources\(\)\)/);
  assert.match(main, /else r\.deny\(\)/);
});
