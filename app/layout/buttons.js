/* Tazvera button helpers. tzButtonHTML builds one consistent button; tzRun runs an action once: while it runs the
   button is busy and cannot be pressed again, so a double tap never sends a second transaction. */
"use strict";
function tzEsc(v){return String(v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
function tzButtonHTML(label,opts){
  var o=opts||{};
  var variant=o.variant||"primary";
  var cls="tz-btn tz-btn--"+variant+(o.size==="sm"?" tz-btn--sm":"");
  var attrs=(o.id?' id="'+tzEsc(o.id)+'"':"")+(o.disabled?' disabled aria-disabled="true"':"");
  return '<button type="button" class="'+cls+'"'+attrs+'>'+tzEsc(label)+'</button>';
}
/* Runs work() once for this button. A second call while it runs does nothing. The button returns to its
   previous disabled state when work finishes, whether it succeeded or failed. */
function tzRun(btn,work){
  if(!btn||btn.getAttribute("aria-busy")==="true")return Promise.resolve(undefined);
  var wasDisabled=btn.disabled;
  btn.setAttribute("aria-busy","true");
  btn.disabled=true;
  function done(){btn.removeAttribute("aria-busy");btn.disabled=wasDisabled}
  return Promise.resolve().then(work).then(function(r){done();return r},function(e){done();throw e});
}
