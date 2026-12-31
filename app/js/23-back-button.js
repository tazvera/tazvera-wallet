/* Tazvera wallet · 23-back-button.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* ---------- phone Back button ---------- */
var H={page:false,sheet:false,ign:0,pend:0,pop:false};var PARENT={chk:"set",helpc:"set"};
/* The Android shell keeps a copy of "is a sheet open" so that its Back button can decide at once (no wait for the page). Outside the shell this does nothing. */
function tzSheetFlag(open){try{if(window.TazveraApp&&TazveraApp.sheetState)TazveraApp.sheetState(!!open)}catch(e){}}
/* Android Back: closes the open sheet and returns true; returns false when no sheet is open. A signing sheet is refused through its Reject button, as the idle lock does. */
window.tzBack=function(){var m=document.getElementById("menuScr");if(m&&m.classList.contains("on")&&typeof TM==="object"){TM.close();return true}var el=document.getElementById("sheet");if(!el||!el.classList.contains("on")){return !!(window.solPgClose&&solPgClose(false))}try{var no=document.getElementById("sgNo");if(no)no.click();else closeSheet()}catch(e){closeSheet()}return true};
function hPush(){if(H.ign>0){H.pend++;return}try{history.pushState({tz:Date.now()},"")}catch(e){}}
function hBack(){if(H.pend>0){H.pend--;return}H.ign++;try{history.back()}catch(e){H.ign--}}
window.addEventListener("popstate",function(){if(H.ign>0){H.hd=1;H.ign--;if(H.ign===0){while(H.pend>0){H.pend--;try{history.pushState({tz:Date.now()},"")}catch(e){}}}return}
 if(H.sheet){H.hd=1;if(SLOCK){hPush();return}H.sheet=false;H.pop=true;closeSheet();H.pop=false;return}
 if(H.solpg){H.hd=1;solPgClose(true);return}
 if(H.page){H.hd=1;H.page=false;var p=PARENT[S.tab]||"home";H.pop=true;if(S.tab==="send")readSend();S.tab=p;if(p!=="home"){H.page=true;hPush()}render();window.scrollTo(0,0);H.pop=false}});
