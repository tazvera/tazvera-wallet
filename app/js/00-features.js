/* Tazvera wallet · app/js/00-features.js · feature registry.
   Every planned feature is declared in TZ_FEATURE_FLAGS, OFF by default. Turning a feature on is a one-line change here.

   How a feature is added (later, one at a time):
     1. Write the feature in its own file and call tzRegister("name", startFn) when the file loads.
     2. Set TZ_FEATURE_FLAGS.name = true when it is ready to run.
   At boot, tzStartFeatures() calls startFn only for features that are on. A flag that is on but has no
   registered start shows "not built yet". A start that throws is logged and skipped. Neither stops the wallet.

   Rule: nothing in this file touches keys, the PIN or stored wallets. */
"use strict";
var TZ_FEATURE_FLAGS={
  tokenPrices:false,   /* price and 24 h change in the token list (needs a price endpoint) */
  homeStats:false,     /* 2 x 2 stat tiles on Home */
  sectionAccent:false, /* one accent-coloured word in section headings */
  swapLifiSend:false, /* swap on networks without a router through LI.FI. OFF until the owner's own small real-money test. */
  exploreCards:false,  /* illustrated dApp cards with a full-width action on Explore */
  poolCards:false      /* pair cards: overlapping logos, a value and a highlighted rate */
};
var TZ_FEATURE_REG={};
var TZ_FEATURE_RAN={};
function tzRegister(name,start){
  if(typeof name!=="string"||typeof start!=="function")return false;
  TZ_FEATURE_REG[name]=start;
  return true;
}
function tzFeatureOn(name){return TZ_FEATURE_FLAGS[name]===true}
/* Starts every feature that is on. Returns one status line per flagged feature, for the diagnostics screen. */
function tzStartFeatures(){
  var out=[];
  Object.keys(TZ_FEATURE_FLAGS).forEach(function(name){
    if(!tzFeatureOn(name))return;
    var start=TZ_FEATURE_REG[name];
    if(!start){out.push(name+": not built yet");return}
    try{start();TZ_FEATURE_RAN[name]=true;out.push(name+": started")}
    catch(e){out.push(name+": failed ("+(e&&e.message||e)+")")}
  });
  return out;
}
document.addEventListener("DOMContentLoaded",function(){
  try{tzStartFeatures()}catch(e){}
});
