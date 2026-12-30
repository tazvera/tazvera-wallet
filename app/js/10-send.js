/* Tazvera wallet · 10-send.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* ---------- SEND ---------- */
var COLORS=["#4CF07A,#000000","#18923C,#4CF07A","#0F3D20,#4CF07A","#4CF07A,#000000"];
function contacts(){var c=ls("contacts",[]);return Array.isArray(c)?c.filter(function(x){return x&&/^0x[0-9a-fA-F]{40}$/.test(x.a||"")}):[]}
function sentList(){try{return JSON.parse(raw("tz_sent_to","[]"))}catch(e){return[]}}
/* Contacts sheet: every saved contact, one per row; tapping one fills the To field */
function contactsSheet(){var cs=contacts();sheet('<div class="grab"></div><div class="sht">'+esc(t("contacts"))+'</div><div>'+cs.map(function(c,i){return '<button class="it" data-pickc="'+esc(c.a)+'"><span class="ci" style="background:linear-gradient(135deg,'+COLORS[i%4]+');color:#fff">'+esc((c.n||"?").slice(0,1).toUpperCase())+'</span><div class="m"><b>'+esc(c.n||"")+'</b><small>'+esc(c.a.slice(0,8)+"…"+c.a.slice(-6))+'</small></div></button>'}).join("")+'</div>')}
function nameOf(a){var lo=String(a).toLowerCase(),c=contacts().find(function(x){return x.a.toLowerCase()===lo});return c?c.n:""}
function curTok(){var k=tokens().find(function(x){return x.id===S.snd.tok});return k||tokens()[0]}
function sendHTML(){var k=curTok(),n=N(),cs=contacts().slice(0,4);var inrMode=S.snd.cur==="inr"&&rsOK();
 return '<div class="tb"><button class="ib" data-tab="home" aria-label="back">'+ic("back",20)+'</button><b>'+esc(t("send"))+'</b><span style="margin-left:auto;background:var(--soft);border-radius:999px;padding:6px 12px;font-size:12px;font-weight:600;white-space:nowrap">'+esc(n.name)+'</span></div>'+
 '<div class="one"><div class="lb3">'+esc(t("coin"))+'</div><button class="tok" data-tokpick="1">'+(k.img?'<img src="'+k.img+'" alt="">':'<span class="ci"><b>'+esc(k.sym.slice(0,1))+'</b></span>')+'<div style="flex:1;text-align:left"><b>'+esc(k.name===k.sym?k.sym:(k.name+" · "+k.sym))+'</b><small>'+esc(t("bal"))+' '+esc(money(k.bal,k.sym))+'</small></div>'+ic("chev",20)+'</button>'+
 '<div class="lb3">'+esc(t("to"))+'</div><div class="inp"><input id="sTo" autocomplete="off" autocapitalize="off" spellcheck="false" placeholder="'+esc(t("toPh"))+'" value="'+esc(S.snd.to)+'"><button class="ib2" data-paste="1" aria-label="paste">'+ic("paste",18)+'</button><button class="ib2" data-scan="1" aria-label="scan">'+ic("scan",18)+'</button></div></div>'+
 (contacts().length?'<div class="chips"><button class="chip2" data-contacts="1">'+esc(t("contacts"))+' ('+contacts().length+')</button></div>':'')+
 '<div class="big3">'+(inrMode?'<span class="rs">₹</span><input id="sAmt" inputmode="decimal" placeholder="0" value="'+esc(S.snd.rs)+'">':'<input id="sAmt" inputmode="decimal" placeholder="0" value="'+esc(S.snd.amt)+'"><span>'+esc(k.sym)+'</span>')+'</div>'+
 '<div class="sub3"><span id="sInr">'+amtInr()+'</span>'+(rsOK()?'<button class="max" data-cur="1">'+(inrMode?esc(k.sym):"₹")+'</button>':'')+'<button class="max" data-max="1">MAX</button></div>'+
 '<div class="fee"><span>'+esc(t("fee"))+'</span><b id="sFee">'+feeTxt()+'</b></div><div id="sWarn">'+feeWarn()+'</div><div class="err" id="sErr" aria-live="polite">'+esc(S.snd.err)+'</div>'+
 '<div class="bar"><button class="btn" data-cont="1"'+(lowFee()?' disabled':' style="background:#F06D0D;color:#06120E;border-color:#F06D0D"')+'>'+esc(t("cont"))+'</button></div>'}
function lowFee(){if(S.bal==null||S.balW==null||S.snd.feeW==null)return false;return S.snd.feeW>S.balW}
/* Warn when the network fee is worth more than this, in the Settings currency. The limit is money, so it means the
   same on every chain: 5 SHM, 5 ETH or 5 AVAX are very different amounts. No price, no warning (we cannot judge it). */
var FEE_WARN={inr:50,usd:1};
function highFee(){var f=S.snd.fee,p=npx();if(f==null||!p)return false;return f*p>FEE_WARN[curC()]}
function feeWarn(){var lo=feeWarnLow();if(!highFee())return lo;return lo+'<div class="err" style="color:#4CF07A">'+esc(t("feeBig").replace("%l",money(FEE_WARN[curC()])))+'</div>'}
function feeWarnLow(){if(!lowFee())return"";var n=N(),f=S.snd.fee;var link=S.net==="shardeum-testnet"?'<a href="https://docs.shardeum.org" target="_blank" rel="noopener">'+esc(t("getTestShm"))+' ›</a>':S.net==="shardeum"?'<a href="#" data-fourth="1">'+esc(t("addShm"))+' ›</a>':'<a href="#" data-fourth="1">'+esc(t("testCoins"))+' ›</a>';
 return '<div class="warn3">'+ic("info",18)+'<span>'+esc(t("needFee").replace("%f",ffee(f)).replace("%s",n.sym).replace("%b",money(S.bal,"")).replace("%s",n.sym))+' '+link+'</span></div>'}
function ffee(f){if(f==null)return"…";return money(f,"")}
function rsOK(){var n=N();return !n.test&&S.inr>0&&S.snd.tok==="native"&&curC()==="inr"}
function amtInr(){var n=N(),a=parseFloat(S.snd.amt);var px=npx();if(n.test||!px||!a||S.snd.tok!=="native")return"";return (S.snd.cur==="inr"&&rsOK())?"= "+money(parseFloat(a),n.sym):"≈ "+money(a*px)}
function feeTxt(){var n=N();if(S.snd.fee==null)return"…";var f=S.snd.fee;if(!n.test&&npx())return t("upTo")+" ≈ "+money(f*npx())+" ("+ffee(f)+" "+n.sym+")";return t("upTo")+" ≈ "+ffee(f)+" "+n.sym}
async function estFee(){var n=N(),k=curTok(),fq=S.snd.feeSeq=(S.snd.feeSeq||0)+1;S.snd.feeW=null;S.snd.gasP=null;S.snd.gasL=null;try{/* the gas price and the gas limit do not depend on each other: ask for both at once (one round trip, not two) */
 var pGp=rpc(n.rpc,"eth_gasPrice",[]);
 var pGas=(async function(){try{var to=/^0x[0-9a-fA-F]{40}$/.test(S.snd.to)?S.snd.to:S.addr;var wei=amtWei(S.snd.amt,tokDec(k.dec))||0n;var tx=EvmAdapter.estimateTx(S.addr,k,to,wei);var g=BigInt(await rpc(n.rpc,"eth_estimateGas",[tx]));if(g>0n)return k.id==="native"?g:g*12n/10n;return null}catch(e){return null}})();
 var gp=BigInt(await pGp);var gas=await pGas;
 if(fq!==S.snd.feeSeq)return; /* a newer estimate replaced this one */
 /* no estimate: no fee and no send. A guessed limit (21,000 or 65,000) can run out of gas and still cost the fee. */
 if(gas==null)throw new Error("fee estimate failed");
 var bp=gp*13n/10n; /* price + 30% buffer: Shardeum prices move and a pending tx at the old price can get stuck */ S.snd.feeW=bp*gas;S.snd.fee=Number(bp*gas)/1e18;S.snd.gasP=bp.toString();S.snd.gasL=gas.toString()}catch(e){if(fq!==S.snd.feeSeq)return;S.snd.fee=null;S.snd.feeW=null;S.snd.gasP=null;S.snd.gasL=null}var el=$("sFee");if(el)el.textContent=feeTxt();var w=$("sWarn");if(w)w.innerHTML=feeWarn();var cb=document.querySelector("[data-cont]");if(cb)cb.disabled=lowFee()}
function readSend(){var a=$("sTo"),b=$("sAmt");if(a)S.snd.to=a.value.trim();if(b){var v=b.value.replace(/,/g,"").trim();if(S.snd.cur==="inr"&&rsOK()){S.snd.rs=v;var r=parseFloat(v);S.snd.amt=r>0?String(Math.round(r/S.inr*1e8)/1e8):""}else S.snd.amt=v.charAt(0)==="."?"0"+v:v}}
function feeHigh(){var a=parseFloat(S.snd.amt);return S.snd.tok==="native"&&S.snd.fee>0&&a>0&&S.snd.fee>a}
/* amount text -> exact smallest units; null if it is not a clean positive number with at most "dec" decimals */
function amtWei(v,dec){v=String(v==null?"":v).trim();if(!/^(\d+(\.\d*)?|\.\d+)$/.test(v))return null;if(((v.split(".")[1])||"").length>dec)return null;try{var w=ethers.parseUnits(v.charAt(0)==="."?"0"+v:v,dec);return w>0n?w:null}catch(e){return null}}
function validate(){var n=N(),k=curTok(),to=S.snd.to,dec=tokDec(k.dec);
 if(!/^0x[0-9a-fA-F]{40}$/.test(to))return t("eAddr");
 if(/[a-f]/.test(to.slice(2))&&/[A-F]/.test(to.slice(2))){try{ethers.getAddress(to)}catch(e){return t("eSum")}}
 var w=amtWei(S.snd.amt,dec);if(w==null)return((String(S.snd.amt||"").split(".")[1]||"").length>dec&&/^[\d.]+$/.test(String(S.snd.amt)))?t("eDec").replace("%d",dec):t("eAmt");
 if(navigator.onLine===false)return t("eOffline");if(k.bal==null||S.bal==null)return t("eNoBal");
 if(k.raw!=null?w>k.raw:parseFloat(S.snd.amt)>k.bal+1e-12)return t("eBal").replace("%s",k.sym);
 if(S.balW!=null&&S.snd.feeW!=null){var need=S.snd.feeW+(k.id==="native"?w:0n);if(need>S.balW){var miss=Number(need-S.balW)/1e18;return t("eFee").replace("%s",n.sym).replace("%f",money(miss,"")).replace("%s",n.sym)}}
 return ""}
function shield(){var to=S.snd.to.toLowerCase(),me=S.addr.toLowerCase();var known=contacts().map(function(c){return{a:c.a.toLowerCase(),n:c.n}}).concat(sentList().map(function(a){return{a:String(a).toLowerCase(),n:""}}));
 if(/^0x0{40}$/.test(to)||/^0x0{30,}dead$/i.test(to))return{lvl:"bad",t:t("shBurn"),s:t("shBurn2")};
 if(KNOWN_CONTRACTS.indexOf(to)>=0||(N().tzt&&to===N().tzt.toLowerCase()))return{lvl:"bad",t:t("shTok"),s:t("shTok2")};
 if(to===me)return{lvl:"warn",t:t("eSelf"),s:""};
 if(known.some(function(k){return k.a===to}))return{lvl:"ok",t:t("shOk"),s:nameOf(to)||t("shOk2")};
 var look=known.find(function(k){return k.a.slice(2,6)===to.slice(2,6)&&k.a.slice(-4)===to.slice(-4)});
 if(look)return{lvl:"bad",t:t("shLook"),s:t("shLook2").replace("%w",look.n||sh(look.a))};
 return{lvl:"warn",t:t("shNew"),s:t("shNew2")}}
function openConfirm(){readSend();var e=validate();S.snd.err=e;var el=$("sErr");if(el)el.textContent=e;if(e)return;
 var n=N(),k=curTok(),a=S.snd.amt,to=S.snd.to,sd=shield(),nm=nameOf(to);
 var amtTxt=money(parseFloat(a),k.sym);var bigTxt=rsOK()?money(parseFloat(a)*S.inr):amtTxt,subTxt=rsOK()?amtTxt:amtInr();
 var card='<div class="sc '+sd.lvl+'">'+ic(sd.lvl==="ok"?"shield":"warn",24)+'<div><b>'+esc(sd.t)+'</b>'+(sd.s?'<small>'+esc(sd.s)+'</small>':"")+(sd.lvl==="bad"?'<label class="tick"><input type="checkbox" id="cTick">'+esc(t("tickT"))+'</label>':"")+'</div></div>';
 var h='<div class="grab"></div><div class="sht">'+esc(t("confirm"))+'</div>'+(n.test?"":'<div class="note2" style="color:var(--red);font-weight:700;margin:0">'+esc(n.name)+'</div>')+
 '<div class="camt">'+esc(bigTxt)+'</div><div class="camtr">'+esc(subTxt)+'</div>'+(feeHigh()?'<div class="note2" style="color:var(--tx);font-weight:600">'+esc(t("feeHi"))+'</div>':'')+''+
 '<div class="addr"><em>'+esc(to.slice(0,6))+'</em>'+esc(to.slice(6,-4))+'<em>'+esc(to.slice(-4))+'</em></div>'+
 '<div class="kv"><div><span>'+esc(t("from"))+'</span><b>'+esc(wName()+" · "+sh(S.addr))+'</b></div><div><span>'+esc(t("to"))+'</span><b class="who2">'+(nm?'<span class="av" style="background:linear-gradient(135deg,'+COLORS[0]+')">'+esc(nm.slice(0,1).toUpperCase())+'</span>'+esc(nm):esc(t("newAddr")))+'</b></div><div><span>'+esc(t("network"))+'</span><b>'+esc(n.name)+'</b></div><div><span>'+esc(t("fee"))+'</span><b>'+esc(feeTxt())+'</b></div></div>'+
 card+
 '<div style="margin-top:14px"><button class="btn" id="cGo"'+(sd.lvl==="bad"?" disabled":"")+'>'+ic("lock",20)+esc(t("sendX").replace("%a",amtTxt))+'</button></div><div class="note2">'+esc(S.mode==="inapp"?t("pinNext"):t("mmNext"))+'</div>';
 sheet(h);var tk=$("cTick");function upd(){$("cGo").disabled=(tk&&!tk.checked)}if(tk)tk.onchange=upd;
 $("cGo").onclick=function(){if(this.disabled)return;go(amtTxt)}}
async function go(amtTxt){if(S.mode==="inapp"){var need=raw("tz_pinsend","1")!=="0"||!CPW.unlocked();if(need){pinPad(amtTxt,function(){doSend(amtTxt)})}else doSend(amtTxt)}else doSend(amtTxt)}
var SEND_WATCH=null; /* the send whose result sheet may still be redrawn (M43) */
function pinPad(amtTxt,ok){if(BIO.full()){BIO.unlock().then(ok).catch(function(){pinPad2(amtTxt,ok)});return}pinPad2(amtTxt,ok)}
function pinPad2(amtTxt,ok){var pin="";function dots(){return '<div class="dots">'+[0,1,2,3,4,5].map(function(i){return '<i class="'+(i<pin.length?'f':(i===pin.length?'cur':''))+'"></i>'}).join("")+'</div>'}
 function draw(msg,bad){sheet('<div class="grab"></div><button class="ib" id="pX" style="position:absolute;right:16px;top:14px" aria-label="close">'+ic("x",18)+'</button><div class="pinw"><div class="pt">'+esc(t("pinT"))+'</div><div class="ps'+(bad?" e":"")+'">'+esc(msg||t("pinS").replace("%a",amtTxt))+'</div>'+dots()+'</div><div class="kp">'+"123456789".split("").map(function(d){return '<button class="k" data-k="'+d+'">'+d+'</button>'}).join("")+'<span class="k t"></span><button class="k" data-k="0">0</button><button class="k t" data-k="del" aria-label="delete">'+ic("del",34)+'</button></div>',true);var px=$("pX");if(px)px.onclick=closeSheet;
  [].forEach.call(document.querySelectorAll("#sheet [data-k]"),function(b){b.onclick=async function(){var k=b.getAttribute("data-k");if(k==="del"){pin=pin.slice(0,-1);draw()}else if(pin.length<6){pin+=k;draw();if(pin.length===6){var p=pin;sheet('<div class="grab"></div><div class="pinw"><div class="pt">'+esc(t("sending"))+'</div></div>',true);try{await CPW.unlock(p);ok()}catch(e){pin="";draw(t("pinBad"),true)}}}}})}
 draw()}
function toHex(v){return "0x"+BigInt(v).toString(16)}
async function doSend(amtTxt){var n=N(),k=curTok(),to=S.snd.to,prov=window.tazveraProvider;sheet('<div class="grab"></div><div class="pinw"><div class="pt">'+esc(t("sending"))+'</div></div>',true);
 try{var wei=ethers.parseUnits(String(S.snd.amt),tokDec(k.dec));
  if(k.id==="native"&&S.snd.fee!=null&&S.snd.fee>parseFloat(S.snd.amt)){throw Object.assign(new Error("The network fee is more than the amount you are sending. Nothing was sent."),{appSide:true})}
  if(k.id!=="native"&&!/^0x[0-9a-fA-F]{40}$/.test(k.addr||""))throw new Error(t("eTok"));
  var tx=k.id==="native"?{from:S.addr,to:to,value:toHex(wei)}:{from:S.addr,to:k.addr,value:"0x0",data:"0xa9059cbb"+to.slice(2).toLowerCase().padStart(64,"0")+BigInt(wei).toString(16).padStart(64,"0")};
  if(S.mode==="inapp"){if(!CPW||typeof CPW.approveTransaction!=="function")throw Object.assign(new Error("Transaction approval is unavailable. Nothing was sent."),{appSide:true});if(!S.snd.gasP||!S.snd.gasL){await estFee()}if(!S.snd.gasP||!S.snd.gasL){var fe=new Error("Fee is not ready. Nothing was sent.");fe.appSide=true;throw fe};CPW.approveTransaction(tx,{gasPrice:S.snd.gasP,gasLimit:S.snd.gasL})}
  var hash=await prov.request({method:"eth_sendTransaction",params:[tx]});
  var list=txsAll();list.unshift({type:"out",amt:String(S.snd.amt),symbol:k.sym,hash:hash||"",time:Date.now(),net:S.net,st:"pending"});lss("txs",list.slice(0,300));
  var sl=sentList();if(sl.indexOf(to.toLowerCase())<0){sl.unshift(to.toLowerCase());rawSet("tz_sent_to",JSON.stringify(sl.slice(0,500)))}
  if(raw("tz_pinsend","1")!=="0"&&S.mode==="inapp"){try{CPW.lock()}catch(e){}}
  var toN=nameOf(to)||sh(to),net0=S.net;function bindOk(){var b=$("dOk");if(b)b.onclick=function(){closeSheet();S.snd={tok:"native",to:"",amt:"",fee:null,err:"",cur:"tok",rs:""};S.tab="home";render();load()}}
  sheet(stepsHTML("wait",amtTxt,toN,hash),true);var watch={};SEND_WATCH=watch;
  /* the result sheet is redrawn only while it is still open and this is still the latest send; a closed sheet stays closed (M43) */
  if(hash){trackTx(hash,net0,function(st){if(SEND_WATCH===watch&&$("sheet").classList.contains("on")){sheet(stepsHTML(st,amtTxt,toN,hash),true);bindOk()}load()})}else{sheet(stepsHTML("slow",amtTxt,toN,hash),true);bindOk()}}
 catch(e){if(raw("tz_pinsend","1")!=="0"&&S.mode==="inapp"){try{CPW.lock()}catch(_){}}var m=(e&&(e.shortMessage||e.message))||String(e);if(!/user (rejected|denied)/i.test(m)&&!(e&&e.appSide))m=t("nodeRefused").replace("%m",m);if(/user (rejected|denied)/i.test(m))m=t("cancelled");
  sheet('<div class="grab"></div><div class="done"><div class="ok2" style="background:var(--redSoft);color:var(--red)">'+ic("x",34,2.4)+'</div><h3>'+esc(t("failT"))+'</h3><p>'+esc(m).slice(0,180)+'</p>'+'<div style="margin-top:18px"><button class="btnw" id="dOk">'+esc(t("doneB"))+'</button></div></div>',true);$("dOk").onclick=closeSheet}}
