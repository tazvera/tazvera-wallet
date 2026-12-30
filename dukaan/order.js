/* Understands "1 किलो चीनी, आधा किलो मूंगफली". Anything unclear is reported, never guessed. */
"use strict";
(function (root) {
  const WORDS = { "आधा": 0.5, "अर्धा": 0.5, "half": 0.5, "पाव": 0.25, "quarter": 0.25, "सव्वा": 1.25, "सवा": 1.25, "डेढ़": 1.5, "डेढ": 1.5, "दीड": 1.5, "ढाई": 2.5, "अडीच": 2.5,
    "एक": 1, "one": 1, "दो": 2, "दोन": 2, "two": 2, "तीन": 3, "three": 3, "चार": 4, "four": 4, "पांच": 5, "पाँच": 5, "पाच": 5, "five": 5 };
  const UNITS = [["g", /^(ग्राम|gram|grams|gm|g)$/], ["kg", /^(किलो|कीलो|kg|kilo|kilos)$/], ["ml", /^(मिली|ml)$/], ["l", /^(लीटर|लिटर|litre|liter|l)$/], ["n", /^(नग|piece|pieces|pc)$/]];
  const ASK = /भाव|दर |दर$|किंमत|कीमत|कितने|कितना|किती|price|rate|how much/;
  const clean = function (t) {
    return String(t || "").toLowerCase().normalize("NFC").replace(/[०-९]/g, function (d) { return "०१२३४५६७८९".indexOf(d); })
      .replace(/(\d)(?=[^\d.\s])/g, "$1 ").replace(/\s+/g, " ").trim();
  };
  const unitOf = function (w) { const u = UNITS.find(function (x) { return x[1].test(w); }); return u ? u[0] : ""; };
  function findItem(part, goods) {
    let best = null, len = 0;
    const padded = " " + part + " ";
    goods.forEach(function (g) {
      [g.name].concat(g.also || []).forEach(function (n) {
        const k = clean(n);
        if (k && k.length > len && padded.indexOf(" " + k + " ") >= 0) { best = g; len = k.length; }
      });
    });
    return best;
  }
  /* -> { ask: true, items } for a price question, else { add: [[item, qty]], unclear: [text] } */
  function understand(message, goods) {
    const text = clean(message).replace(/[?!।]/g, " ");
    const parts = text.split(/,| और | आणि | and |\+/).map(function (p) { return p.replace(/\s+/g, " ").trim(); }).filter(Boolean);
    if (ASK.test(text)) return { ask: true, items: parts.map(function (p) { return findItem(p, goods); }).filter(Boolean) };
    const add = [], unclear = [];
    parts.forEach(function (p) {
      const g = findItem(p, goods), words = p.split(" ");
      const numbers = words.map(function (w) { return /^\d+(\.\d+)?$/.test(w) ? Number(w) : WORDS[w]; }).filter(function (n) { return n !== undefined; });
      if (!g || numbers.length !== 1) { unclear.push(p); return; }
      const said = words.map(unitOf).filter(Boolean)[0] || "", sold = unitOf(clean(g.unit));
      let q = numbers[0];
      if (said === "g" && sold === "kg") q /= 1000;
      else if (said === "ml" && sold === "l") q /= 1000;
      else if (said && said !== sold) { unclear.push(p); return; }
      if (q > 0 && q <= 10000) add.push([g, q]); else unclear.push(p);
    });
    return { ask: false, add: add, unclear: unclear };
  }
  root.understand = understand;
})(typeof window === "undefined" ? module.exports : window);
