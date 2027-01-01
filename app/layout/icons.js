/* Tazvera icon set.
   The 14 outline icons are Google Material Symbols (outlined, 24 px, Apache License 2.0), used as they are:
   one path each, viewBox 0 -960 960 960, colour from currentColor.
   "lp" has no Material Symbol match, and "swap" is kept in-house (its own two arrows look better), so
   both stay on the 24 px grid (stroke 2, round ends).
   Use: tzIcon("back", 22) returns an inline SVG string. */
"use strict";
var TZ_ICONS=(function(){
  var P={
    back:'<path d="m313-440 224 224-57 56-320-320 320-320 57 56-224 224h487v80H313Z"/>',   /* Material Symbols: arrow_back */
    close:'<path d="m256-200-56-56 224-224-224-224 56-56 224 224 224-224 56 56-224 224 224 224-56 56-224-224-224 224Z"/>',   /* Material Symbols: close */
    search:'<path d="M784-120 532-372q-30 24-69 38t-83 14q-109 0-184.5-75.5T120-580q0-109 75.5-184.5T380-840q109 0 184.5 75.5T640-580q0 44-14 83t-38 69l252 252-56 56ZM380-400q75 0 127.5-52.5T560-580q0-75-52.5-127.5T380-760q-75 0-127.5 52.5T200-580q0 75 52.5 127.5T380-400Z"/>',   /* Material Symbols: search */
    swap:'<path d="M7 19V6M7 6L4 9M7 6l3 3"/><path d="M17 5v13M17 18l-3-3M17 18l3-3"/>',   /* in-house: the two arrows stay apart */
    chevron:'<path d="M480-345 240-585l56-56 184 184 184-184 56 56-240 240Z"/>',   /* Material Symbols: expand_more */
    info:'<path d="M440-280h80v-240h-80v240Zm40-320q17 0 28.5-11.5T520-640q0-17-11.5-28.5T480-680q-17 0-28.5 11.5T440-640q0 17 11.5 28.5T480-600Zm0 520q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm0-80q134 0 227-93t93-227q0-134-93-227t-227-93q-134 0-227 93t-93 227q0 134 93 227t227 93Zm0-320Z"/>',   /* Material Symbols: info */
    check:'<path d="M382-240 154-468l57-57 171 171 367-367 57 57-424 424Z"/>',   /* Material Symbols: check */
    alert:'<path d="m40-120 440-760 440 760H40Zm138-80h604L480-720 178-200Zm302-40q17 0 28.5-11.5T520-280q0-17-11.5-28.5T480-320q-17 0-28.5 11.5T440-280q0 17 11.5 28.5T480-240Zm-40-120h80v-200h-80v200Zm40-100Z"/>',   /* Material Symbols: warning */
    farm:'<path d="M160-600q-17 0-28.5-11.5T120-640q0-17 11.5-28.5T160-680h120q33 0 56.5 23.5T360-600H160Zm80 360q50 0 85-35t35-85q0-50-35-85t-85-35q-50 0-85 35t-35 85q0 50 35 85t85 35Zm540 0q25 0 42.5-17.5T840-300q0-25-17.5-42.5T780-360q-25 0-42.5 17.5T720-300q0 25 17.5 42.5T780-240Zm-540-60q-25 0-42.5-17.5T180-360q0-25 17.5-42.5T240-420q25 0 42.5 17.5T300-360q0 25-17.5 42.5T240-300Zm560-139q26 5 43 13.5t37 27.5v-242q0-33-23.5-56.5T800-720H548l-42-44 56-56-28-28-142 142 30 28 56-56 42 42v92q0 33-23.5 56.5T440-520h-81q23 17 37 35t28 45h16q66 0 113-47t47-113v-40h200v201ZM641-320q6-27 14.5-43.5T682-400H436q4 23 4 40t-4 40h205Zm139 160q-58 0-99-41t-41-99q0-58 41-99t99-41q58 0 99 41t41 99q0 58-41 99t-99 41Zm-540 0q-83 0-141.5-58.5T40-360q0-83 58.5-141.5T240-560q83 0 141.5 58.5T440-360q0 83-58.5 141.5T240-160Zm393-360Z"/>',   /* Material Symbols: agriculture */
    stake:'<path d="M480-118 120-398l66-50 294 228 294-228 66 50-360 280Zm0-202L120-600l360-280 360 280-360 280Zm0-280Zm0 178 230-178-230-178-230 178 230 178Z"/>',   /* Material Symbols: layers */
    settings:'<path d="m370-80-16-128q-13-5-24.5-12T307-235l-119 50L78-375l103-78q-1-7-1-13.5v-27q0-6.5 1-13.5L78-585l110-190 119 50q11-8 23-15t24-12l16-128h220l16 128q13 5 24.5 12t22.5 15l119-50 110 190-103 78q1 7 1 13.5v27q0 6.5-2 13.5l103 78-110 190-118-50q-11 8-23 15t-24 12L590-80H370Zm70-80h79l14-106q31-8 57.5-23.5T639-327l99 41 39-68-86-65q5-14 7-29.5t2-31.5q0-16-2-31.5t-7-29.5l86-65-39-68-99 42q-22-23-48.5-38.5T533-694l-13-106h-79l-14 106q-31 8-57.5 23.5T321-633l-99-41-39 68 86 64q-5 15-7 30t-2 32q0 16 2 31t7 30l-86 65 39 68 99-42q22 23 48.5 38.5T427-266l13 106Zm42-180q58 0 99-41t41-99q0-58-41-99t-99-41q-59 0-99.5 41T342-480q0 58 40.5 99t99.5 41Zm-2-140Z"/>',   /* Material Symbols: settings */
    history:'<path d="M480-120q-138 0-240.5-91.5T122-440h82q14 104 92.5 172T480-200q117 0 198.5-81.5T760-480q0-117-81.5-198.5T480-760q-69 0-129 32t-101 88h110v80H120v-240h80v94q51-64 124.5-99T480-840q75 0 140.5 28.5t114 77q48.5 48.5 77 114T840-480q0 75-28.5 140.5t-77 114q-48.5 48.5-114 77T480-120Zm112-192L440-464v-216h80v184l128 128-56 56Z"/>',   /* Material Symbols: history */
    wallet:'<path d="M200-200v-560 560Zm0 80q-33 0-56.5-23.5T120-200v-560q0-33 23.5-56.5T200-840h560q33 0 56.5 23.5T840-760v100h-80v-100H200v560h560v-100h80v100q0 33-23.5 56.5T760-120H200Zm320-160q-33 0-56.5-23.5T440-360v-240q0-33 23.5-56.5T520-680h280q33 0 56.5 23.5T880-600v240q0 33-23.5 56.5T800-280H520Zm280-80v-240H520v240h280Zm-160-60q25 0 42.5-17.5T700-480q0-25-17.5-42.5T640-540q-25 0-42.5 17.5T580-480q0 25 17.5 42.5T640-420Z"/>',   /* Material Symbols: account_balance_wallet */
    plus:'<path d="M440-440H200v-80h240v-240h80v240h240v80H520v240h-80v-240Z"/>',   /* Material Symbols: add */
    tune:'<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2"/><circle cx="9" cy="17" r="2"/>',   /* in-house: sliders for slippage and deadline */
    lp:'<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>'
  };
  return P;
})();
/* names drawn by Google Material Symbols (filled paths on the 960 grid) */
var TZ_ICONS_FILL={back:1,close:1,search:1,chevron:1,info:1,check:1,alert:1,farm:1,stake:1,settings:1,history:1,wallet:1,plus:1};
function tzIcon(name,size){
  var body=TZ_ICONS[name];
  if(!body)return "";
  var s=size||22,ns='xmlns="http://www.w3.org/2000/svg"',a=' width="'+s+'" height="'+s+'" aria-hidden="true" focusable="false"';
  if(TZ_ICONS_FILL[name])return '<svg '+ns+a+' viewBox="0 -960 960 960" fill="currentColor">'+body+'</svg>';
  return '<svg '+ns+a+' viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+body+'</svg>';
}
