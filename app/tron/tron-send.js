/* Tazvera wallet · app/tron/tron-send.js · MIT License
   Tron TRC-20 send: the form, the review, the PIN, then the transfer is built on the server (api/tron.js tokenbuild),
   approved for 30 seconds, signed on this device (wallet.js tronSign) and broadcast (api/tron.js broadcast).
   Nothing is sent without the PIN. The transfer is saved before it is broadcast, so a lost answer is checked on the network later and never sent twice. */
var TRON_PENDING_KEY="tz_tron_pending";
var TRON_PENDING_MAX_MS=10*60*1000;
var TRON_NATIVE_RESERVE_SUN=1000000;

/* every transfer that was saved before its broadcast and not yet settled: a list, one entry per txid.
   An older single record (one object) is read as a list of one. A second send never overwrites the first. */
function tronPendingList(){try{var v=JSON.parse(localStorage.getItem(TRON_PENDING_KEY)||"null");if(Array.isArray(v))return v.filter(function(x){return x&&x.txid});return v&&v.txid?[v]:[]}catch(e){return []}}
function tronPendingSave(l){try{if(l.length)localStorage.setItem(TRON_PENDING_KEY,JSON.stringify(l));else localStorage.removeItem(TRON_PENDING_KEY)}catch(e){}}
function tronPendingAdd(p){tronPendingSave(tronPendingList().filter(function(x){return x.txid!==p.txid}).concat([p]))}
function tronPendingRemove(txid){tronPendingSave(tronPendingList().filter(function(x){return x.txid!==txid}))}

async function trSendApi(body){var r=await fetch("/api/tron",{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(20000)});var j={};try{j=await r.json()}catch(e){}return{ok:r.ok,status:r.status,j:j}}

/* "12.5" with 6 decimals -> "12500000" (raw units as a string). null when it is not a positive amount with at most that many decimals. */
function tronParseUnits(s,dec){
  var m=/^(\d{1,30})(?:\.(\d+))?$/.exec(String(s||"").trim());
  if(!m)return null;
  var frac=m[2]||"";
  if(frac.length>dec)return null;
  var raw=BigInt(m[1]+frac.padEnd(dec,"0"));
  return raw>BigInt(0)?raw.toString():null;
}
/* raw units -> "12.5" (no float rounding; trailing zeros removed) */
function tronFmtUnits(raw,dec){
  var s=String(raw).padStart(dec+1,"0");
  var w=s.slice(0,s.length-dec),f=s.slice(s.length-dec).replace(/0+$/,"");
  return w+(f?"."+f:"");
}

/* one history row per transaction id */
function tronRecord(txid,amt,sym,to){var list=txsAll();if(list.some(function(x){return x.hash===txid}))return;list.unshift({type:"out",amt:amt,symbol:sym,hash:txid,time:Date.now(),net:"tron",st:"pending",to:to});lss("txs",list.slice(0,300))}

/* Asks the network about every Tron row still pending, and about a transfer whose answer was lost.
   A transfer the network never saw, after the window has passed, is dropped: it expired, so nothing moved. */
function tronCheckRows(){
  txsAll().filter(function(x){return x.net==="tron"&&x.st==="pending"&&x.hash}).forEach(function(x){
    trSendApi({action:"txinfo",txid:x.hash}).then(function(r){
      if(r.ok&&r.j.confirmed){setTxSt(x.hash,r.j.failed?"fail":"ok");render()}
    }).catch(function(){})});
  tronPendingList().forEach(function(p){
    trSendApi({action:"txinfo",txid:p.txid}).then(function(r){
      if(!r.ok)return;
      if(r.j.known){tronRecord(p.txid,p.amt,p.sym,p.to);tronPendingRemove(p.txid);render();return}
      if(Date.now()-p.time>TRON_PENDING_MAX_MS)tronPendingRemove(p.txid);
    }).catch(function(){});
  });
}

/* the row for a send: "native" is TRX (its balance is TRON_STATE.sun), anything else is a token row from the home list ("c:...") */
function tronRowFor(id){
  if(id==="native")return{id:"native",sym:"TRX",dec:6,raw:TRON_STATE.sun==null?null:String(TRON_STATE.sun),addr:""};
  return tronTokens().filter(function(r){return r.id===id})[0];
}
/* the form for TRX (id "native") or one TRC-20 token */
function tronSendSheet(id){
  if(!TRON_STATE.addr){tronAddrNow().then(function(a){TRON_STATE.addr=a;if(a)tronSendSheet(id);else toast(t("tronNoAddr"))});return}
  var row=tronRowFor(id);
  if(!row){toast(t("tronNoTokens"));return}
  if(row.raw==null){toast(t("trNoBal"));return}
  var native=row.id==="native";
  sheet('<div class="grab"></div><div class="sht">'+esc(t("trSendT"))+' '+esc(row.sym)+'</div>'+
    '<div class="lbl2" style="margin-top:10px">'+esc(t("trTo"))+'</div><div class="box inp" style="margin:0"><input id="trTo" autocapitalize="off" spellcheck="false" autocomplete="off"></div><div class="err" id="trE1" style="margin:6px 2px 0"></div>'+
    '<div class="lbl2" style="margin-top:12px">'+esc(t("trAmt"))+'</div><div class="box inp" style="margin:0"><input id="trAmt" inputmode="decimal" placeholder="0" autocomplete="off"></div>'+
    '<small class="soln">'+esc(t("trAvail"))+': '+esc(tronFmtUnits(row.raw,row.dec))+' '+esc(row.sym)+'</small>'+
    '<small class="soln" style="display:block;margin-top:10px">'+esc(t(native?"trFeeNoteNative":"trFeeNote"))+'</small>'+
    '<div class="err" id="trE2" style="margin:8px 2px 0"></div>'+
    '<button class="btn" id="trGo" style="margin-top:14px">'+esc(t("trReview"))+'</button>');
  document.getElementById("trGo").onclick=function(){
    var e1=document.getElementById("trE1"),e2=document.getElementById("trE2");e1.textContent="";e2.textContent="";
    var to=(document.getElementById("trTo").value||"").trim();
    if(!window.TAZVERA_TRON||!TAZVERA_TRON.isValidTronAddress(to)){e1.textContent=t("trBadAddr");return}
    if(to===TRON_STATE.addr){e1.textContent=t("trOwn");return}
    var raw=tronParseUnits(document.getElementById("trAmt").value,row.dec);
    if(raw==null){e2.textContent=t("trBadAmt");return}
    if(native){if(BigInt(raw)>BigInt(row.raw)-BigInt(TRON_NATIVE_RESERVE_SUN)){e2.textContent=t("trNativeLow");return}}
    else{
      if(BigInt(raw)>BigInt(row.raw)){e2.textContent=t("trTooMuch");return}
      if(TRON_STATE.sun==null||TRON_STATE.sun<1000000){e2.textContent=t("trNoTrx");return}
    }
    tronSendReview({native:native,contract:native?"":row.addr,sym:row.sym,dec:row.dec,to:to,amount:raw,amountTxt:tronFmtUnits(raw,row.dec)});
  };
}

function tronSendReview(d){
  sheet('<div class="grab"></div><div class="sht">'+esc(t("trConfirmT"))+'</div>'+
    '<div class="sol btca" style="word-break:break-all;margin-top:10px;font-size:13px">'+esc(d.to)+'</div>'+
    '<div class="rowk" style="display:flex;justify-content:space-between;margin-top:14px"><small>'+esc(t("trAmt"))+'</small><b>'+esc(d.amountTxt)+' '+esc(d.sym)+'</b></div>'+
    '<div class="rowk" style="display:flex;justify-content:space-between;margin-top:8px"><small>'+esc(t("trFee"))+'</small><b>'+esc(t(d.native?"trFeeNative":"trFeeCap"))+'</b></div>'+
    '<small class="soln" style="display:block;margin-top:12px">'+esc(t("trWarn"))+'</small>'+
    '<div class="err" id="trE3" style="margin:8px 2px 0"></div>'+
    '<button class="btn" id="trSend" style="margin-top:14px">'+esc(t("trSend"))+'</button>');
  document.getElementById("trSend").onclick=function(){tronPinStep(d)};
}

/* PIN, then build on the server, approve (30 seconds, this transfer only), sign on this device, save, broadcast */
function tronPinStep(d){
  askPin(t("trPinT"),"",function(pin,fail){
    var stage="pin",from=TRON_STATE.addr,built=null,signed=null;
    CPW.verifyPin(pin).then(function(){stage="build";return trSendApi(d.native?{action:"nativebuild",from:from,to:d.to,amount:d.amount}:{action:"tokenbuild",from:from,contract:d.contract,to:d.to,amount:d.amount})})
    .then(function(x){
      if(x.status===422){var e=new Error("rejected");e.build=true;throw e}
      if(!x.ok||!x.j.transaction)throw new Error("build");
      built=x.j.transaction;stage="sign";
      var p={from:from,to:d.to,contract:d.contract,amount:d.amount,txid:built.txID};
      CPW.tronApprove(p);
      return CPW.tronSign(Object.assign({rawHex:built.raw_data_hex},p)).then(function(sig){signed=sig});
    })
    .then(function(){
      stage="send";
      tronPendingAdd({txid:built.txID,to:d.to,amt:d.amountTxt,sym:d.sym,time:Date.now()});
      return trSendApi({action:"broadcast",transaction:{txID:built.txID,raw_data_hex:built.raw_data_hex,raw_data:built.raw_data},signature:[signed]});
    })
    .then(function(x){
      if(x.ok&&x.j.txid){tronPendingRemove(built.txID);tronRecord(built.txID,d.amountTxt,d.sym,d.to);closeSheet();toast(t("trSent"));render();return}
      if(x.status===400&&x.j.error==="rejected"){tronPendingRemove(built.txID);fail(t("trRejected"));return}
      fail(t("trNetFail"));
    }).catch(function(err){
      if(err&&err.build){fail(t("trBuildFail"));return}
      if(stage==="pin"){fail(t("trPinWrong"));return}
      if(stage==="sign"){fail(t("trNoSign"));return}
      fail(t("trNetFail"));
    });
  });
}

if(typeof L!=="undefined"){
  Object.assign(L.en,{trSendT:"Send",trTo:"To (Tron address)",trAmt:"Amount",trAvail:"Available",trFee:"Fee",trFeeNote:"The fee is paid in TRX from your TRX balance, up to 50 TRX. Keep some TRX.",trReview:"Review",trBadAddr:"This is not a Tron address.",trOwn:"This is your own address.",trBadAmt:"Enter a valid amount.",trTooMuch:"More than your balance.",trNoTrx:"Add TRX first. Fees are paid in TRX.",trConfirmT:"Confirm sending",trFeeCap:"Up to 50 TRX",trFeeNative:"A small amount of TRX (bandwidth)",trFeeNoteNative:"The fee is a small amount of TRX from your balance. Keep 1 TRX for it.",trNativeLow:"Keep 1 TRX for the fee. This amount is too big.",trNoBal:"Balance not loaded yet. Try again.",trWarn:"Check the address before you send. A sent transfer cannot be undone.",trSend:"Send",trPinT:"Enter your PIN",trSent:"Sent. It shows as pending until the network confirms it.",trRejected:"The network did not accept it. Nothing was sent.",trBuildFail:"The transfer could not be prepared. Nothing was sent.",trNetFail:"Could not reach the network. Do not send it again. The app will check it.",trPinWrong:"Wrong PIN. Try again.",trNoSign:"Could not sign. Nothing was sent."});
  Object.assign(L.hi,{trSendT:"भेजें",trTo:"किसे (Tron पता)",trAmt:"रकम",trAvail:"उपलब्ध",trFee:"फीस",trFeeNote:"फीस आपके TRX बैलेंस से TRX में कटती है, ज़्यादा से ज़्यादा 50 TRX। थोड़ा TRX रखें।",trReview:"जाँचें",trBadAddr:"यह Tron का पता नहीं है।",trOwn:"यह आपका ही पता है।",trBadAmt:"सही रकम लिखें।",trTooMuch:"बैलेंस से ज़्यादा है।",trNoTrx:"पहले TRX डालें। फीस TRX में लगती है।",trConfirmT:"भेजना पक्का करें",trFeeCap:"ज़्यादा से ज़्यादा 50 TRX",trFeeNative:"थोड़ा TRX (bandwidth)",trFeeNoteNative:"फीस आपके बैलेंस से थोड़े TRX में लगती है। उसके लिए 1 TRX बचाकर रखें।",trNativeLow:"फीस के लिए 1 TRX बचाकर रखें। यह रकम बहुत ज़्यादा है।",trNoBal:"बैलेंस अभी नहीं आया। फिर कोशिश करें।",trWarn:"भेजने से पहले पता जाँच लें। भेजा हुआ वापस नहीं आता।",trSend:"भेजें",trPinT:"PIN डालें",trSent:"भेज दिया। नेटवर्क पक्का करने तक pending दिखेगा।",trRejected:"नेटवर्क ने नहीं लिया। कुछ भी नहीं गया।",trBuildFail:"ट्रांसफर तैयार नहीं हो सका। कुछ भी नहीं गया।",trNetFail:"नेटवर्क तक नहीं पहुँचे। दोबारा न भेजें। ऐप इसे जाँचेगा।",trPinWrong:"PIN ग़लत है। फिर डालें।",trNoSign:"साइन नहीं हो सका। कुछ भी नहीं गया।"});
}
