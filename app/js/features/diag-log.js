/* Tazvera wallet · app/js/features/diag-log.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* A short log for testing on a phone: what the wallet did and where it stopped. It lives in memory only:
   it is not saved, not sent, and it does not hold keys, addresses or transaction data (only method names,
   screen names, states and error texts). Shown in Settings → Diagnostics, with a copy button. */
var TZLOG = (function(){
  var lines = [], t0 = Date.now();
  function stamp(){ var s = Math.round((Date.now() - t0) / 1000); return "+" + s + "s" }
  return {
    add: function(msg){ lines.push(stamp() + " " + String(msg).slice(0, 160)); if(lines.length > 120) lines.shift() },
    lines: function(){ return lines.slice() },
    clear: function(){ lines = [] }
  };
})();
/* the shell and the wallet code call this; it never throws */
window.tzLog = function(msg){ try { TZLOG.add(msg) } catch(e){} };
window.addEventListener("error", function(e){
  tzLog("error: " + String(e.message || "").slice(0, 100) + " (" + String(e.filename || "").split("/").pop() + ":" + (e.lineno || "") + ")");
});
window.addEventListener("unhandledrejection", function(e){
  tzLog("promise error: " + String((e.reason && e.reason.message) || e.reason || "").slice(0, 100));
});
function diagLogHTML(){
  var body = TZLOG.lines().slice(-60).map(function(l){ return esc(l) }).join("\n") || "-";
  return '<div class="day">'+esc("Log")+'</div><div class="card" style="padding:12px 16px">'+
    '<pre id="tzLogBox" style="margin:0;max-height:260px;overflow:auto;white-space:pre-wrap;word-break:break-word;font:12px/1.45 monospace">'+body+'</pre>'+
    '<div class="sgb" style="margin-top:10px;grid-template-columns:1fr 1fr"><button class="btnw" data-dlclear="1">Clear</button><button class="btn" data-dlcopy="1">Copy</button></div></div>';
}
document.addEventListener("click", function(e){
  var el = e.target.closest("[data-dlcopy],[data-dlclear]");
  if(!el) return;
  if(el.hasAttribute("data-dlclear")){ TZLOG.clear(); toast("Log cleared"); return sheetRefreshLog() }
  var text = TZLOG.lines().join("\n");
  try { navigator.clipboard.writeText(text).then(function(){ toast("Copied") }, function(){ toast("Copy failed") }) }
  catch(err){ toast("Copy failed") }
});
function sheetRefreshLog(){ var b = document.getElementById("tzLogBox"); if(b) b.textContent = TZLOG.lines().slice(-60).join("\n") || "-" }
