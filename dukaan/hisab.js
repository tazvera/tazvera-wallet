/* Day book: every printed slip is noted on this computer. Money is in paise. */
"use strict";
(function () {
  const KEY = "tazvera_dukaan_sales";
  const read = function () {
    const rows = JSON.parse(localStorage.getItem(KEY) || "[]");
    if (!Array.isArray(rows)) throw new Error("bad");
    return rows;
  };
  const day = function (ms) { const d = new Date(ms); return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); };
  window.dayBook = {
    /* lines: [{ name, qty, unit, paise }]. A book that cannot be read is never overwritten. */
    note: function (lines) {
      try {
        const rows = read();
        rows.push({ when: Date.now(), lines: lines });
        localStorage.setItem(KEY, JSON.stringify(rows));
        return true;
      } catch (e) { console.warn("day book not saved", e); return false; }
    },
    today: function (now) {
      const rows = read().filter(function (s) { return day(s.when) === day(now || Date.now()); });
      const items = new Map();
      let total = 0;
      rows.forEach(function (s) {
        s.lines.forEach(function (l) {
          total += l.paise;
          const old = items.get(l.name) || { name: l.name, unit: l.unit, qty: 0, paise: 0 };
          old.qty = Math.round((old.qty + l.qty) * 1000) / 1000;
          old.paise += l.paise;
          items.set(l.name, old);
        });
      });
      return { slips: rows.length, total: total, items: Array.from(items.values()).sort(function (a, b) { return b.paise - a.paise; }) };
    },
    /* a file Excel opens; a name can never start a formula */
    csv: function () {
      const cell = function (v) { return '"' + String(v).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""') + '"'; };
      const out = [["तारीख", "समय", "पर्ची", "सामान", "मात्रा", "इकाई", "रकम ₹"]];
      read().forEach(function (s, i) {
        s.lines.forEach(function (l) { out.push([day(s.when), new Date(s.when).toLocaleTimeString("en-IN"), i + 1, l.name, l.qty, l.unit, (l.paise / 100).toFixed(2)]); });
      });
      return "\ufeff" + out.map(function (r) { return r.map(cell).join(","); }).join("\r\n");
    }
  };
})();
