/* Shop counter: rates come from the owner's Excel file, the slip is added up in paise. */
"use strict";
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const PIN = "tazvera_dukaan_pin";
  let goods = [], cart = new Map(), handle = null, seen = 0;
  let lang = localStorage.getItem("tazvera_dukaan_lang") || "hi";
  if (!window.LANGS[lang]) lang = "hi";
  const T = function (k) { return window.LANGS[lang][k]; };
  const locale = function () { return lang + "-IN"; };
  let customer = String(Date.now());
  function words() {
    document.documentElement.lang = lang;
    document.title = T("title") + " · Tazvera";
    document.querySelectorAll("[data-t]").forEach(function (e) { e.textContent = T(e.dataset.t); });
    document.querySelectorAll("[data-p]").forEach(function (e) { e.placeholder = T(e.dataset.p); });
    $("status").textContent = goods.length ? goods.length + " " + T("goods") + " · " + new Date(seen).toLocaleString(locale()) : T(handle ? "again" : "start");
  }
  const rupees = function (p) { return "₹" + (p / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 }); };
  function el(tag, text, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }

  /* Excel columns: A = name, B = rate in rupees, C = unit (किलो, लीटर, नग) */
  async function load(file) {
    try {
      const rows = await readXlsx(file);
      const next = rows.map(function (r) {
        return { name: String(r[0] || "").trim(), paise: Math.round(Number(r[1]) * 100), unit: String(r[2] || "किलो").trim(),
          stock: String(r[4] === undefined ? "" : r[4]).trim() !== "" && Number(r[4]) >= 0 ? Number(r[4]) : null,
          also: String(r[3] || "").split(/[,;]/).map(function (x) { return x.trim(); }).filter(Boolean) };
      }).filter(function (g) { return g.name && g.paise > 0; });
      if (!next.length) throw new Error("empty");
      goods = next;
      localStorage.setItem("tazvera_dukaan_goods", JSON.stringify(goods)); /* the customer screen reads this */
      window.dayBook.stock(goods); /* start counting from the moment a stock figure appears */
      seen = file.lastModified;
      words();
      show();
      draw();
    } catch (e) {
      $("status").textContent = T("bad");
    }
  }

  /* The chosen file is remembered, and read again whenever the owner saves it. */
  function db(mode, value) {
    return new Promise(function (done) {
      const open = indexedDB.open("tazvera_dukaan", 1);
      open.onupgradeneeded = function () { open.result.createObjectStore("k"); };
      open.onerror = function () { done(null); };
      open.onsuccess = function () {
        const s = open.result.transaction("k", mode).objectStore("k");
        const q = mode === "readwrite" ? s.put(value, "file") : s.get("file");
        q.onsuccess = function () { done(q.result); };
        q.onerror = function () { done(null); };
      };
    });
  }
  async function refresh() {
    if (!handle) return;
    try {
      if ((await handle.queryPermission()) !== "granted") return;
      const file = await handle.getFile();
      if (file.lastModified !== seen) await load(file);
    } catch (e) { /* the file is being saved just now: try again next time */ }
  }
  async function pinOk() {
    const kept = localStorage.getItem(PIN);
    const typed = window.prompt(T(kept ? "pin" : "newpin"));
    if (!typed || !/^\d{4,8}$/.test(typed)) return false;
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("dukaan:" + typed)))).join(",");
    if (!kept) { localStorage.setItem(PIN, hash); return true; }
    if (hash !== kept) window.alert(T("wrong"));
    return hash === kept;
  }
  $("owner").addEventListener("click", async function () {
    /* after a restart the browser asks once more before reading the same file */
    if (handle && (await handle.queryPermission()) !== "granted") {
      if ((await handle.requestPermission()) === "granted") { seen = 0; await refresh(); return; }
    }
    if (!(await pinOk())) return;
    if (!window.showOpenFilePicker) { $("pick").click(); return; }
    try {
      const chosen = await window.showOpenFilePicker({ types: [{ description: "Excel", accept: { "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet": [".xlsx"] } }] });
      handle = chosen[0];
      await db("readwrite", handle);
      seen = 0;
      await refresh();
    } catch (e) { /* the owner closed the window */ }
  });
  $("pick").addEventListener("change", function () { if (this.files[0]) load(this.files[0]); this.value = ""; });

  function show() {
    const q = $("find").value.trim().toLowerCase();
    $("items").textContent = "";
    goods.filter(function (g) { return g.name.toLowerCase().indexOf(q) >= 0; }).forEach(function (g) {
      const card = el("div", "", "item"), qty = el("input"), add = el("button", T("add"));
      qty.type = "number"; qty.min = "0.001"; qty.step = "any"; qty.value = "1"; qty.setAttribute("aria-label", g.name + " कितना");
      add.type = "button";
      add.addEventListener("click", function () {
        const n = Math.round(Number(qty.value) * 1000);
        if (!(n > 0 && n <= 1e7)) return;
        cart.set(g.name, (cart.get(g.name) || 0) + n);
        qty.value = "1";
        draw();
      });
      const row = el("div", "", "row");
      row.append(qty, el("span", g.unit), add);
      card.append(el("b", g.name), el("p", rupees(g.paise) + " / " + g.unit), row);
      $("items").appendChild(card);
    });
  }
  function draw() {
    let total = 0;
    $("lines").textContent = "";
    cart.forEach(function (n, name) {
      const g = goods.find(function (x) { return x.name === name; });
      if (!g) { cart.delete(name); return; }
      const sum = Math.round(g.paise * n / 1000), tr = el("tr"), drop = el("button", "✕", "drop");
      total += sum;
      drop.type = "button"; drop.setAttribute("aria-label", name + " हटाएँ");
      drop.addEventListener("click", function () { cart.delete(name); draw(); });
      const last = el("td");
      last.appendChild(drop);
      tr.append(el("td", name), el("td", n / 1000 + " " + g.unit), el("td", rupees(sum)), last);
      $("lines").appendChild(tr);
    });
    $("total").textContent = T("total") + ": " + rupees(total);
  }
  $("find").addEventListener("input", show);
  $("print").addEventListener("click", async function () {
    await refresh();
    if (!cart.size) return;
    $("when").textContent = new Date().toLocaleString(locale());
    window.print();
    const slip = [];
    cart.forEach(function (n, name) {
      const g = goods.find(function (x) { return x.name === name; });
      slip.push({ name: name, qty: n / 1000, unit: g.unit, paise: Math.round(g.paise * n / 1000) });
    });
    /* the same order printed twice is one sale */
    window.dayBook.note(slip, customer);
  });
  $("next").addEventListener("click", function () { cart = new Map(); $("find").value = ""; show(); draw(); });
  window.addEventListener("focus", refresh);
  setInterval(refresh, 5000);
  db("readonly").then(function (h) {
    if (!h) return;
    handle = h;
    words();
    refresh();
  });
  function answer(text) {
    if (!goods.length) { $("reply").textContent = T("start"); return; }
    const r = window.understand(text, goods);
    if (r.ask) {
      $("reply").textContent = r.items.length ? r.items.map(function (g) { return g.name + ": " + rupees(g.paise) + " / " + g.unit; }).join("  ·  ") : T("none");
      return;
    }
    r.add.forEach(function (x) { cart.set(x[0].name, (cart.get(x[0].name) || 0) + Math.round(x[1] * 1000)); });
    draw();
    $("reply").textContent = (r.add.length ? T("added") + " " : "") + (r.unclear.length ? T("unclear") + " " + r.unclear.join(", ") : "");
  }
  $("ask").addEventListener("submit", function (e) {
    e.preventDefault();
    if ($("q").value.trim()) { answer($("q").value); $("q").value = ""; }
  });
  const Hear = window.SpeechRecognition || window.webkitSpeechRecognition;
  if (!Hear) $("mic").hidden = true;
  $("mic").addEventListener("click", function () {
    const r = new Hear();
    r.lang = locale();
    r.onstart = function () { $("mic").classList.add("on"); };
    r.onend = function () { $("mic").classList.remove("on"); };
    r.onerror = function () { $("reply").textContent = T("nomic"); };
    r.onresult = function (e) { answer(e.results[0][0].transcript); };
    r.start();
  });
  $("lang").value = lang;
  $("lang").addEventListener("change", function () {
    lang = this.value;
    localStorage.setItem("tazvera_dukaan_lang", lang);
    $("reply").textContent = "";
    words();
    show();
    draw();
  });
  $("next").addEventListener("click", function () { $("reply").textContent = ""; customer = String(Date.now()); });
  /* put this slip on a customer's udhar, in the same book the khata page uses */
  $("credit").addEventListener("click", function () {
    if (!cart.size) return;
    const slip = [];
    cart.forEach(function (n, name) {
      const g = goods.find(function (x) { return x.name === name; });
      slip.push({ name: name, qty: n / 1000, unit: g.unit, paise: Math.round(g.paise * n / 1000) });
    });
    const total = slip.reduce(function (s, l) { return s + l.paise; }, 0);
    const who = (window.prompt("ग्राहक का नाम (" + rupees(total) + " उधार)") || "").trim().replace(/\s+/g, " ");
    if (!who || who.length > 40 || !(total > 0 && total <= 1e9)) return;
    try {
      const book = JSON.parse(localStorage.getItem("tazvera_khata_v1") || "[]");
      if (!Array.isArray(book)) throw new Error("bad");
      book.push({ name: who, paise: total, kind: "udhar", when: new Date().toISOString() });
      localStorage.setItem("tazvera_khata_v1", JSON.stringify(book));
    } catch (e) { $("reply").textContent = "खाते में नहीं लिखा गया।"; return; }
    /* counted as a sale once, even if the slip was printed first */
    window.dayBook.note(slip, customer);
    cart = new Map();
    customer = String(Date.now());
    draw();
    $("reply").textContent = who + " के खाते में " + rupees(total) + " उधार लिख दिया।";
  });
  /* today's sales: only after the owner's PIN, hidden again by the same button */
  $("book").addEventListener("click", async function () {
    if (!$("report").hidden) { $("report").hidden = true; return; }
    if (!(await pinOk())) return;
    let t;
    try { t = window.dayBook.today(); } catch (e) { $("reply").textContent = "हिसाब पढ़ा नहीं गया।"; return; }
    $("sum").textContent = "आज: " + t.slips + " पर्ची · " + rupees(t.total);
    $("sold").textContent = "";
    t.items.forEach(function (x) {
      const tr = $("sold").insertRow();
      [x.name, x.qty + " " + x.unit, rupees(x.paise)].forEach(function (v) { tr.insertCell().textContent = v; });
    });
    $("left").textContent = "";
    window.dayBook.stock(goods).forEach(function (x) {
      const tr = $("left").insertRow();
      [x.name, x.left + " " + x.unit, x.left <= 5 ? "⚠️ खत्म होने वाला" : ""].forEach(function (v) { tr.insertCell().textContent = v; });
    });
    $("report").hidden = false;
  });
  $("csv").addEventListener("click", function () {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([window.dayBook.csv()], { type: "text/csv" }));
    link.download = "dukaan-hisab.csv";
    link.click();
  });
  words();
  draw();
})();
