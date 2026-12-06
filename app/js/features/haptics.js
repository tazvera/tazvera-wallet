/* Tazvera wallet · app/js/features/haptics.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
Object.assign(L.en,{vibT:"Vibration"});Object.assign(L.hi,{vibT:"कंपन"});
/* Short vibration. In the APK it goes through the TazveraApp bridge, which obeys the phone's touch-vibration setting.
   In a browser it uses navigator.vibrate where that exists. Anywhere else it does nothing. Length: 10 to 60 ms. */
/* Button vibration can be turned off in Settings (tz_vib). The wrong-PIN warning is not affected by this switch. */
function vibOn(){return raw("tz_vib","1")!=="0"}
function tzBuzz(ms){
  if(!vibOn())return;
  var d=Math.max(10,Math.min(60,Number(ms)||12));
  /* In the APK the page asks Android for its own touch feedback first (same as other apps). */
  try{ if(window.TazveraApp&&typeof TazveraApp.tap==="function"){ TazveraApp.tap(); return } }catch(e){}
  try{ if(window.TazveraApp){ if(typeof TazveraApp.buzz==="function")TazveraApp.buzz(d); return } }catch(e){ return }
  try{ if(navigator.vibrate)navigator.vibrate(d) }catch(e){}
}
/* Warning buzz (wrong PIN). In the APK it uses TazveraApp.alert, which ignores the phone's touch-vibration setting. */
function tzAlert(ms){
  var d=Math.max(10,Math.min(60,Number(ms)||60));
  try{ if(window.TazveraApp&&typeof TazveraApp.alert==="function"){ TazveraApp.alert(d); return } }catch(e){}
  tzBuzz(d);
}
/* Wrong PIN: every PIN screen shows its error as an element with class "ps e". A new one means a wrong PIN: one longer buzz. */
(function(){
  function isErr(n){ return n.nodeType===1 && ((n.matches&&n.matches(".ps.e"))||(n.querySelector&&n.querySelector(".ps.e"))) }
  new MutationObserver(function(list){
    for(var i=0;i<list.length;i++){ var a=list[i].addedNodes; for(var j=0;j<a.length;j++){ if(isErr(a[j])){ tzAlert(60); return } } }
  }).observe(document.documentElement,{childList:true,subtree:true});
})();
/* Every button that does something gives a light buzz (12 ms). A button counts as doing something when it has a data-
   attribute, an id, or an onclick. A correct PIN gives no buzz; its success tone is separate. */
document.addEventListener("click",function(e){
  var b=e.target&&e.target.closest?e.target.closest("button,[role=button]"):null;
  if(!b||b.disabled)return;
  for(var i=0;i<b.attributes.length;i++){ var n=b.attributes[i].name; if(n.indexOf("data-")===0||n==="id"||n==="onclick"){ tzBuzz(12); return } }
},true);
/* Settings → Vibration: on or off. The switch follows the same pattern as the sound switch. */
document.addEventListener("click",function(e){if(!e.target.closest("[data-vibsw]"))return;rawSet("tz_vib",vibOn()?"0":null);render()});
