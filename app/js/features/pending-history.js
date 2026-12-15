/* Tazvera wallet · pending-history.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* A signed transaction that the wallet found or sent again after an interruption (wallet.js pendRecover) gets a row in
   the history, so the user sees it. Only native-coin sends are added here: a token transfer's decimals are not known in
   this file yet, so it is left out rather than shown with a wrong amount. A row already in the list (same hash) is not added twice. */
(function(){
  function addRecovered(d){try{
    if(!d||!d.hash)return;
    var n=N();if(!n)return;
    if(String(d.data||"0x")!=="0x"&&String(d.data||"")!=="")return;
    var list=txsAll();
    if(list.some(function(x){return String(x.hash||"").toLowerCase()===String(d.hash).toLowerCase()}))return;
    var amt=Number(BigInt(d.value||"0"))/1e18;
    list.unshift({type:"out",amt:String(amt),symbol:n.sym,hash:d.hash,time:d.time||Date.now(),net:S.net,st:"pending"});
    lss("txs",list.slice(0,300));
    if(S.tab==="home"||S.tab==="act")render();
  }catch(e){}}
  window.addEventListener("tz-pending-sent",function(e){addRecovered(e.detail)});
  window.addEventListener("tz-pending-found",function(e){addRecovered(e.detail)});
})();
