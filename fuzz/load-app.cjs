/* Loads the app's own amount functions (the same code the wallet runs) so the fuzzer can instrument them.
   Each app file is copied into .build/ with one line added that exports its functions, then required. */
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..");
const BUILD = path.join(__dirname, ".build");

const FILES = {
  "btc-send": { src: "app/bitcoin/btc-send.js", names: ["btcParseSats"] },
  "tron-send": { src: "app/tron/tron-send.js", names: ["tronParseUnits", "tronFmtUnits"] },
  "typed": { src: "app/walletconnect/typed.js", names: ["typedParse", "typedClean", "typedRows"] },
};

function loadApp() {
  // The app files expect these globals to exist at load time (they only use them inside functions).
  globalThis.window = globalThis;
  globalThis.L = globalThis.L || { en: {}, hi: {} };
  globalThis.S = globalThis.S || { lang: "en" };
  globalThis.t = globalThis.t || ((k) => k);
  fs.mkdirSync(BUILD, { recursive: true });
  const out = {};
  for (const [name, f] of Object.entries(FILES)) {
    const code = fs.readFileSync(path.join(ROOT, f.src), "utf8");
    const file = path.join(BUILD, name + ".cjs");
    fs.writeFileSync(file, code + "\nmodule.exports = { " + f.names.join(", ") + " };\n");
    Object.assign(out, require(file));
  }
  return out;
}
module.exports = { loadApp };
