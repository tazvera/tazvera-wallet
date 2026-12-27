/* Tazvera shared components as HTML builders. Every piece of text passes through tzEsc, so nothing from the
   chain, a token list or a user is written into the page as markup. */
"use strict";
function tzFieldHTML(o){
  var id=o.id?' id="'+tzEsc(o.id)+'"':"";
  var amt=o.readonly?'<span class="tz-field-amount" aria-live="polite">'+tzEsc(o.amount||"0")+'</span>':
    '<input class="tz-field-amount"'+id+' type="text" inputmode="decimal" autocomplete="off" placeholder="0.0" value="'+tzEsc(o.amount||"")+'" aria-label="'+tzEsc(o.label||"Amount")+'">';
  var max=(o.max&&!o.readonly)?'<button type="button" class="tz-field-max" data-max="1">MAX</button>':"";
  var bal=o.balance!=null?'<span>Balance: '+tzEsc(o.balance)+'</span>':"<span></span>";
  return '<div class="tz-field"><div class="tz-field-top"><span>'+tzEsc(o.label||"")+'</span>'+bal+'</div>'+
    '<div class="tz-field-row">'+amt+max+
    '<button type="button" class="tz-token" data-token="1" aria-label="'+tzEsc("Choose token: "+(o.symbol||""))+'">'+tzEsc(o.symbol||"Select")+tzIcon("chevron",16)+'</button>'+
    '</div></div>';
}
function tzInfoRowHTML(label,value,tone){
  var cls="tz-row-value"+(tone?" tz-row-value--"+tone:"");
  return '<div class="tz-row"><span class="tz-row-label">'+tzEsc(label)+'</span><span class="'+cls+'">'+tzEsc(value)+'</span></div>';
}
/* A bottom sheet. body is an array of ready rows (from tzInfoRowHTML) or plain text; actions is an array of
   ready buttons (from tzButtonHTML). Only the title and note are escaped here; body and actions are trusted markup. */
function tzSheetHTML(o){
  var note=o.note?'<p class="tz-sheet-note">'+tzEsc(o.note)+'</p>':"";
  var body=o.body&&o.body.length?'<div class="tz-sheet-body">'+o.body.join("")+'</div>':"";
  var actions=o.actions&&o.actions.length?'<div class="tz-sheet-actions">'+o.actions.join("")+'</div>':"";
  return '<div class="tz-sheet" role="dialog" aria-modal="true" aria-label="'+tzEsc(o.title||"")+'"><div class="tz-sheet-grab"></div>'+
    '<div class="tz-sheet-title">'+tzEsc(o.title||"")+'</div>'+note+body+actions+'</div>';
}
