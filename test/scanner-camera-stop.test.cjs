"use strict";
/* H24: closing the scanner while the camera permission prompt is open must not leave the camera running. */
const test = require("node:test");
const assert = require("node:assert");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const src = fs.readFileSync(path.join(__dirname, "..", "app/js/11-scan.js"), "utf8");

test("a camera granted after the scanner was closed is stopped at once", async () => {
  let resolveStream;
  let stopped = 0;
  const fakeStream = { getTracks: () => [{ stop: () => { stopped++; } }] };
  const ctx = {
    window: { jsQR: function () { return null } },
    navigator: { mediaDevices: { getUserMedia: () => new Promise(r => { resolveStream = r; }) } },
    document: { createElement: () => ({}), head: { appendChild() {} } },
    sheet() {}, closeSheet() {}, $: () => null, t: () => "", esc: x => String(x),
    requestAnimationFrame() {}, console,
  };
  vm.createContext(ctx);
  vm.runInContext(src + ";this.scan=scan;this.stopCam=stopCam;this.getCam=function(){return camStream};", ctx);
  const pending = ctx.scan();
  ctx.stopCam();                 // the user closes the sheet while the prompt is open
  resolveStream(fakeStream);     // the user then allows the camera
  await pending;
  assert.equal(stopped, 1, "the new camera must be stopped");
  assert.equal(ctx.getCam(), null, "no camera is kept open");
});
