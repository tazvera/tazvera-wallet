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
if(typeof L!=="undefined"){
  L.en.tokLook="This symbol belongs to a verified token (%s), and this address is not that token. Not added.";
  L.hi.tokLook="यह symbol एक सत्यापित टोकन (%s) का है, और यह पता वह टोकन नहीं है। जोड़ा नहीं गया।";
}
