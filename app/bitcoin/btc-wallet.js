/* Tazvera wallet · app/bitcoin/btc-wallet.js · MIT License
   The Bitcoin network: the receive address and the balance. Nothing is signed or sent here.
   The address is made in the browser from the unlocked seed (tazvera-btc.js, loaded only when Bitcoin is chosen).
   The balance comes from /api/bitcoin, a read-only proxy. */
var BTC_STATE={addr:"",sats:null};
var btcLibP=null;
/* loads the address bundle once, only when it is needed */
function btcLib(){
  if(window.TAZVERA_BTC)return Promise.resolve(window.TAZVERA_BTC);
  if(!btcLibP)btcLibP=new Promise(function(res,rej){
    var s=document.createElement("script");s.src="app/bitcoin/tazvera-btc.js";
    s.onload=function(){window.TAZVERA_BTC?res(window.TAZVERA_BTC):rej(new Error("btc lib"))};
    s.onerror=function(){btcLibP=null;rej(new Error("btc lib"))};
    document.head.appendChild(s);
  });
  return btcLibP;
}
/* the receive address (index 0) from the unlocked seed; "" when the wallet is locked */
function btcAddrNow(){
  return btcLib().then(function(){return (typeof CPW!=="undefined"&&CPW.btcAddress)?CPW.btcAddress():""});
}
/* one balance call; a locked wallet or a failure shows a dash */
var BTC_BALANCE_LOAD=0;
function btcHomeLoad(){
  var loadId=++BTC_BALANCE_LOAD;
  if(typeof loadMk==="function")loadMk().catch(function(){});
  if(typeof btcResendPending==="function")btcResendPending();if(typeof btcCheckRows==="function")btcCheckRows();
  return btcAddrNow().then(function(a){
    if(loadId!==BTC_BALANCE_LOAD)return;
    BTC_STATE.addr=a;
    if(!a){BTC_STATE.sats=null;return}
    return fetch("/api/bitcoin",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({address:a}),signal:AbortSignal.timeout(15000)})
      .then(function(r){if(!r.ok)throw new Error("http "+r.status);return r.json()})
      .then(function(j){if(loadId!==BTC_BALANCE_LOAD||BTC_STATE.addr!==a)return;BTC_STATE.sats=Number(j.sats);S.balErr=false});
  }).catch(function(){if(loadId===BTC_BALANCE_LOAD){BTC_STATE.sats=null;S.balErr=true}}).then(function(){if(loadId!==BTC_BALANCE_LOAD)return;S.balDone=true;if(N().kind==="bitcoin"&&safeRerender())render()});
}
/* the one home row: BTC, its balance in whole bitcoin */
function btcTokens(){
  return [{id:"native",sym:"BTC",name:"Bitcoin",bal:BTC_STATE.sats==null?null:BTC_STATE.sats/1e8,raw:null,img:netLogo("bitcoin"),dec:8,btc:true,listed:true}];
}
/* the home total for Bitcoin: the balance times the BTC price; 0 when the balance is 0; a dash while unknown */
function btcTotal(){var r=btcTokens()[0];if(!r||r.bal==null)return null;if(r.bal===0)return 0;var p=rowPx(r);return p>0?r.bal*p:null}
/* Receive: the logo, the name, the QR, the address and a copy button. Nothing else. */
function btcRecvSheet(){
  sheet('<div class="grab"></div><div class="tdh"><span class="ci big"><img src="'+netLogo("bitcoin")+'" alt=""></span><div><div class="nm"><b>Bitcoin</b></div><small>BTC · Bitcoin</small></div></div><div id="btcBody" style="margin-top:14px"><small class="soln">'+esc(t("btcLoading"))+'</small></div>');
  btcAddrNow().then(function(a){
    var b=document.getElementById("btcBody");if(!b)return;
    if(!a){b.innerHTML='<small class="soln">'+esc(t("btcNoAddr"))+'</small>';return}
    b.innerHTML='<div class="sol"><div class="qr"><div id="btcqr"></div><img class="l" src="'+LOGO+'" alt=""></div><div class="sol btca" style="word-break:break-all;text-align:center">'+esc(a)+'</div><small class="soln">'+esc(t("btcNote"))+'</small><button class="b2 g" data-btccopy="'+esc(a)+'">'+ic("copy",19)+esc(t("btcCopy"))+'</button></div>';
    if(window.QRCode){try{new QRCode(document.getElementById("btcqr"),{text:a,width:212,height:212,colorDark:"#000000",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.H})}catch(e){}}
  }).catch(function(){var b=document.getElementById("btcBody");if(b)b.innerHTML='<small class="soln">'+esc(t("btcNoAddr"))+'</small>'});
}
document.addEventListener("click",function(e){
  var b=e.target&&e.target.closest?e.target.closest("[data-btccopy]"):null;if(!b)return;
  try{navigator.clipboard.writeText(b.getAttribute("data-btccopy"));toast(t("btcCopied"))}catch(err){}
});
if(typeof L!=="undefined"){
  Object.assign(L.en,{btcNoTokens:"Bitcoin has no tokens. Only BTC.",btcLoading:"Loading the address…",btcNoAddr:"Unlock the wallet to see the Bitcoin address.",btcNote:"Send only Bitcoin to this address. Bitcoin network only.",btcCopy:"Copy",btcCopied:"Copied"});
  Object.assign(L.hi,{btcNoTokens:"बिटकॉइन में कोई टोकन नहीं है। सिर्फ BTC।",btcLoading:"एड्रेस लोड हो रहा है…",btcNoAddr:"बिटकॉइन एड्रेस देखने के लिए वॉलेट अनलॉक करें।",btcNote:"इस एड्रेस पर सिर्फ बिटकॉइन भेजें। सिर्फ Bitcoin नेटवर्क।",btcCopy:"कॉपी करें",btcCopied:"कॉपी हो गया"});
}
/* the activity rows from /api/bitcoin "history": the same shape as a saved send, so the list shows them like any other row */
function btcTxRows(list){
  var out=[];
  (list||[]).forEach(function(x){
    var net=Number(x.received)-Number(x.sent);
    if(!net)return;
    out.push({hash:x.txid,type:net>0?"in":"out",amt:btcFmtSats(Math.abs(net)),symbol:"BTC",time:x.confirmed?Number(x.time)*1000:Date.now(),net:"bitcoin",st:x.confirmed?"ok":"pending"});
  });
  return out;
}
/* the wallet's Bitcoin activity, kept in REMOTE like the other networks; a locked wallet or a failure leaves it empty */
var BTC_HISTORY_LOAD=0;
function btcLoadHistory(){
  var loadId=++BTC_HISTORY_LOAD;
  return btcAddrNow().then(function(a){
    if(loadId!==BTC_HISTORY_LOAD||!a)return;
    return fetch("/api/bitcoin",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"history",address:a}),signal:AbortSignal.timeout(15000)})
      .then(function(r){if(!r.ok)throw new Error("http "+r.status);return r.json()})
      .then(function(j){if(loadId!==BTC_HISTORY_LOAD)return;REMOTE.bitcoin=btcTxRows(j.txs);if(S.net==="bitcoin"&&(S.tab==="home"||S.tab==="act"))render()});
  }).catch(function(){});
}
