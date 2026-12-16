/* Tazvera wallet · app/tokens/token-trust.js · MIT License · https://github.com/tazvera/tazvera-wallet
   Where a token comes from (verified list, unverified list, or added by the user), and the lookalike check:
   a symbol that belongs to a verified token but sits at another address. Tokens are matched by address, never by symbol. */
"use strict";
var TokenTrust=(function(){
  function low(a){return String(a||"").toLowerCase()}
  function verifiedOf(chainId){
    var v=(typeof TOKEN_LIST!=="undefined"&&TOKEN_LIST[chainId])||[];
    var e=(typeof EXTRA_TOKEN_LIST!=="undefined"&&EXTRA_TOKEN_LIST[chainId])||[];
    return v.concat(e);
  }
  function unverifiedOf(chainId){
    return (typeof EXTRA_UNVERIFIED_LIST!=="undefined"&&EXTRA_UNVERIFIED_LIST[chainId])||[];
  }
  return {
    source:function(addr,chainId){
      var a=low(addr);
      if(verifiedOf(chainId).some(function(x){return low(x.address)===a}))return "verified";
      if(unverifiedOf(chainId).some(function(x){return low(x.address)===a}))return "unverified";
      return "user";
    },
    /* the verified token with this symbol at a different address, or null */
    lookalike:function(sym,addr,chainId){
      var s=String(sym||"").toUpperCase(),a=low(addr);
      var hit=verifiedOf(chainId).filter(function(x){return String(x.symbol).toUpperCase()===s&&low(x.address)!==a});
      return hit[0]||null;
    }
  };
})();

/* Asks the server for the green tick verdict (api/tokenverify.js). Resolves true / false, or null when the server cannot be reached (then the caller asks again later). */
var TokenVerdict=(function(){
  function ask(chain,addr){
    return fetch("/api/tokenverify?chain="+encodeURIComponent(chain)+"&address="+encodeURIComponent(addr),{cache:"no-store"})
      .then(function(r){return r.ok?r.json():null}).then(function(j){
        if(!j)return null;
        var cap=j.marketCap>0?j.marketCap:null;
        /* listed = a coin on an exchange (no tick, no warning). not listed = the only case that gets the warning. A failed check is asked again. */
        if(j.verified||j.reason==="no_quote"||j.reason==="no_price"||j.reason==="no_volume")return {listed:true,cap:cap};
        if(j.reason==="address_not_listed")return {listed:false,cap:null};
        return null;
      }).catch(function(){return null});
  }
  return {ask:ask};
})();

/* Market caps for ordering. Network coins: from /api/marketcap, refreshed at most once an hour. Tokens: from the verdict (see 26-v8-trust.js). */
var NATCAP={};var NATCAP_T=0;
function loadNatCaps(){
  if(Date.now()-NATCAP_T<3600000)return;NATCAP_T=Date.now();
  var syms=[];Object.keys(NETS).forEach(function(k){var n=NETS[k];if(n.test||n.beta||!n.sym)return;if(syms.indexOf(n.sym)<0)syms.push(n.sym)});
  if(!syms.length)return;
  fetch("/api/marketcap?symbols="+encodeURIComponent(syms.join(",")),{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){
    if(!j){NATCAP_T=0;return}Object.keys(j).forEach(function(s){NATCAP[s]=j[s]});if(typeof safeRerender==="function"&&safeRerender()&&typeof render==="function")render();
  }).catch(function(){NATCAP_T=0});
}
/* order by market cap, largest first; a token with no known cap goes last and keeps its own order */
function sortByCap(list,capOf){
  var idx=list.map(function(x,i){return {x:x,i:i,c:capOf(x)}});
  idx.sort(function(a,b){var ca=a.c==null?-1:a.c,cb=b.c==null?-1:b.c;if(cb!==ca)return cb-ca;return a.i-b.i});
  return idx.map(function(o){return o.x});
}
