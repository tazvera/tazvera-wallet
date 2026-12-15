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
        if(j.verified)return true;
        /* only a coin that no exchange lists gets the warning; a failed or unfinished check gets nothing */
        return j.reason==="address_not_listed"?false:null;
      }).catch(function(){return null});
  }
  return {ask:ask};
})();
