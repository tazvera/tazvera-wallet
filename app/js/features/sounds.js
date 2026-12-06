/* Tazvera wallet · app/js/features/sounds.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* One soft sound for unlock, payment confirmed, money received and page changes. / आवाज़ें। */
/* ----- Version 9.4: gentle sounds (made by code, no files, works offline) -----
   Unlock: two soft notes. Payment confirmed: a bright "ting". Money received while the app is open: a warm chime.
   Browsers allow sound only after you touch the screen, so the first touch quietly prepares the sound. Settings → Sounds turns them off. */
Object.assign(L.en,{sndT:"Sounds"});Object.assign(L.hi,{sndT:"आवाज़ें"});
function sndOn(){return raw("tz_sound","1")!=="0"}
var TZA=null;
function tzAC(){try{if(!TZA){var C=window.AudioContext||window.webkitAudioContext;if(!C)return null;TZA=new C()}if(TZA.state==="suspended")TZA.resume();return TZA}catch(e){return null}}
document.addEventListener("pointerdown",function(){if(sndOn())tzAC()},{capture:true,passive:true});
/* One soft tone for every sound point (unlock, payment confirmed, money received, page change). The same tone everywhere.
   The kind argument is kept so the callers do not change; it no longer picks a different sound. */
function tzSound(){if(!sndOn())return;var ac=tzAC();if(!ac)return;
 try{var t0=ac.currentTime+.01,o=ac.createOscillator(),g=ac.createGain();
  o.type="sine";o.frequency.value=1318.5;
  g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.05,t0+.008);g.gain.exponentialRampToValueAtTime(.0001,t0+.09);
  o.connect(g);g.connect(ac.destination);o.start(t0);o.stop(t0+.1)}catch(e){}}
document.addEventListener("click",function(e){if(!e.target.closest("[data-sndsw]"))return;rawSet("tz_sound",sndOn()?"0":null);render();if(sndOn())tzSound()});
