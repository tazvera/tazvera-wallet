/* Tazvera wallet · app/js/features/nav-tick.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* A very soft tick when the main page changes (Home, dApps, Explore, Learn and the others), so the change is
   noticed even without looking. It follows the sound switch in Settings. It does not play on the first screen,
   and not when the same page is drawn again. */
function tzTick(){
  if(typeof sndOn!=="function"||!sndOn())return;
  var ac=typeof tzAC==="function"?tzAC():null;
  if(!ac)return;
  try{
    var t0=ac.currentTime+.01,o=ac.createOscillator(),g=ac.createGain();
    o.type="sine";o.frequency.value=1318.5;
    g.gain.setValueAtTime(.0001,t0);g.gain.exponentialRampToValueAtTime(.05,t0+.008);g.gain.exponentialRampToValueAtTime(.0001,t0+.09);
    o.connect(g);g.connect(ac.destination);o.start(t0);o.stop(t0+.1);
  }catch(e){}
}
(function(){
  var last=null;
  var r=window.render;
  if(typeof r!=="function")return;
  window.render=function(){
    var x=r.apply(this,arguments);
    try{
      var tab=S.tab;
      if(last!==null&&tab!==last&&S.addr)tzTick();
      last=tab;
    }catch(e){}
    return x;
  };
})();
