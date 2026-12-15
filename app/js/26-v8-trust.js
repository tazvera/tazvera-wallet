/* Tazvera wallet · 26-v8-trust.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* ---------- Version 8: trust & everyday features ----------
   verified badges · token detail sheet · news bell (announcements.json) · network health chip ·
   home security card · empty-wallet card · big amount double check · "before you start" screen ·
   "exit the app?" check on the phone Back button */
Object.assign(L.en,{ver:"Verified",unv:"Unverified",nhOk:"Network OK",nhSlow:"Network slow",nhDown:"Offline",nhTry:"Connecting…",safeN:"Your money is safe. Nothing has been sent.",lastSeen:"Last seen",
 secOk:"Your wallet is protected",secLeft:"%n safety steps left",secLeft1:"1 safety step left",secFix:"Fix",secAll:"Backup done · PIN on",
 emptyT:"Your wallet is ready",emptyS:"Receive your first coins to get started.",gasH:"You will need a little %s to pay the network fee.",
 bigT:"Big amount",bigS:"You are sending %a. Check the address once more.",bigTick:"I checked. Send this big amount.",
 annT:"News & alerts",annNone:"No news yet",
 riskT:"Before you start",risk1:"Your keys stay only on this phone. Tazvera cannot see or recover them.",risk2:"Your 12 secret words are the only backup. Never share them with anyone, not even Tazvera.",risk3:"Crypto sent to a wrong address can be lost. Always check before sending.",riskTick:"I understand",riskGo:"Continue",
 tdBal:"Balance",tdContract:"Contract",tdHist:"History",tdNoHist:"No transactions with this coin yet.",tdUnvW:"You added this token yourself. Tazvera has not checked it. Fake airdrop tokens are a common scam: never 'claim' them on a website.",
 exitT:"Exit Tazvera?",exitS:"Your wallet stays safe on this phone.",exitY:"Exit",exitN:"Stay"});
Object.assign(L.hi,{ver:"सत्यापित",unv:"असत्यापित",nhOk:"नेटवर्क ठीक",nhSlow:"नेटवर्क धीमा",nhDown:"कनेक्शन नहीं",nhTry:"जुड़ रहे हैं…",safeN:"आपका पैसा सुरक्षित है। कुछ भी नहीं भेजा गया।",lastSeen:"अंतिम बार देखा",
 secOk:"आपका वॉलेट सुरक्षित है",secLeft:"%n सुरक्षा कदम बाक़ी",secLeft1:"1 सुरक्षा कदम बाक़ी है।",secFix:"ठीक करें",secAll:"बैकअप पूरा · PIN चालू",
 emptyT:"आपका वॉलेट तैयार है",emptyS:"शुरू करने के लिए पहले सिक्के पाइए।",gasH:"नेटवर्क फ़ीस के लिए थोड़ा %s चाहिए होगा।",
 bigT:"बड़ी रकम",bigS:"आप %a भेज रहे हैं। पता एक बार फिर जाँच लीजिए।",bigTick:"मैंने जाँच लिया। यह बड़ी रकम भेजें।",
 annT:"ख़बरें और चेतावनियाँ",annNone:"अभी कोई ख़बर नहीं",
 riskT:"शुरू करने से पहले",risk1:"आपकी चाबी सिर्फ़ इसी फ़ोन में रहती है। Tazvera उसे न देख सकता है, न वापस ला सकता है।",risk2:"आपके 12 गुप्त शब्द ही एकमात्र बैकअप हैं। इन्हें कभी किसी को न दें, Tazvera को भी नहीं।",risk3:"ग़लत पते पर भेजा crypto खो सकता है। भेजने से पहले हमेशा जाँचिए।",riskTick:"मैं समझता/समझती हूँ",riskGo:"आगे बढ़ें",
 tdBal:"बैलेंस",tdContract:"कॉन्ट्रैक्ट",tdHist:"इतिहास",tdNoHist:"इस सिक्के का अभी कोई लेन-देन नहीं।",tdUnvW:"यह टोकन आपने ख़ुद जोड़ा है। Tazvera ने इसे जाँचा नहीं है। नक़ली airdrop टोकन आम ठगी है: किसी वेबसाइट पर इन्हें 'claim' कभी न करें।",
 exitT:"Tazvera बंद करें?",exitS:"आपका वॉलेट इसी फ़ोन में सुरक्षित रहेगा।",exitY:"बंद करें",exitN:"रुकें"});

/* ----- token badges ----- */
/* Shardeum mainnet: only TZV (and the native token) get the green tick; QNTM and STM show the amber warning like the others */
/* The green tick comes from the server (api/tokenverify.js: CoinMarketCap address + price + volume), never from a hand list.
   Native coins and Tazvera's own TZT/TZV keep their tick. Until the server answers, a token shows as unverified. */
var TV={};
function tvChain(){var n=N();if(n.kind==='solana')return 'solana';if(n.kind==='tron')return 'tron';var m={'0x1':'ethereum','0x38':'bsc','0xa4b1':'arbitrum'};return m[n.chainId]||null}
function tvKey(k){var c=tvChain();return c&&k&&k.addr?c+':'+String(k.addr).toLowerCase():''}
var TVCAP={};
function tvAsk(k){var key=tvKey(k);if(!key||(key in TV)||TV['_p'+key])return;TV['_p'+key]=1;var c=tvChain();
  TokenVerdict.ask(c,k.addr).then(function(v){delete TV['_p'+key];if(v===null)return;TV[key]=v.listed;TVCAP[key]=v.cap;if(safeRerender())render()})}
/* market cap used to order a token list: the native coin from /api/marketcap, a token from its verdict; null when unknown */
function capOfTok(k){if(!k)return null;if(k.id==='native'){var v=NATCAP[k.sym];return v>0?v:null}var key=tvKey(k);return key&&TVCAP[key]>0?TVCAP[key]:null}
/* Badges: no green tick anywhere. A warning shows only for a token that no exchange lists (the server says so). Until the server answers, or for a coin without one, nothing shows. */
function tvState(k){if(!k)return null;if(k.id==='native'||k.id==='tzt'||k.id==='tzv')return 'ok';var key=tvKey(k);if(!key)return k.custom?'no':null;if(!(key in TV)){tvAsk(k);return null}return TV[key]?'ok':'no'}
function notListed(k){return tvState(k)==='no'}
function tokBadge(k){if(notListed(k))return ' <span class="ub" title="'+esc(t("unv"))+'" aria-label="'+esc(t("unv"))+'">⚠</span>';return ""}

/* ----- safe re-render: only on the main Home screen, never over the lock screen ----- */
function safeRerender(){return S.tab==="home"&&!!document.querySelector("#app .nav")&&!$("sheet").classList.contains("on")}

/* ----- network health ----- */
S.nh=S.nh||"";
async function checkNet(){if(!S.addr)return;var n=N(),t0=Date.now(),st;
 if(n.kind==="solana"||n.kind==="bitcoin"||n.kind==="tron"){if(S.nh!=="ok"){S.nh="ok";if(safeRerender())render()}return}
 /* never open on a red warning: show "connecting" until a real answer arrives */
 if(S.nh!=="ok"&&S.nh!=="slow"){if(S.nh!=="trying"){S.nh="trying";if(safeRerender())render()}}
 try{await Promise.race([rpcFast(n.rpc,"eth_blockNumber",[],4000),new Promise(function(_,rj){setTimeout(function(){rj(new Error("slow"))},14000)})]);st=(Date.now()-t0)<2500?"ok":"slow"}catch(e){st=(Date.now()-t0)>=13900?"slow":"down"}
 /* one quiet retry before we tell anyone the network is gone */
 if(st==="down"){await new Promise(function(r){setTimeout(r,3000)});t0=Date.now();
   try{await rpcFast(n.rpc,"eth_blockNumber",[],4000);st="slow"}catch(e){st="down"}}
 /* A node that answers on a different chain than the one we show must never be used for a send.
    This is the one check the wallet cannot do locally, because a bad RPC looks healthy otherwise. */
 if(st==="down"){S.badChain=false}
 else{try{var cid=await rpcFast(n.rpc,"eth_chainId",[],4000);S.badChain=parseInt(cid,16)!==parseInt(n.chainId,16)}catch(e){/* keep the last answer: do not clear a known mismatch */}}
 if(st!==S.nh){S.nh=st;if(safeRerender())render()}}
function nhChip(){if(!S.nh)return "";var k=S.nh==="ok"?"nhOk":S.nh==="slow"?"nhSlow":S.nh==="trying"?"nhTry":"nhDown";var lab=N().name+' · '+t(k);return '<span class="nh '+S.nh+'" role="img" aria-label="'+esc(lab)+'" title="'+esc(lab)+'">'+chainIcon(S.net,22)+'</span>'}
setInterval(function(){if(!document.hidden)checkNet()},60000);setTimeout(checkNet,1500);

/* ----- home cards ----- */
/* Open safety steps. They are not shown on Home: they appear in Notifications (bell) and count for the unread dot. */
function secMissing(){if(S.mode!=="inapp")return [];try{return checks().filter(function(x){return !x.ok})}catch(e){return []}}
function secRows(){return secMissing().map(function(x){return '<div class="it"><span class="ci" style="width:30px;height:30px;background:var(--soft);color:var(--tx)">'+ic("warn",16,2.4)+'</span><div class="m"><b style="font-size:14.5px">'+esc(x.t)+'</b><small>'+esc(x.s)+'</small></div><button class="max" style="background:var(--green);color:var(--greenTx)" data-fix="'+x.fx+'">'+esc(t("fixIt"))+'</button></div>'}).join("")}
function emptyCard(){if(!(S.bal===0)||(S.tzt>0)||(S.tzv>0)||txs().length)return "";var n=N();
 /* it is a first-time hint, not a permanent banner: once dismissed for a network, it stays away */
 if(raw("tz_ready_"+S.net,"")==="1")return "";
 return '<div class="emptyc" style="position:relative"><button data-rdismiss="1" aria-label="dismiss" style="position:absolute;top:10px;right:12px;background:none;border:0;color:var(--mu);font-size:20px;line-height:1;padding:4px">×</button><b>'+esc(t("emptyT"))+' 🎉</b><small>'+esc(t("emptyS"))+'</small><small style="display:block;margin-top:8px;color:var(--mu);font-size:11.5px;line-height:1.45">'+esc(t("gasH").replace("%s",n.sym))+'</small><div class="eb"><button class="btn" data-go="recv">'+ic("recv",18)+esc(t("recv"))+'</button>'+(n.tzt?'<button class="btnw" data-fourth="1">'+esc(t("getTzt"))+'</button>':'')+'</div></div>'}

/* ----- big amount check (used by openConfirm) ----- */
function isBig(a,k){var x=parseFloat(a);if(!(x>0)||!k)return false;var n=N();if(n.test)return false;
 if(k.id==="native"&&S.inr&&x*S.inr>=1000)return true;
 if(k.bal>0&&x>=k.bal*0.5)return true;return false}
function bigBox(a,k){if(!isBig(a,k))return "";var txt=(k.id==="native"&&dpx())?money(parseFloat(a)*dpx()):money(parseFloat(a),k.sym);
 return '<div class="sc warn" style="margin-top:10px">'+ic("warn",24)+'<div><b>'+esc(t("bigT"))+'</b><small>'+esc(t("bigS").replace("%a",txt))+'</small><label class="tick"><input type="checkbox" id="cBig">'+esc(t("bigTick"))+'</label></div></div>'}

/* ----- news & alerts (announcements.json on the same site, so news can change without an app update) ----- */
var ANN=[{id:4,d:"2026-11-03",en:["We never DM you first","Tazvera never asks for your 12 words, PIN or money. Anyone who does is a scammer."],hi:["हम कभी पहले DM नहीं करते","Tazvera कभी आपके 12 शब्द, PIN या पैसे नहीं माँगता। जो माँगे, वह ठग है।"]}];
(function(){try{tzFetch("/announcements.json",{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){var clean=Array.isArray(j)?j.filter(annOk):[];if(clean.length){ANN=clean;if(safeRerender())render()}}).catch(function(){})}catch(e){}})();
/* an announcement from the network is used only if it has a numeric id and two text lines in English; a broken entry is skipped, not allowed to break the sheet (M47) */
function annOk(a){return !!a&&typeof a.id==="number"&&isFinite(a.id)&&Array.isArray(a.en)&&typeof a.en[0]==="string"&&typeof a.en[1]==="string"}
function annLines(a,L2){var x=a[L2];return(Array.isArray(x)&&typeof x[0]==="string"&&typeof x[1]==="string")?x:a.en}
function annMax(){return ANN.reduce(function(m,a){return Math.max(m,a.id||0)},0)}
function annUnread(){return annMax()>Number(ls("annSeen",0)||0)||secMissing().length>0}
function bellSheet(){lss("annSeen",annMax());render();var L2=S.lang==="hi"?"hi":"en";
 sheet('<div class="grab"></div><div class="sht">'+esc(t("annT"))+'</div>'+(ANN.length?ANN.slice().sort(function(a,b){return b.id-a.id}).map(function(a){var x=annLines(a,L2);return '<div class="annc"><small>'+esc(a.d||"")+'</small><b>'+esc(x[0])+'</b><p>'+esc(x[1])+'</p></div>'}).join(""):'<div class="empty">'+esc(t("annNone"))+'</div>')+emptyCard()+(secRows()+pwRow()?'<div class="sec"><b>'+esc(t("chkT"))+'</b></div><div class="card">'+secRows()+pwRow()+'</div>':''))}

/* ----- token detail ----- */
function tokDetail(id){var k=tokens().find(function(x){return x.id===id});if(!k)return;var n=N();
 
 var val=(k.id==="native"&&dpx()&&!n.test&&k.bal!=null)?money(k.bal*dpx()):"";
 /* no price for the coin: a retry in place of the fiat value, never a dash */
 var valBtn=(k.id==="native"&&!n.test&&k.bal!=null&&!dpx()&&pxExpect(k))?pxSlot():"";
 var hist=txs().filter(function(x){return String(x.symbol||n.sym).toUpperCase()===String(k.sym).toUpperCase()}).slice(0,8);
 var extra=k.id==="tzt"?'<button class="btnw" data-fourth="1" style="margin-top:10px">'+ic("drop",18)+esc(t("getTzt"))+'</button>':(k.id==="native"&&S.net==="shardeum")?'<button class="btnw" data-fourth="1" style="margin-top:10px">'+ic("add",18)+esc(t("addShm"))+'</button>':(k.id==="native"&&n.test&&!n.tzt)?'<button class="btnw" data-fourth="1" style="margin-top:10px">'+ic("drop",18)+esc(t("testCoins"))+'</button>':'';
 sheet('<div class="grab"></div><div class="tdh"><span class="ci big'+(notListed(k)?' unv':'')+'">'+(k.img?'<img src="'+k.img+'" alt="">':'<b>'+esc(k.sym.slice(0,1))+'</b>')+'</span><div><div class="nm"><b>'+esc(k.name)+'</b>'+tokBadge(k)+'</div><small>'+esc(k.sym+" · "+n.name)+'</small></div></div>'+
 '<div class="tdb"><small>'+esc(t("tdBal"))+'</small><b>'+(S.hide?"••••":balCell(k.bal,k.sym))+'</b>'+(val&&!S.hide?'<span>'+esc(val)+'</span>':(valBtn&&!S.hide?'<span>'+valBtn+'</span>':''))+'</div>'+
 (notListed(k)?'<div class="sc warn" style="margin-top:12px">'+ic("warn",22)+'<div><small style="font-size:13px;font-weight:600">'+esc(t("tdUnvW"))+'</small></div></div>':'')+
 (k.addr?'<div class="kv" style="margin-top:12px"><div><span>'+esc(t("tdContract"))+'</span><b style="display:flex;gap:10px;align-items:center">'+esc(sh(k.addr))+' <button data-tkcopy="'+esc(k.addr)+'" aria-label="copy">'+ic("copy",15)+'</button></b></div></div>':'')+
 (k.id==="native"&&S.net==="shardeum"?'<button class="btnw" data-mkc="SHM" style="margin-top:12px">'+ic("pl",18)+esc(t("chT"))+'</button>':'')+'<div class="tda tkacts">'+'<button class="btn" data-tksend="'+esc(k.id)+'">'+ic("send",18,2.1)+esc(t("send"))+'</button>'+'<button class="btnw" data-tkrecv="'+esc(k.id)+'">'+ic("recv",18)+esc(t("recv"))+'</button></div>'+extra+
 (k.id==="tzv"&&typeof lockBox==="function"?lockBox():'')+
 '<div class="day" style="margin:18px 0 6px">'+esc(t("tdHist"))+'</div>'+(hist.length?'<div class="card" style="margin:0">'+hist.map(rowTx).join("")+'</div>':'<div class="empty">'+esc(t("tdNoHist"))+'</div>'))}

/* ----- "before you start" screen when creating a new wallet ----- */
var _createFlowV7=createFlow;
createFlow=function(){var ok=false;
 $("app").innerHTML='<div class="tb"><button class="ib" id="rkBack" aria-label="back">'+ic("back",20)+'</button><b>'+esc(t("riskT"))+'</b></div>'+
  '<div class="riskl">'+[["lock","risk1"],["shield","risk2"],["warn","risk3"]].map(function(r){return '<div class="rki"><span>'+ic(r[0],22)+'</span><p>'+esc(t(r[1]))+'</p></div>'}).join("")+'</div>'+
  '<label class="tick" style="margin:18px 22px 0;color:var(--tx)"><input type="checkbox" id="rkOk">'+esc(t("riskTick"))+'</label>'+
  '<div style="margin:16px 20px 0"><button class="btn" id="rkGo" disabled>'+esc(t("riskGo"))+'</button></div>';
 $("rkOk").onchange=function(){ok=this.checked;$("rkGo").disabled=!ok};$("rkGo").onclick=function(){if(ok)_createFlowV7()};$("rkBack").onclick=function(){render()}};

/* ----- "leave the app?" on the phone Back button at Home ----- */
var EXIT={armed:false,sheet:false,off:0};
function exitArm(){if(EXIT.armed||Date.now()<EXIT.off||S.tab!=="home"||H.page||H.sheet||H.ign>0||!document.querySelector("#app .nav"))return;EXIT.armed=true;try{history.pushState({tzx:1},"")}catch(e){}}
function exitAsk(){EXIT.sheet=true;sheet('<div class="grab"></div><div class="done" style="padding-top:6px"><div class="sht" style="margin:0">'+esc(t("exitT"))+'</div><p style="color:var(--mu);margin:6px 0 0">'+esc(t("exitS"))+'</p></div><div class="tda"><button class="btnw" data-exn="1">'+esc(t("exitN"))+'</button><button class="btn" data-exy="1">'+esc(t("exitY"))+'</button></div>')}
window.addEventListener("popstate",function(){
 if(EXIT.leaving)return;
 if(H.hd){H.hd=0;return} /* the normal Back button code already handled this one */
 if(H.ign>0||H.sheet||H.page)return;
 if(EXIT.sheet){EXIT.sheet=false;return}
 if(EXIT.armed&&S.tab==="home"&&document.querySelector("#app .nav")){EXIT.armed=false;exitAsk()}});
setInterval(exitArm,1500);

/* ----- clicks for the new parts ----- */
document.addEventListener("click",function(e){var el=e.target.closest("[data-tokd],[data-bell],[data-tksend],[data-tkrecv],[data-tkcopy],[data-exy],[data-exn]");if(!el)return;var d=el.dataset;
 if(d.tokd){tokDetail(d.tokd);return}
 if(d.bell){bellSheet();return}
 if(d.tksend&&N().kind==="bitcoin"){closeSheet();btcSendSheet();return}if(d.tksend&&N().kind==="tron"){closeSheet();tronSendSheet(d.tksend);return}
 if(d.tkrecv&&N().kind==="bitcoin"){closeSheet();btcRecvSheet();return}if(d.tkrecv&&N().kind==="tron"){closeSheet();tronRecvSheet();return}
 if(d.tkrecv&&N().kind==="solana"){closeSheet();tzSolRecv(solKeyOf(d.tkrecv));return}
 if(d.tksend&&N().kind==="solana"){closeSheet();tzSolSheet(solKeyOf(d.tksend));return}
 if(d.tksend){closeSheet();S.snd.tok=d.tksend;S.snd.fee=null;S.snd.feeW=null;S.tab="send";H.page=true;hPush();render();window.scrollTo(0,0);estFee();return}
 if(d.tkrecv){closeSheet();if(typeof RCV==="object")RCV.tok=d.tkrecv;S.tab="recv";H.page=true;hPush();render();window.scrollTo(0,0);return}
 if(d.tkcopy){copyText(d.tkcopy);return}
 if(d.exn){EXIT.sheet=false;closeSheet();setTimeout(exitArm,400);return}
 if(d.exy){if(window.TazveraApp&&TazveraApp.exitApp){try{TazveraApp.exitApp();return}catch(x){}}EXIT.leaving=true;EXIT.sheet=false;$("sheet").classList.remove("on");$("sbg").classList.remove("on");H.sheet=false;try{history.go(-2)}catch(x){}
  setTimeout(function(){if(document.hidden)return;try{window.close()}catch(x){}EXIT.leaving=false;EXIT.off=Date.now()+15000},500)}});
