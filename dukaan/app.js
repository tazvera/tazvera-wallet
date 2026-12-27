/* Shop counter: rates come from the owner's Excel file, the slip is added up in paise. */
"use strict";
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const PIN = "tazvera_dukaan_pin";
  let goods = [], cart = new Map(), handle = null, seen = 0;
  const rupees = function (p) { return "₹" + (p / 100).toLocaleString("en-IN", { maximumFractionDigits: 2 }); };
  function el(tag, text, cls) { const e = document.createElement(tag); if (text) e.textContent = text; if (cls) e.className = cls; return e; }

  /* Excel columns: A = name, B = rate in rupees, C = unit (किलो, लीटर, नग) */
  async function load(file) {
    try {
      const rows = await readXlsx(file);
      const next = rows.map(function (r) {
        return { name: String(r[0] || "").trim(), paise: Math.round(Number(r[1]) * 100), unit: String(r[2] || "किलो").trim() };
      }).filter(function (g) { return g.name && g.paise > 0; });
      if (!next.length) throw new Error("empty");
      goods = next;
      seen = file.lastModified;
      $("status").textContent = goods.length + " सामान · भाव " + new Date(seen).toLocaleString("hi-IN");
      show();
      draw();
    } catch (e) {
      $("status").textContent = "फ़ाइल पढ़ी नहीं गई। कॉलम A में नाम, B में भाव रखिए।" + (goods.length ? " पिछले भाव चल रहे हैं।" : "");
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
    const typed = window.prompt(kept ? "मालिक का PIN" : "नया PIN बनाइए (4 से 8 अंक)");
    if (!typed || !/^\d{4,8}$/.test(typed)) return false;
    const hash = Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode("dukaan:" + typed)))).join(",");
    if (!kept) { localStorage.setItem(PIN, hash); return true; }
    if (hash !== kept) window.alert("PIN गलत है।");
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
      const card = el("div", "", "item"), qty = el("input"), add = el("button", "जोड़ें");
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
    $("total").textContent = "कुल: " + rupees(total);
  }
  $("find").addEventListener("input", show);
  $("print").addEventListener("click", async function () {
    await refresh();
    if (!cart.size) return;
    $("when").textContent = new Date().toLocaleString("hi-IN");
    window.print();
  });
  $("next").addEventListener("click", function () { cart = new Map(); $("find").value = ""; show(); draw(); });
  window.addEventListener("focus", refresh);
  setInterval(refresh, 5000);
  db("readonly").then(function (h) {
    if (!h) return;
    handle = h;
    $("status").textContent = "पिछली फ़ाइल पढ़ने के लिए ‘मालिक’ दबाइए";
    refresh();
  });
  draw();
})();
