/* Tazvera Saathi, first trial: chat only. Nothing is stored on the phone or by this page. */
"use strict";
(function () {
  const $ = function (id) { return document.getElementById(id); };
  const log = $("log"), box = $("m"), send = $("send");
  let talk = [];
  const WHY = {
    secret: "इसमें 12 शब्द या private key जैसा कुछ है। इसे कभी किसी को न भेजें।",
    slow_down: "आज या इस समय की सीमा पूरी हो गई। थोड़ी देर बाद पूछिए।",
    not_configured: "सहायक सेवा अभी चालू नहीं है।"
  };
  function add(cls, text) {
    const d = document.createElement("div");
    d.className = "msg " + cls;
    d.textContent = text;
    log.appendChild(d);
    log.scrollTop = log.scrollHeight;
    return d;
  }
  /* The 3D man is downloaded only when asked for. */
  $("face").addEventListener("click", function () {
    const stage = $("stage");
    stage.hidden = !stage.hidden;
    window.saathiWake();
    if (!stage.hidden && !stage.dataset.loaded) {
      stage.dataset.loaded = "1";
      stage.textContent = "लोड हो रहा है…";
      import("/saathi/robot.js").catch(function () { stage.textContent = "रोबोट लोड नहीं हुआ।"; });
    }
  });
  $("clear").addEventListener("click", function () {
    talk = [];
    log.querySelectorAll(".msg").forEach(function (d) { d.remove(); });
  });
  $("f").addEventListener("submit", async function (e) {
    e.preventDefault();
    const text = box.value.trim();
    if (!text || send.disabled) return;
    send.disabled = true;
    window.saathiWake();
    box.value = "";
    add("me", text);
    const low = text.toLowerCase();
    window.saathiCue = /अलविदा|फिर मिल|\bbye\b/.test(low) ? "wave"
      : /नमस्ते|नमस्कार|धन्यवाद|\b(hi|hello|thanks|thank you)\b/.test(low) ? "namaste" : "";
    const wait = add("bot wait", "");
    wait.setAttribute("aria-label", "जवाब आ रहा है");
    wait.appendChild(document.createElement("i"));
    talk.push({ role: "user", text: text });
    try {
      const r = await fetch("/api/ai", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ mode: "saathi", lang: "hi", messages: talk.slice(-6) })
      });
      const j = await r.json().catch(function () { return {}; });
      if (!r.ok || !j.text) throw new Error(j.error || "upstream");
      wait.classList.remove("wait");
      wait.textContent = j.text;
      const hear = document.createElement("button");
      hear.type = "button"; hear.className = "tool hear";
      hear.setAttribute("aria-label", "सुनिए");
      hear.addEventListener("click", function () { window.saathiSay(j.text); });
      const copy = document.createElement("button");
      copy.type = "button"; copy.className = "tool copy";
      copy.setAttribute("aria-label", "कॉपी करें");
      copy.addEventListener("click", function () {
        navigator.clipboard.writeText(j.text).then(function () {
          copy.classList.add("done");
          setTimeout(function () { copy.classList.remove("done"); }, 1200);
        }).catch(function () {});
      });
      const tools = document.createElement("div");
      tools.className = "tools";
      tools.append(hear, copy);
      wait.appendChild(tools);
      if (!$("stage").hidden) window.saathiSay(j.text);
      talk.push({ role: "model", text: j.text });
    } catch (err) {
      talk.pop();
      wait.classList.remove("wait");
      wait.textContent = WHY[err.message] || "जवाब नहीं आ पाया। दोबारा कोशिश कीजिए।";
    }
    send.disabled = false;
    log.scrollTop = log.scrollHeight;
  });
})();
