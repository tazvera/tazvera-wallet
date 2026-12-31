/* Tazvera wallet · app/bitcoin/btc-send.js · MIT License
   Bitcoin send: the form, the review, the PIN, the signing (wallet.js btcSign) and the broadcast (api/bitcoin.js).
   Only confirmed coins of the receive address are used. Nothing is sent without the PIN.
   A signed payment is saved before it is sent, so a dropped connection cannot lose track of it: the next balance load sends it again if needed. */
var BTC_PENDING_KEY="tz_btc_pending";
var BTC_FEES=null,BTC_FEES_T=0;
/* "0.0001" -> 10000 sat; at most 8 decimals; null when not a valid amount */
function btcParseSats(s){var m=/^(\d{1,9})(?:\.(\d{1,8}))?$/.exec(String(s||"").trim());if(!m)return null;var f=((m[2]||"")+"00000000").slice(0,8);var v=Number(m[1])*1e8+Number(f);return v>0&&Number.isSafeInteger(v)?v:null}
/* sat -> "0.0001" (no float rounding, no toFixed) */
function btcFmtSats(n){var w=Math.floor(n/1e8),f=String(n%1e8).padStart(8,"0").replace(/0+$/,"");return String(w)+(f?"."+f:"")}
async function btcApi(body){var r=await fetch("/api/bitcoin",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});var j={};try{j=await r.json()}catch(e){}return{ok:r.ok,status:r.status,j:j}}
async function btcFees(){if(BTC_FEES&&Date.now()-BTC_FEES_T<60000)return BTC_FEES;var x=await btcApi({action:"fees"});if(!x.ok)throw new Error("fees");BTC_FEES=x.j;BTC_FEES_T=Date.now();return BTC_FEES}
/* confirmed coins of the receive address (index 0) only */
function btcValidateUtxos(list){
  var maxMoney=2100000000000000,seen=Object.create(null),total=0,out=[];
  if(!Array.isArray(list)||list.length>200)throw new Error("Invalid UTXO response");
  for(var i=0;i<list.length;i++){
    var u=list[i];
    if(!u||typeof u.txid!=="string"||!/^[0-9a-f]{64}$/.test(u.txid)||!Number.isSafeInteger(u.vout)||u.vout<0||u.vout>0xffffffff||!Number.isSafeInteger(u.value)||u.value<=0||u.value>maxMoney||typeof u.confirmed!=="boolean")throw new Error("Invalid UTXO");
    var key=u.txid+":"+u.vout;
    if(seen[key])throw new Error("Duplicate UTXO");
    seen[key]=true;
    if(u.confirmed){
      total+=u.value;
      if(!Number.isSafeInteger(total)||total>maxMoney)throw new Error("Invalid UTXO total");
      out.push({txid:u.txid,vout:u.vout,value:u.value,index:0});
    }
  }
  return out;
}
async function btcCoins(addr){var x=await btcApi({action:"utxo",address:addr});if(!x.ok)throw new Error("utxo");return btcValidateUtxos(x.j&&x.j.utxos)}
function btcPendingGet(){try{return JSON.parse(localStorage.getItem(BTC_PENDING_KEY)||"null")}catch(e){return null}}
function btcPendingSet(p){try{if(p)localStorage.setItem(BTC_PENDING_KEY,JSON.stringify(p));else localStorage.removeItem(BTC_PENDING_KEY)}catch(e){}}
/* one history row per txid */
function btcRecord(txid,sats,to){var list=txsAll();if(list.some(function(x){return x.hash===txid}))return;list.unshift({type:"out",amt:btcFmtSats(sats),symbol:"BTC",hash:txid,time:Date.now(),net:"bitcoin",st:"pending",to:to});lss("txs",list.slice(0,300))}
/* What a refusal means. Only "already" answers count as sent. Stale coins and a low fee mean nothing was sent: the coins or the fee must be chosen again. */
function btcIsAlreadySent(m){return /already[ -]known|already[ -]in[ -]mempool|already in block chain|txn-already-known|txn-already-in-mempool/i.test(String(m||""))}
function btcIsStale(m){return /missing inputs|missingorspent|bad-txns-inputs|spent|mempool-conflict|conflict/i.test(String(m||""))}
function btcIsFeeLow(m){return /min relay fee|fee not met|insufficient fee|mempool min fee/i.test(String(m||""))}
/* A saved payment whose answer was lost: send it again. Success (already sent) keeps the row; a refusal clears the saved payment. */
function btcResendPending(){var p=btcPendingGet();if(!p||!p.hex)return;btcApi({action:"broadcast",hex:p.hex}).then(function(x){
  if(x.ok&&x.j.txid){btcRecord(p.txid,p.sats,p.to);btcPendingSet(null);render();return}
  if(x.j&&x.j.error==="unknown"){toast(t("btcUnknown"));return}
  if(x.status===400&&x.j.error==="rejected"){var m=String(x.j.reason||"");btcPendingSet(null);
    if(btcIsAlreadySent(m)){btcRecord(p.txid,p.sats,p.to);render();return}
    /* stale coins or a low fee: a new signature is needed, which needs the PIN; so the send screen opens again with fresh coins and fees */
    if(btcIsStale(m)||btcIsFeeLow(m)){toast(t(btcIsStale(m)?"btcStale":"btcFeeLow"));btcSendSheet();return}
    toast(t("btcRejected"));return}
}).catch(function(){})}
/* the Bitcoin rows of the history: confirmed ones become "Success" */
function btcCheckRows(){var rows=txsAll().filter(function(x){return x.net==="bitcoin"&&x.st==="pending"&&x.hash});rows.forEach(function(x){btcApi({action:"status",txid:x.hash}).then(function(r){if(r.ok&&r.j.confirmed){setTxSt(x.hash,"ok");render()}}).catch(function(){})})}

function btcSendSheet(){
  if(!BTC_STATE.addr){btcAddrNow().then(function(a){BTC_STATE.addr=a;if(a)btcSendSheet();else toast(t("btcNoAddr"))});return}
  var bal=BTC_STATE.sats;
  var toField='<div class="tz-field"><div class="tz-field-top"><span>'+esc(t("btcTo"))+'</span></div><div class="tz-field-row"><input class="tz-field-amount tz-btc-addr" id="bsTo" type="text" autocapitalize="off" spellcheck="false" autocomplete="off" placeholder="bc1…" aria-label="'+esc(t("btcTo"))+'"></div></div><div class="err" id="bsE1"></div>';
  var amtField='<div class="tz-field"><div class="tz-field-top"><span>'+esc(t("btcAmt"))+'</span><span>'+esc(t("btcAvail"))+': '+esc(bal==null?"…":btcFmtSats(bal))+' BTC</span></div><div class="tz-field-row"><input class="tz-field-amount" id="bsAmt" type="text" inputmode="decimal" autocomplete="off" placeholder="0.0001" aria-label="'+esc(t("btcAmt"))+'"></div></div>';
  var feeBlock='<div class="tz-btc-feehead">'+esc(t("btcFee"))+'</div><div class="tz-btc-fee" id="bsFee" role="group" aria-label="'+esc(t("btcFee"))+'"><button type="button" class="tz-btc-opt" data-bf="slow" aria-pressed="false">…</button><button type="button" class="tz-btc-opt" data-bf="normal" aria-pressed="false">…</button><button type="button" class="tz-btc-opt" data-bf="fast" aria-pressed="false">…</button></div><div class="err" id="bsE2"></div>';
  sheet(tzSheetHTML({title:t("btcSendT"),body:[toField,amtField,feeBlock],actions:[tzButtonHTML(t("btcReview"),{variant:"primary",id:"bsGo"})]}));
  var sel="normal",rates=null;
  function paint(){[].forEach.call(document.querySelectorAll("#bsFee [data-bf]"),function(b){var k=b.getAttribute("data-bf"),on=k===sel;b.className=on?"tz-btc-opt is-on":"tz-btc-opt";b.setAttribute("aria-pressed",on?"true":"false");b.innerHTML="<span class=\"tz-btc-name\">"+esc(t("btcFee_"+k))+"</span>"+(rates?"<small>"+esc(String(rates[k]))+" sat/vB</small>":"")})}
  paint();
  btcFees().then(function(r){rates=r;paint()}).catch(function(){var e=document.getElementById("bsE2");if(e)e.textContent=t("btcNoFee")});
  [].forEach.call(document.querySelectorAll("#bsFee [data-bf]"),function(b){b.onclick=function(){sel=b.getAttribute("data-bf");paint()}});
  document.getElementById("bsGo").onclick=function(){
    var e1=document.getElementById("bsE1"),e2=document.getElementById("bsE2");e1.textContent="";e2.textContent="";
    var to=(document.getElementById("bsTo").value||"").trim();
    if(!window.TAZVERA_BTC||!TAZVERA_BTC.isValidBtcAddress(to)){e1.textContent=t("btcBadAddr");return}
    if(to===BTC_STATE.addr){e1.textContent=t("btcOwn");return}
    var sats=btcParseSats(document.getElementById("bsAmt").value);
    if(sats==null||sats<546){e2.textContent=t("btcBadAmt");return}
    if(!rates){e2.textContent=t("btcNoFee");return}
    e2.textContent=t("btcLoading");
    btcCoins(BTC_STATE.addr).then(function(coins){
      var plan=TAZVERA_BTC.planSend({utxos:coins,to:to,amount:sats,feeRate:rates[sel]});
      btcReviewSheet({to:to,amount:sats,feeRate:rates[sel],utxos:coins,fee:plan.fee,change:plan.change});
    }).catch(function(err){e2.textContent=/Not enough/.test(String(err&&err.message))?t("btcNotEnough"):(/Invalid|amount|address/i.test(String(err&&err.message))?t("btcBadAmt"):t("btcNoCoins"))});
  };
}

function btcReviewSheet(d){
  var total=d.amount+d.fee;
  sheet('<div class="grab"></div><div class="sht">'+esc(t("btcConfirmT"))+'</div>'+
    '<div class="sol btca" style="word-break:break-all;margin-top:10px;font-size:13px">'+esc(d.to)+'</div>'+
    '<div class="rowk" style="display:flex;justify-content:space-between;margin-top:14px"><small>'+esc(t("btcAmt"))+'</small><b>'+esc(btcFmtSats(d.amount))+' BTC</b></div>'+
    '<div class="rowk" style="display:flex;justify-content:space-between;margin-top:8px"><small>'+esc(t("btcFee"))+'</small><b>'+esc(btcFmtSats(d.fee))+' BTC</b></div>'+
    (d.change>0?'<div class="rowk" style="display:flex;justify-content:space-between;margin-top:8px"><small>'+esc(t("btcChange"))+'</small><b>'+esc(btcFmtSats(d.change))+' BTC</b></div>':'')+
    '<div class="rowk" style="display:flex;justify-content:space-between;margin-top:8px;border-top:1px solid var(--line,#ccc);padding-top:8px"><small>'+esc(t("btcTotal"))+'</small><b>'+esc(btcFmtSats(total))+' BTC</b></div>'+
    '<small class="soln" style="display:block;margin-top:12px">'+esc(t("btcWarn2"))+' '+esc(t("btcWarn"))+'</small>'+
    '<div class="err" id="bsE3" style="margin:8px 2px 0"></div>'+
    '<button class="btn" id="bsSend" style="margin-top:14px">'+esc(t("btcSend"))+'</button>');
  document.getElementById("bsSend").onclick=function(){btcPinStep(d)};
}

/* PIN, then approve (30 seconds, this send only), sign, save, broadcast */
function btcPinStep(d){
  askPin(t("btcPinT"),"",function(pin,fail){
    var stage="pin",signed=null;
    CPW.verifyPin(pin).then(function(){stage="sign";CPW.btcApprove({to:d.to,amount:String(d.amount),feeRate:String(d.feeRate),utxos:d.utxos});return CPW.btcSign({to:d.to,amount:String(d.amount),feeRate:String(d.feeRate),utxos:d.utxos})})
    .then(function(r){signed=r;stage="send";btcPendingSet({hex:r.hex,txid:r.txid,to:d.to,sats:d.amount,time:Date.now()});return btcApi({action:"broadcast",hex:r.hex})})
    .then(function(x){
      if(x.ok&&x.j.txid){btcPendingSet(null);btcRecord(signed.txid,d.amount,d.to);closeSheet();toast(t("btcSent"));render();return}
      if(x.j&&x.j.error==="unknown"){closeSheet();toast(t("btcUnknown"));render();return}
      if(x.status===400&&x.j.error==="rejected"){var m=String(x.j.reason||"");btcPendingSet(null);
        if(btcIsAlreadySent(m)){btcRecord(signed.txid,d.amount,d.to);closeSheet();toast(t("btcSent"));render();return}
        if(btcIsStale(m)){closeSheet();toast(t("btcStale"));btcSendSheet();return}
        if(btcIsFeeLow(m)){closeSheet();toast(t("btcFeeLow"));btcSendSheet();return}
        fail(t("btcRejected"));return}
      fail(t("btcNetFail"));
    }).catch(function(err){
      if(stage==="pin"){fail(t("btcPinWrong"));return}
      if(stage==="sign"){fail(t("btcNoSign"));return}
      fail(t("btcNetFail"));
    });
  });
}

if(typeof L!=="undefined"){
  Object.assign(L.en,{btcSendT:"Send Bitcoin",btcTo:"To (Bitcoin address)",btcAmt:"Amount (BTC)",btcAvail:"Available",btcFee:"Network fee",btcFee_slow:"Slow",btcFee_normal:"Normal",btcFee_fast:"Fast",btcReview:"Review",btcBadAddr:"This is not a Bitcoin address.",btcOwn:"This is your own address.",btcBadAmt:"Enter an amount in BTC (at least 0.00000546).",btcNoCoins:"Could not load your coins. Try again.",btcNoFee:"Could not load fee rates. Try again.",btcNotEnough:"Not enough balance. Keep a little for the fee.",btcLoading:"Checking…",btcWarn:"Check the address before you send. A sent payment cannot be undone.",btcWarn2:"Send only Bitcoin to this address.",btcConfirmT:"Confirm sending",btcChange:"Back to your wallet (change)",btcTotal:"Total",btcSend:"Send",btcPinT:"Enter your PIN",btcSent:"Sent. It shows as pending until the network confirms it.",btcRejected:"The network did not accept it. Nothing was sent.",btcNetFail:"Could not reach the network. The payment is saved and will be sent again only if needed. Do not send it a second time.",btcPinWrong:"Wrong PIN. Try again.",btcNoSign:"Could not sign. Nothing was sent.",btcStale:"Your coins changed (already spent). Nothing was sent. Choose the amount again.",btcFeeLow:"The network needs a higher fee. Nothing was sent. Choose the fee again."});
  Object.assign(L.hi,{btcSendT:"बिटकॉइन भेजें",btcTo:"किसे (Bitcoin पता)",btcAmt:"रकम (BTC)",btcAvail:"उपलब्ध",btcFee:"नेटवर्क फीस",btcFee_slow:"धीमी",btcFee_normal:"सामान्य",btcFee_fast:"तेज़",btcReview:"जाँचें",btcBadAddr:"यह Bitcoin का पता नहीं है।",btcOwn:"यह आपका ही पता है।",btcBadAmt:"BTC में रकम लिखें (कम से कम 0.00000546)।",btcNoCoins:"आपके सिक्के नहीं आ सके। फिर कोशिश करें।",btcNoFee:"फीस की दरें नहीं आ सकीं। फिर कोशिश करें।",btcNotEnough:"बैलेंस काफ़ी नहीं है। फीस के लिए थोड़ा बचाकर रखें।",btcLoading:"जाँच हो रही है…",btcWarn:"भेजने से पहले पता जाँच लें। भेजा हुआ पैसा वापस नहीं आता।",btcWarn2:"इस पते पर सिर्फ़ Bitcoin भेजें।",btcConfirmT:"भेजना पक्का करें",btcChange:"वापस आपके वॉलेट में (बचा हुआ)",btcTotal:"कुल",btcSend:"भेजें",btcPinT:"PIN डालें",btcSent:"भेज दिया। नेटवर्क पक्का करने तक पुष्टि का इंतज़ार दिखेगा।",btcRejected:"नेटवर्क ने नहीं लिया। कुछ भी नहीं गया।",btcNetFail:"नेटवर्क तक नहीं पहुँचे। भुगतान सेव है और ज़रूरत पड़ने पर ही फिर भेजा जाएगा। दोबारा न भेजें।",btcPinWrong:"PIN ग़लत है। फिर डालें।",btcNoSign:"साइन नहीं हो सका। कुछ भी नहीं गया।",btcStale:"आपके सिक्के बदल गए (पहले ही खर्च हो चुके)। कुछ भी नहीं गया। रकम फिर से चुनें।",btcFeeLow:"नेटवर्क को ज़्यादा फीस चाहिए। कुछ भी नहीं गया। फीस फिर से चुनें।"});
}
Object.assign(L.en,{btcUnknown:"Could not confirm. It may or may not have gone through. Check the explorer before you try again."});
Object.assign(L.hi,{btcUnknown:"पक्का नहीं हो सका। शायद भेज दिया गया हो। दोबारा कोशिश करने से पहले एक्सप्लोरर में देखें।"});
