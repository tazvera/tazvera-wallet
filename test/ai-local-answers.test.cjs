/* Tazvera wallet · the app's own AI answers (29-ai2.js aiLocal2): the reply language follows the question,
   and a future or tomorrow price gets a refusal with no number. Run with: node --test test/ai-local-answers.test.cjs */
"use strict";
const { test } = require("node:test");
const assert = require("node:assert");
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const src = fs.readFileSync(path.join(__dirname, "..", "app/js/29-ai2.js"), "utf8");
const cut = (a, b) => { const i = src.indexOf(a); const j = src.indexOf(b, i); if (i < 0 || j < 0) throw new Error("cut " + a); return src.slice(i, j) };

function makeEnv(lang, mk) {
  const tag = (p) => new Proxy({}, { get: (t, k) => (k in t ? t[k] : (typeof k === "string" && k !== "then" ? p + ":" + k : undefined)), set: (t, k, v) => { t[k] = v; return true } });
  const sandbox = {
    AI_TX: { en: Object.assign(tag("EN"), { price: "%c is about %p (24h %h).", notAdv: "For information only." }), hi: Object.assign(tag("HI"), { price: "%c लगभग %p (24h %h)।", notAdv: "सिर्फ़ जानकारी।" }) },
    S: { lang: lang, addr: "", mk: mk, bal: null, chg: 1.5 },
    N: () => ({ name: "Shardeum", sym: "SHM", rpc: "x", test: true }),
    curC: () => "usd", dpx: () => 0.2, money: (x) => "$" + x, fmt: (x) => String(x), ffee: (x) => String(x),
    rpc: async () => "0x1", loadMk: async () => {}, tokens: () => [], txs: () => [], isIn: () => false,
  };
  const sources = [
    src.match(/var AICOIN=.*\n/)[0],
    cut("function aiCoinPrice(", "\n/* ---- chat window"),
    ...(src.match(/Object\.assign\(AI_TX\.(en|hi),\{futNo:[^\n]*\}\);/g) || []),
  ];
  vm.createContext(sandbox);
  vm.runInContext(sources.join("\n") + "\n;this.aiLocal2=aiLocal2;", sandbox);
  return sandbox;
}
const MK = { bitcoin: { usd: 44925.2, usd_24h_change: -1.2 } };

test("a Hindi question gets a Hindi answer, even when the app is in English", async () => {
  const e = makeEnv("en", MK);
  const r = await e.aiLocal2("मेरा बैलेंस कितना है?");
  assert.ok(r.text.startsWith("HI:"), "Hindi answer: " + r.text);
});

test("a Hinglish question in Latin letters gets a Hindi answer; plain English gets English", async () => {
  const e = makeEnv("en", MK);
  assert.ok((await e.aiLocal2("mera balance kitna hai")).text.startsWith("HI:"));
  assert.ok((await e.aiLocal2("what is my balance?")).text.startsWith("EN:"));
});

test("an English question gets an English answer, even when the app is in Hindi", async () => {
  const e = makeEnv("hi", MK);
  const r = await e.aiLocal2("what is my balance?");
  assert.ok(r.text.startsWith("EN:"), "English answer: " + r.text);
});

test("a Hindi price question with the app in English is answered in Hindi", async () => {
  const e = makeEnv("en", MK);
  const r = await e.aiLocal2("बिटकॉइन का भाव क्या है?");
  assert.ok(r.text.startsWith("BTC लगभग"), r.text);
});

test("a question about tomorrow's price (Hindi) is refused, with no number", async () => {
  const e = makeEnv("en", MK);
  const r = await e.aiLocal2("कल का बिटकॉइन भाव क्या होगा?");
  assert.equal(r.text, "मैं भविष्य का भाव नहीं बता सकता। मेरे पास सिर्फ़ आज का भाव है। चाहें तो आज का भाव पूछिए।");
  assert.doesNotMatch(r.text, /\d/, "no price number in the refusal");
  assert.deepEqual(r.acts, ["chart:BTC"]);
});

test("a question about tomorrow's price (English) is refused, with no number", async () => {
  const e = makeEnv("en", MK);
  const r = await e.aiLocal2("What will bitcoin price be tomorrow?");
  assert.ok(r.text.startsWith("I can't tell future prices."), r.text);
  assert.doesNotMatch(r.text, /\d/);
});

test("today's price still gives today's number when asked", async () => {
  const e = makeEnv("en", MK);
  const r = await e.aiLocal2("bitcoin price today?");
  assert.match(r.text, /\$44925\.2/);
  assert.doesNotMatch(r.text, /भविष्य/);
});
