/* Fuzz target: the dApp's EIP-712 typed data is untrusted. Turning it into rows for the sheet must never throw
   (a throw leaves the request with no answer). Run from fuzz/: npx jazzer typed-data */
"use strict";
const { loadApp } = require("../load-app.cjs");
const app = loadApp();

module.exports.fuzz = function (data) {
  let d;
  try { d = app.typedParse(data.toString("utf8")); } catch (e) { return; } // a request that is not even an object is rejected on purpose
  app.typedClean(d.types);
  const out = app.typedRows(d);
  if (!out || !Array.isArray(out.rows) || !Array.isArray(out.warn)) throw new Error("typedRows must return rows and warnings");
};
