/* Tazvera wallet · app/tron/tron-wallet.js · MIT License
   The Tron network: the receive address and the TRX balance. Nothing is signed or sent here.
   The address is made in the browser from the unlocked seed (tazvera-tron.js, loaded only when Tron is chosen).
   The balance comes from /api/tron, a read-only proxy. Sending is handled by tron-send.js. */
var TRON_STATE={addr:"",sun:null};
var tronLibP=null;
/* loads the address bundle once, only when it is needed */
function tronLib(){
  if(window.TAZVERA_TRON)return Promise.resolve(window.TAZVERA_TRON);
  if(!tronLibP)tronLibP=new Promise(function(res,rej){
    var s=document.createElement("script");s.src="app/tron/tazvera-tron.js";
    s.onload=function(){window.TAZVERA_TRON?res(window.TAZVERA_TRON):rej(new Error("tron lib"))};
    s.onerror=function(){tronLibP=null;rej(new Error("tron lib"))};
    document.head.appendChild(s);
  });
  return tronLibP;
}
/* the receive address from the unlocked seed; "" when the wallet is locked */
function tronAddrNow(){
  return tronLib().then(function(){return (typeof CPW!=="undefined"&&CPW.tronAddress)?CPW.tronAddress():""});
}
/* the balances: TRX (one call), then each added token (one call each). A failure shows a dash for that row only. */
function tronHomeLoad(){
  /* the prices are not loaded by the EVM path for this network: ask for them here */
  if(typeof loadMk==="function")loadMk().catch(function(){});
  tronCheckRows();
  return tronAddrNow().then(function(a){
    TRON_STATE.addr=a;
    if(!a){TRON_STATE.sun=null;TRON_STATE.tok={};return}
    var nat=fetch("/api/tron",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"balance",address:a}),signal:AbortSignal.timeout(15000)})
      .then(function(r){if(!r.ok)throw new Error("http "+r.status);return r.json()})
      .then(function(j){TRON_STATE.sun=Number(j.sun);S.balErr=false});
    var toks={};
    var each=tronCustoms().map(function(c){return fetch("/api/tron",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"tokenbalance",address:a,contract:c.addr}),signal:AbortSignal.timeout(15000)})
      .then(function(r){return r.ok?r.json():null}).then(function(j){if(j&&j.raw!=null)toks[c.addr.toLowerCase()]={raw:String(j.raw)}}).catch(function(){})});
    return Promise.all([nat].concat(each)).then(function(){TRON_STATE.tok=toks});
  }).catch(function(){TRON_STATE.sun=null;S.balErr=true}).then(function(){S.balDone=true;if(N().kind==="tron"&&safeRerender())render()});
}
/* the home rows: TRX, then the added TRC-20 tokens of this network */
function tronTokens(){
  var rows=[{id:"native",sym:"TRX",name:"Tron",bal:TRON_STATE.sun==null?null:TRON_STATE.sun/1e6,raw:null,img:netLogo("tron"),dec:6,trx:true,listed:true}];
  var shownB=tronShownAddrs();
  tronCustoms().forEach(function(c){var k=c.addr.toLowerCase(),r=(TRON_STATE.tok||{})[k];var raw=r&&r.raw!=null?r.raw:null;
    if(c.builtin&&shownB.indexOf(k)<0)return;
    rows.push({id:"c:"+k,sym:String(c.symbol||"TOKEN"),name:String(c.name||c.symbol||"Token"),bal:raw==null?null:Number(raw)/Math.pow(10,Number(c.decimals)||0),raw:raw,img:c.builtin&&c.cmcId?tronLogoUrl(c.cmcId):"",addr:c.addr,dec:Number(c.decimals)||0,custom:true,listed:false,noLetter:!c.builtin})});
  return rows;
}
/* the home total for Tron: the balance times the TRX price; 0 when the balance is 0; a dash while unknown */
function tronTotal(){var r=tronTokens()[0];if(!r||r.bal==null)return null;if(r.bal===0)return 0;var p=rowPx(r);return p>0?r.bal*p:null}
/* Receive: the logo, the name, the QR, the address and a copy button. Nothing else. */
function tronRecvSheet(){
  sheet('<div class="grab"></div><div class="tdh"><span class="ci big"><img src="'+netLogo("tron")+'" alt=""></span><div><div class="nm"><b>Tron</b></div><small>TRX · Tron</small></div></div><div id="tronBody" style="margin-top:14px"><small class="soln">'+esc(t("tronLoading"))+'</small></div>');
  tronAddrNow().then(function(a){
    var b=document.getElementById("tronBody");if(!b)return;
    if(!a){b.innerHTML='<small class="soln">'+esc(t("tronNoAddr"))+'</small>';return}
    b.innerHTML='<div class="sol"><div class="qr"><div id="tronqr"></div><img class="l" src="'+LOGO+'" alt=""></div><div class="sol btca" style="word-break:break-all;text-align:center">'+esc(a)+'</div><small class="soln">'+esc(t("tronNote"))+'</small><button class="b2 g" data-tron-copy="'+esc(a)+'">'+ic("copy",19)+esc(t("tronCopy"))+'</button></div>';
    if(window.QRCode){try{new QRCode(document.getElementById("tronqr"),{text:a,width:212,height:212,colorDark:"#000000",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.H})}catch(e){}}
  }).catch(function(){var b=document.getElementById("tronBody");if(b)b.innerHTML='<small class="soln">'+esc(t("tronNoAddr"))+'</small>'});
}
document.addEventListener("click",function(e){
  var b=e.target&&e.target.closest?e.target.closest("[data-tron-copy]"):null;if(!b)return;
  try{navigator.clipboard.writeText(b.getAttribute("data-tron-copy"));toast(t("tronCopied"))}catch(err){}
});
if(typeof L!=="undefined"){
  Object.assign(L.en,{tronNoTokens:"Tron has no tokens yet. Only TRX.",tronLoading:"Loading the address…",tronNoAddr:"Unlock the wallet to see the Tron address.",tronNote:"Send only TRX or Tron tokens to this address. Tron network only.",tronCopy:"Copy",tronCopied:"Copied"});
  Object.assign(L.hi,{tronNoTokens:"Tron में अभी कोई टोकन नहीं है। सिर्फ TRX।",tronLoading:"एड्रेस लोड हो रहा है…",tronNoAddr:"Tron एड्रेस देखने के लिए वॉलेट अनलॉक करें।",tronNote:"इस एड्रेस पर सिर्फ TRX या Tron टोकन भेजें। सिर्फ Tron नेटवर्क।",tronCopy:"कॉपी करें",tronCopied:"कॉपी हो गया"});
}
/* an amount in its smallest unit, as exact text: 1500000 with 6 decimals is "1.5" */
function tronFmtUnits(raw,dec){
  var d=Number(dec)||0,n=BigInt(String(raw||"0")),u=BigInt(10)**BigInt(d);
  var w2=n/u,f=n%u;
  if(f===0n)return String(w2);
  return String(w2)+"."+String(f).padStart(d,"0").replace(/0+$/,"");
}
/* the activity rows from /api/tron "history": the same shape as a saved send */
function tronTxRows(list){
  var out=[];
  (list||[]).forEach(function(x){
    if(!x||!x.txid)return;
    out.push({hash:x.txid,type:x.direction==="in"?"in":"out",amt:tronFmtUnits(x.amount,x.decimals),symbol:x.symbol||"TRX",time:Number(x.time)||Date.now(),net:"tron",st:"ok"});
  });
  return out;
}
/* the wallet's Tron activity, kept in REMOTE like the other networks; a locked wallet or a failure leaves it empty */
function tronLoadHistory(){
  return tronAddrNow().then(function(a){
    if(!a)return;
    return fetch("/api/tron",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify({action:"history",address:a}),signal:AbortSignal.timeout(15000)})
      .then(function(r){if(!r.ok)throw new Error("http "+r.status);return r.json()})
      .then(function(j){REMOTE.tron=tronTxRows(j.txs);if(S.net==="tron"&&(S.tab==="home"||S.tab==="act"))render()});
  }).catch(function(){});
}
