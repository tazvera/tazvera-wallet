/* Tazvera wallet · app/js/features/nav-tick.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* A page change plays the same soft tone as every other sound point (tzSound in sounds.js). It follows the sound switch
   in Settings. It does not play on the first screen, and not when the same page is drawn again. */
(function(){
  var last=null;
  var r=window.render;
  if(typeof r!=="function")return;
  window.render=function(){
    var x=r.apply(this,arguments);
    try{
      var tab=S.tab;
      if(last!==null&&tab!==last&&S.addr)tzSound();
      last=tab;
    }catch(e){}
    return x;
  };
})();
