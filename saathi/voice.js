/* Reads an answer aloud: Google voice from /api/tts, the phone's own voice if that fails.
   window.saathiLevel() tells the 3D face how open the mouth should be, 0 to 1. */
"use strict";
(function () {
  let ctx = null, source = null, meter = null, device = false, turn = 0;
  const data = new Uint8Array(256);
  window.saathiWake = function () {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!ctx && AC) ctx = new AC();
    if (ctx && ctx.state === "suspended") ctx.resume();
  };
  function stop() {
    if (source) { source.onended = null; source.stop(); source = null; }
    device = false;
    if (window.speechSynthesis) speechSynthesis.cancel();
  }
  function own(text) {
    if (!window.speechSynthesis) return;
    const u = new SpeechSynthesisUtterance(text);
    u.lang = /[\u0900-\u097F]/.test(text) ? "hi-IN" : "en-IN";
    u.onstart = function () { device = true; };
    u.onend = u.onerror = function () { device = false; };
    speechSynthesis.speak(u);
  }
  window.saathiSay = async function (text) {
    window.saathiWake();
    stop();
    const mine = ++turn;
    try {
      const r = await fetch("/api/tts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ text: text.slice(0, 600), gender: "MALE" })
      });
      const j = await r.json();
      if (!r.ok || !j.audio || !ctx) throw new Error("tts");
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
      if (mine === turn) own(text);
    }
  };
  window.saathiLevel = function () {
    if (source && meter) {
      meter.getByteTimeDomainData(data);
      let sum = 0;
      for (let i = 0; i < data.length; i++) sum += Math.abs(data[i] - 128);
      return Math.min(1, sum / data.length / 22);
    }
    return device ? Math.abs(Math.sin(performance.now() / 95) * Math.sin(performance.now() / 230)) : 0;
  };
})();
