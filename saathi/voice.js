/* Reads an answer aloud: Google voice from /api/tts, the phone's own voice if that fails.
   window.saathiLevel() tells the 3D face how open the mouth should be, 0 to 1. */
"use strict";
(function () {
  let ctx = null, source = null, meter = null, turn = 0;
  const data = new Uint8Array(256);
  window.saathiWake = function () {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AC) ctx = new AC();
    if (ctx && ctx.state === "suspended") ctx.resume();
  };
  function stop() {
    if (source) { source.onended = null; source.stop(); source = null; }
  }
  /* The man never borrows the phone's voice: it may be a woman's. Silence and the reason instead. */
  const WHY = { slow_down: "आवाज़ की सीमा पूरी हो गई, थोड़ी देर बाद सुनिए।", not_configured: "आवाज़ सेवा चालू नहीं है (TTS_API_KEY)।", not_allowed: "आवाज़ सेवा ने इस पन्ने को रोका।" };
  function note(t) { const n = document.getElementById("voice-note"); if (n) n.textContent = t; }
  window.saathiSay = async function (text) {
    window.saathiWake();
    stop();
    const mine = ++turn;
    note("");
    let why = "नेटवर्क";
    try {
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 600), gender: "MALE" })
      });
      why = "कोड " + r.status;
      const j = await r.json();
      if (j.error) why = j.error + ", कोड " + r.status;
      if (!r.ok || !j.audio || !ctx) throw new Error(j.error || "tts");
      const bytes = Uint8Array.from(atob(j.audio), function (c) { return c.charCodeAt(0); });
      const sound = await ctx.decodeAudioData(bytes.buffer);
      if (mine !== turn) return;
      meter = ctx.createAnalyser();
      meter.fftSize = 256;
      source = ctx.createBufferSource();
      source.buffer = sound;
      source.connect(meter);
      meter.connect(ctx.destination);
      source.onended = function () { source = null; };
      source.start();
    } catch (e) {
      if (mine === turn) note(WHY[e.message] || "आवाज़ नहीं आ पाई (" + why + ")।");
    }
  };
  window.saathiLevel = function () {
    if (source && meter) {
      meter.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += Math.abs(data[i] - 128);
      return Math.min(1, sum / data.length / 22);
    }
    return 0;
  };
})();
