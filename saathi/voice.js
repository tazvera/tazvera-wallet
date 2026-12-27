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
  /* The man never borrows the phone's voice. If the voice service fails, the speaker
     buttons are put away quietly; the reason stays in the server log and this console. */
  function mute(why) { console.warn("voice: " + why); document.body.classList.add("no-voice"); }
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
      if (!r.ok || !j.audio || !ctx) throw new Error(j.error || "tts");
      document.body.classList.remove("no-voice");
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
      mute(e.message);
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
