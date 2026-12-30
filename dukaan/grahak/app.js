/* Customer screen: take the order, say the total, print only after "yes". */
"use strict";
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const W = {
    hi: { hello: "नमस्ते! क्या चाहिए?", total: "कुल", ask: "पर्ची निकालूँ? हाँ या नहीं।", done: "धन्यवाद! पर्ची लीजिए।", no: "ठीक है, रद्द किया।", unclear: "यह समझ नहीं आया:", none: "यह सामान नहीं मिला।", setup: "मालिक पहले भाव की फ़ाइल जोड़ें।", type: "सामान लिखिए", hear: "सुन नहीं पाया। लिखकर बताइए।" },
    mr: { hello: "नमस्कार! काय पाहिजे?", total: "एकूण", ask: "पावती काढू का? हो किंवा नाही.", done: "धन्यवाद! पावती घ्या.", no: "ठीक आहे, रद्द केले.", unclear: "हे समजले नाही:", none: "ही वस्तू मिळाली नाही.", setup: "मालकाने आधी भावाची फाईल जोडावी.", type: "सामान लिहा", hear: "ऐकू आले नाही. लिहून सांगा." },
    en: { hello: "Hello! What would you like?", total: "Total", ask: "Print the slip? Say yes or no.", done: "Thank you! Take your slip.", no: "All right, cancelled.", unclear: "I did not understand:", none: "That item was not found.", setup: "The owner needs to add the price list first.", type: "Type your order", hear: "I could not hear. Please type." }
  };
  const lang = W[localStorage.getItem("tazvera_dukaan_lang")] ? localStorage.getItem("tazvera_dukaan_lang") : "hi";
  const T = W[lang];
  const rupees = function (p) { return "₹" + (p / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 }); };
  const goods = function () { try { return JSON.parse(localStorage.getItem("tazvera_dukaan_goods")) || []; } catch (e) { return []; } };
  let cart = new Map(), waiting = false, idle = 0;
  /* The man speaks only with a voice known to be a man's; otherwise the words stay on screen. */
  function say(text) {
    $("say").textContent = text;
    if (!window.speechSynthesis) return;
    speechSynthesis.cancel();
    const want = lang === "en" ? "en" : "hi";
    const voice = speechSynthesis.getVoices().find(function (v) { return v.lang.indexOf(want) === 0 && /\bmale\b|hemant|madhur|david|mark|ravi|prabhat/i.test(v.name); });
    if (!voice) return;
    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice; u.lang = voice.lang;
    u.onstart = function () { window.speaking = true; };
    u.onend = u.onerror = function () { window.speaking = false; };
    speechSynthesis.speak(u);
  }
  function reset() { cart = new Map(); waiting = false; clearTimeout(idle); }
  function lines() {
    return Array.from(cart.values()).map(function (x) { return { name: x.g.name, qty: x.n / 1000 + " " + x.g.unit, paise: Math.round(x.g.paise * x.n / 1000) }; });
  }
  function print() {
    const slip = $("slip"), table = document.createElement("table"), rows = lines();
    const total = rows.reduce(function (s, r) { return s + r.paise; }, 0);
    slip.textContent = new Date().toLocaleString(lang + "-IN");
    rows.concat({ name: T.total, qty: "", paise: total }).forEach(function (r) {
      const tr = table.insertRow();
      [r.name, r.qty, rupees(r.paise)].forEach(function (v) { tr.insertCell().textContent = v; });
    });
    slip.appendChild(table);
    window.print();
    window.dayBook.note(Array.from(cart.values()).map(function (x) {
      return { name: x.g.name, qty: x.n / 1000, unit: x.g.unit, paise: Math.round(x.g.paise * x.n / 1000) };
    }));
  }
  function hear(message) {
    const list = goods(), text = message.trim().toLowerCase().replace(/[.!।]/g, "");
    if (!text) return;
    if (!list.length) { say(T.setup); return; }
    clearTimeout(idle);
    /* a customer who walks away must not leave an order for the next one */
    idle = setTimeout(function () { reset(); $("say").textContent = T.hello; }, 60000);
    if (waiting && /^(हाँ|हां|हा|हो|yes|ठीक|निकालो|काढा)( |$)/.test(text)) { print(); reset(); say(T.done); return; }
    if (waiting && /^(नहीं|नही|नाही|no|cancel|रद्द)( |$)/.test(text)) { reset(); say(T.no); return; }
    const r = window.understand(message, list);
    if (r.ask) { say(r.items.length ? r.items.map(function (g) { return g.name + " " + rupees(g.paise) + " / " + g.unit; }).join(", ") : T.none); return; }
    r.add.forEach(function (x) {
      const old = cart.get(x[0].name);
      cart.set(x[0].name, { g: x[0], n: (old ? old.n : 0) + Math.round(x[1] * 1000) });
    });
    const bad = r.unclear.length ? T.unclear + " " + r.unclear.join(", ") + ". " : "";
    if (!cart.size) { say(bad || T.none); return; }
    waiting = true;
    const rows = lines();
    say(bad + rows.map(function (x) { return x.qty + " " + x.name; }).join(", ") + "। " + T.total + " " + rupees(rows.reduce(function (s, x) { return s + x.paise; }, 0)) + "। " + T.ask);
  }
  $("q").placeholder = T.type;
  $("say").textContent = T.hello;
  $("f").addEventListener("submit", function (e) { e.preventDefault(); hear($("q").value); $("q").value = ""; });
  const Hear = window.SpeechRecognition || window.webkitSpeechRecognition;
  /* With a microphone the customer only sees the man and the mic button; without one, a box to type in. */
  function fit(has) { $("mic").hidden = !has; $("q").hidden = $("send").hidden = has; $("f").style.justifyContent = "center"; }
  fit(false);
  if (Hear && navigator.mediaDevices) navigator.mediaDevices.enumerateDevices().then(function (list) {
    fit(list.some(function (d) { return d.kind === "audioinput"; }));
  }).catch(function () {});
  $("mic").addEventListener("click", function () {
    const r = new Hear();
    if (window.speechSynthesis) speechSynthesis.cancel();
    window.speaking = false;
    r.lang = lang + "-IN";
    r.onstart = function () { $("mic").classList.add("on"); };
    r.onend = function () { $("mic").classList.remove("on"); };
    r.onerror = function () { say(T.hear); };
    r.onresult = function (e) { hear(e.results[0][0].transcript); };
    r.start();
  });
})();
