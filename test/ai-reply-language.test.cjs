/* Tazvera wallet · AI server reply: a Hindi question gets a Hindi answer; a wrong-language answer is never sent.
   Runs the real api/ai.js handler with Gemini stubbed. Run with: node --test test/ai-reply-language.test.cjs */
"use strict";
const { test, beforeEach } = require("node:test");
const assert = require("node:assert");
const path = require("path");

const guardPath = require.resolve(path.join(__dirname, "..", "lib", "guard.js"));
const aiPath = require.resolve(path.join(__dirname, "..", "api", "ai.js"));
require.cache[guardPath] = { id: guardPath, filename: guardPath, loaded: true, exports: { originOk: () => true, check: async () => true } };
process.env.GEMINI_API_KEY = "test-key";

let replies = [], calls = [];
global.fetch = async (url, opts) => {
  calls.push(JSON.parse(opts.body));
  const text = replies.length > 1 ? replies.shift() : replies[0];
  return { ok: true, json: async () => ({ candidates: [{ content: { parts: [{ text }] } }] }) };
};
function run(question, lang) {
  delete require.cache[aiPath];
  const handler = require(aiPath);
  const res = { statusCode: 0, headers: {}, setHeader(k, v) { this.headers[k] = v }, end(b) { this.body = b } };
  return handler({ method: "POST", body: { messages: [{ role: "user", text: question }], lang } }, res).then(() => res);
}
beforeEach(() => { calls = []; replies = []; });

test("a Hindi question: an English first answer is not sent; the Hindi one is", async () => {
  replies = ["The fee is about 0.001 BNB.", "नेटवर्क फ़ीस लगभग 0.001 BNB है।"];
  const res = await run("नेटवर्क फ़ीस कितनी है?", "en");
  assert.equal(res.statusCode, 200);
  assert.equal(JSON.parse(res.body).text, "नेटवर्क फ़ीस लगभग 0.001 BNB है।");
});

test("a Hindi question sends the Hindi rule to Gemini, even when the app is in English", async () => {
  replies = ["नमस्ते"];
  await run("मेरा बैलेंस कितना है?", "en");
  const sys = calls[0].systemInstruction.parts[0].text;
  assert.match(sys, /Reply in Hindi \(Devanagari script\)/);
});

test("an English question does not get the Hindi-only rule", async () => {
  replies = ["Your balance is shown on Home."];
  await run("What is my balance?", "hi");
  const sys = calls[0].systemInstruction.parts[0].text;
  assert.doesNotMatch(sys, /Reply in Hindi \(Devanagari script\)/);
});

test("if every answer comes back in English to a Hindi question, nothing English is sent", async () => {
  replies = ["Sorry, English only."];
  const res = await run("बिटकॉइन का भाव क्या है?", "hi");
  assert.notEqual(res.statusCode, 200, "no English answer is returned to a Hindi question");
});

test("the system rules say no future or tomorrow price, and give no number", async () => {
  replies = ["ok"];
  await run("What will bitcoin cost tomorrow?", "en");
  const sys = calls[0].systemInstruction.parts[0].text;
  assert.match(sys, /future, tomorrow's or next week's price/);
  assert.match(sys, /give no number/);
});
