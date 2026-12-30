/* Tazvera wallet · 30-render-boot.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* ---------- common ---------- */

function render(){var h;if(window.tzLog)tzLog("screen: "+S.tab+(S.mode?" ("+S.mode+")":""));if(!S.addr){if(window.tzLog)tzLog("screen: welcome");$("app").innerHTML=welHTML();return}
 var m={home:homeHTML,act:actHTML,recv:recvHTML,send:sendHTML,exp:expHTML,set:setHTML,swapscr:swapScreenHTML,chk:chkHTML,helpc:helpHTML,dapps:dappsHTML}[S.tab]||homeHTML;h=m();
 var an=S.tab!==S._lt;if(an&&!H.pop){if(S.tab!=="home"&&!H.page){H.page=true;hPush()}else if(S.tab==="home"&&H.page){H.page=false;hBack()}}S._lt=S.tab;var y=window.scrollY;$("app").innerHTML='<div class="scr on tab-'+S.tab+(S.tab==="dapps"?" tab-brw":"")+(an?" anim":"")+'">'+h+'</div>'+((S.tab==="recv"||S.tab==="send"||S.tab==="req"||S.tab==="chk")?"":nav());if(!an)window.scrollTo(0,y);
  if(S.tab==="recv"){try{new QRCode($("qrbox"),{text:rcvURI(),width:212,height:212,colorDark:"#000000",colorLight:"#ffffff",correctLevel:QRCode.CorrectLevel.H})}catch(e){}}
 if(S.tab==="send"){var a=$("sTo"),b=$("sAmt");a.oninput=function(){S.snd.to=a.value.trim();S.snd.err="";$("sErr").textContent="";clearTimeout(S._ef);S._ef=setTimeout(estFee,600)};function fit(){b.style.width=Math.min(9,Math.max(1,(b.value||"0").length))+0.6+"ch"}fit();b.oninput=function(){fit();readSend();clearTimeout(S._ef);S._ef=setTimeout(estFee,600);S.snd.err="";$("sErr").textContent=feeHigh()?t("feeHi"):"";$("sErr").style.color=feeHigh()?"var(--tx)":"";$("sInr").textContent=amtInr()}}
 if(S.tab==="helpc"){var hq=$("hq");if(hq)hq.oninput=function(){S.hq=hq.value;var pos=hq.selectionStart;render();var h2=$("hq");if(h2){h2.focus();try{h2.setSelectionRange(pos,pos)}catch(e){}}}}
 if(S.tab==="exp"){loadMk();var xq=$("xq");if(xq){xq.oninput=function(){S.q=xq.value;var pos=xq.selectionStart;render();var n2=$("xq");if(n2){n2.focus();try{n2.setSelectionRange(pos,pos)}catch(e){}}}}}}
/* One frame for every sheet (not PIN sheets): the title stays at the top, the content scrolls inside
   the sheet, and the button row stays at the bottom. Works on whatever the sheet already contains. */
function sheetFrame(el){
  if(!el||el.classList.contains("pinlock"))return;
  var kids=[].slice.call(el.children),head=[],foot=[],mid=[],i=0,k;
  while(i<kids.length&&/\b(grab|shx|sht)\b/.test(kids[i].className)){head.push(kids[i]);i++}
  var j=kids.length-1;
  while(j>=i&&(/\b(sgb|tda|bar|two)\b/.test(kids[j].className)||(kids[j].tagName==="BUTTON"&&/\b(btn|btnw|b2)\b/.test(kids[j].className)))){foot.unshift(kids[j]);j--}
  for(k=i;k<=j;k++)mid.push(kids[k]);
  if(!mid.length)return;
  var body=document.createElement("div");body.className="shb";
  mid.forEach(function(n){body.appendChild(n)});
  el.appendChild(body);
  foot.forEach(function(n){el.appendChild(n)});
}
var SLOCK=false;/* Diagnostics and the log are hidden: five quick taps on About open them (not shown in Settings). */
var ABT={n:0,t:0};function aboutTap(){var now=Date.now();ABT.n=(now-ABT.t<3000)?ABT.n+1:1;ABT.t=now;
 if(ABT.n>=5){ABT.n=0;sheet('<div class="grab"></div><div class="sht">'+esc(t("wcDiagH"))+'</div>'+(typeof wcDiagHTML==="function"?wcDiagHTML():"")+(typeof diagLogHTML==="function"?diagLogHTML():""));return}
 aboutSheet()}
function sheet(h,lock,keepY){SLOCK=!!lock;$("sheet").classList.remove("tall","smallsh","netsh");$("sheet").classList.toggle("pinlock",!!lock);if(!H.sheet){H.sheet=true;hPush()}if(!lock&&h.indexOf("data-sx")<0)h='<button class="ib shx" data-sx="1" aria-label="back">'+ic("back",20)+'</button>'+h;$("sheet").innerHTML=h;if(!lock)sheetFrame($("sheet"));$("sheet").scrollTop=keepY||0;document.body.classList.add("noscroll");$("sheet").classList.add("on");$("sbg").classList.add("on");tzSheetFlag(true)}
function closeSheet(){SLOCK=false;stopCam();if(typeof aiStop==="function")aiStop();if(H.sheet&&!H.pop){H.sheet=false;hBack()}$("sheet").classList.remove("on");$("sbg").classList.remove("on");document.body.classList.remove("noscroll");$("sheet").innerHTML="";tzSheetFlag(false)}

function tokSheet(){var h='<div class="grab"></div><div class="sht">'+esc(t("coin"))+'</div>'+tokens().map(function(k){return '<button class="opt" data-tok="'+k.id+'"><span class="ci'+(notListed(k)?' unv':'')+'">'+(k.img?'<img src="'+k.img+'" alt="">':'<b>'+esc(k.sym.slice(0,1))+'</b>')+'</span><div class="m"><b>'+esc(k.name)+'</b><small>'+esc(money(k.bal,k.sym))+'</small></div>'+(S.snd.tok===k.id?'<span class="tick">'+ic("check",20,2.4)+'</span>':"")+'</button>'}).join("");sheet(h)}
/* small picker: three tabs in a thin strip, opened beside the row that was tapped (no sheet) */
function anchorPick(anchor,opts,cur,cb){
  var old=document.querySelector(".apick");if(old)old.remove();
  var box=document.createElement("div");box.className="apick";box.setAttribute("role","group");
  box.innerHTML=opts.map(function(o){return '<button type="button" class="apick-o'+(cur===o[0]?" on":"")+'" data-ap="'+o[0]+'" aria-pressed="'+(cur===o[0])+'">'+esc(o[1])+'</button>'}).join("");
  document.body.appendChild(box);
  var r=anchor.getBoundingClientRect(),w=box.offsetWidth;
  box.style.left=Math.max(8,Math.min(r.right-w,window.innerWidth-w-8))+"px";
  box.style.top=(r.bottom+window.scrollY+6)+"px";
  function close(){box.remove();document.removeEventListener("click",outside,true)}
  function outside(e){if(!box.contains(e.target))close()}
  box.addEventListener("click",function(e){var b=e.target.closest("[data-ap]");if(!b)return;close();cb(b.getAttribute("data-ap"))});
  setTimeout(function(){document.addEventListener("click",outside,true)},0);
}
function choose(title,opts,cur,cb){sheet('<div class="grab"></div><div class="sht">'+esc(title)+'</div>'+opts.map(function(o){return '<button class="opt" data-ch="'+o[0]+'"><div class="m"><b>'+esc(o[1])+'</b></div>'+(cur===o[0]?'<span class="tick">'+ic("check",20,2.4)+'</span>':"")+'</button>'}).join(""));[].forEach.call(document.querySelectorAll("#sheet [data-ch]"),function(b){b.onclick=function(){cb(b.getAttribute("data-ch"));closeSheet();render()}})}
document.addEventListener("click",function(e){var el=e.target.closest("[data-netman],[data-ntog],[data-wsheet],[data-wsw],[data-wren],[data-wnew2],[data-wimp2],[data-pinsheet],[data-pinsw2],[data-words],[data-fix],[data-rdismiss],[data-brwback],[data-brwgo],[data-brwopen],[data-brwtab],[data-brwhome],[data-brwconn],[data-brwsites],[data-brwpin],[data-pintoggle],[data-siteoff],[data-hc],[data-hq],[data-bk],[data-notif],[data-tool],[data-csv],[data-addtok],[data-mantok],[data-fourth],[data-speed],[data-tx],[data-s12],[data-chpin],[data-fp],[data-alock],[data-about],[data-help],[data-cur],[data-rtok],[data-rcvtok],[data-ai],[data-sx],[data-rshare],[data-wnew],[data-wimp],[data-tab],[data-go],[data-net],[data-pick],[data-copy],[data-share],[data-hide],[data-flt],[data-scan],[data-paste],[data-pickc],[data-contacts],[data-max],[data-cont],[data-tokpick],[data-tok],[data-pinsw],[data-t12],[data-lock],[data-lang],[data-thm],#sbg");if(!el)return;var d=el.dataset;
 if(el.id==="sbg"){if(SLOCK)return;return closeSheet()}
 if(d.help){helpSheet();return}
 if(d.ai){if(typeof aiOpen==="function")aiOpen();else helpSheet();return}
 if(d.wsheet){wSheet();return}
 if(d.wsw){wSwitch(d.wsw);return}
 if(d.wren){wRename(d.wren);return}
 if(d.wnew2){closeSheet();wAdd("new");return}
 if(d.wimp2){closeSheet();wAdd("imp");return}
 if(d.pinsheet){pinSheet();return}
 if(d.pinsw2){var on2=raw("tz_pinsend","1")!=="0";rawSet("tz_pinsend",on2?"0":"1");pinSheet();return}
 if(d.words){wordsSheet();return}
 if(d.fix){var f=d.fix;if(f==="t12")t12();else if(f==="bk")bkSheet();else if(f==="pin"){rawSet("tz_pinsend","1");render()}else if(f==="fp")toggleFp();else if(f==="alock")choose(t("alock"),[["1","1 "+t("min")],["2","2 "+t("min")],["5","5 "+t("min")]],String(amin()),function(v){lss("xt_am",+v)});return}
 if(d.hc){hcOpen(d.hc);return}
 if(d.hq){S.hopen=S.hopen===+d.hq?0:+d.hq;render();return}
 if(d.brwback){brwBack();return} if(d.brwhome){brwHome();return}
 if(d.brwgo){var u=prompt(t("brwPh"),brwState().url||"");if(u)brwOpen(u);return}
 if(d.brwopen){brwOpen(BRW_SHORTCUTS[+d.brwopen].url);return}
 if(d.brwpin){brwPinSheet();return}
 if(d.pintoggle!==undefined&&d.pintoggle!==""){if(!brwPinToggle(+d.pintoggle))toast(t("brwPinsNote"));brwPinSheet();return}
 if(d.brwsites){sitesSheet();return}
 if(d.siteoff){siteDrop(d.siteoff);toast(t("sitesOff"));sitesSheet();return}
 if(d.brwconn){var hu=brwState().url?brwHost(brwState().url):"";signSheet({domain:hu,action:"connect"},function(ok){if(ok){S.brwConn=hu;try{siteAdd(hu,N().name)}catch(e){};toast(t("brwConnected")+" "+hu);render()}});return}
 if(d.brwtab){var bu=brwState().url;if(bu)try{window.open(bu,"_blank","noopener")}catch(e){} return}
 if(d.rdismiss){rawSet("tz_ready_"+S.net,"1");render();return} if(d.bk){bkSheet();return}
 if(d.notif){notifToggle();return}
 if(d.tool){tool(d.tool);return}
 if(d.csv){csv();return}
 if(d.addtok){if(N().kind==="bitcoin"){toast(t("btcNoTokens"));return}if(N().kind==="tron"){addTronTokenSheet();return}if(N().kind==="solana"){solAddSheet();return}addTokSheet();return}
 if(d.mantok){if(N().kind==="bitcoin"){toast(t("btcNoTokens"));return}manageTokSheet(N().kind==="solana"?"solana":N().kind==="tron"?"tron":"bsc");return}
 if(d.fourth){fourth();return}
 if(d.speed){speedUp(d.speed);return}
 if(d.tx){if(N().kind==="solana"){window.open(solTxUrl(d.tx),"_blank","noopener");return}if(txSheet(d.tx))return;var ex=NetworkRegistry.explorerOf(S.net);if(ex)window.open(ex+"/tx/"+d.tx,"_blank","noopener");return}
 if(d.s12){show12();return}
 if(d.chpin){changePin();return}
 if(d.fp){toggleFp();return}
 if(d.alock){choose(t("alock"),[["1","1 "+t("min")],["2","2 "+t("min")],["5","5 "+t("min")],["15","15 "+t("min")]],String(amin()),function(v){lss("xt_am",+v)});return}
 if(d.about){aboutTap();return}
 if(d.rtok){REQ.tok=d.rtok;render();return}
 if(d.rcvtok){RCV.tok=d.rcvtok;render();return}
 if(d.sx){closeSheet();return}
 if(d.rshare){var k=tokens().find(function(x){return x.id===REQ.tok})||tokens()[0];var msg=t("reqMsg").replace("%a",(REQ.amt?REQ.amt+" ":"")+k.sym+" ("+N().name+")")+" "+S.addr+(REQ.amt?"\n"+reqURI():"");if(navigator.share)navigator.share({text:msg}).catch(function(){});else{copyText(msg)}return}
 if(d.wnew){createFlow();return}
 if(d.wimp){importFlow();return}
 if(d.tab){closeSheet();if(S.tab==="send")readSend();S.tab=d.tab;S.setSub="";render();window.scrollTo(0,0);return}
 if(d.go){if(N().kind==="bitcoin"){if(d.go==="recv"){btcRecvSheet();return}if(d.go==="send"){btcSendSheet();return}}if(N().kind==="tron"){if(d.go==="recv"){tronRecvSheet();return}if(d.go==="send"){tronSendSheet("native");return}}if(N().kind==="solana"&&(d.go==="recv")){tzSolRecv("SOL");return}if(d.go==="send"&&solGo())return;S.tab=d.go;render();window.scrollTo(0,0);if(d.go==="send")estFee();return}
 if(d.net)return netSheet();
 if(d.netman)return netSheet(true);
 if(d.ntog){if(netToggle(d.ntog))netSheet(true);else toast(S.lang==="hi"?"यह अभी चुना हुआ नेटवर्क है। पहले कोई दूसरा नेटवर्क चुनें, फिर इसे बंद करें।":"This is the network you are using. Switch to another first, then turn this one off.");return}
  if(d.pick){lss("v2view","");S.net=d.pick;lss("v2net",S.net);if(!NETS[S.net].kind){lss("v2net_evm",S.net)}else if(["send","recv","req"].indexOf(S.tab)>=0){S.tab="home"}netReset();S.snd.tok="native";closeSheet();render();load();return}
 if(d.copy){if(solCurAddr())copyText(solCurAddr());return}
 if(d.share){var sa=solCurAddr();if(!sa)return;if(navigator.share)navigator.share({text:sa}).catch(function(){});else{copyText(sa)}return}
 if(d.hide){S.hide=!S.hide;lss("hide",S.hide);render();return}
 if(d.flt){S.flt=d.flt;render();return}
 if(d.scan){if(S.tab==="send")readSend();scan();return}
 if(d.paste){(navigator.clipboard&&navigator.clipboard.readText?navigator.clipboard.readText():Promise.reject()).then(function(x){var m=String(x).match(/0x[0-9a-fA-F]{40}/);if(m){S.snd.to=m[0];$("sTo").value=m[0]}}).catch(function(){});return}
 if(d.contacts){readSend();contactsSheet();return}
 if(d.pickc){readSend();S.snd.to=d.pickc;closeSheet();render();return}
 if(d.cur){readSend();if(S.snd.cur==="inr"){S.snd.cur="tok"}else{S.snd.cur="inr";var a0=parseFloat(S.snd.amt);S.snd.rs=a0>0?String(Math.round(a0*S.inr*100)/100):""}render();return}
 if(d.max){readSend();var k=curTok(),mx;if(k.raw!=null){var mw=k.id==="native"?k.raw-(S.snd.feeW!=null?S.snd.feeW*12n/10n:0n):k.raw;if(mw<0n)mw=0n;S.snd.amt=ethers.formatUnits(mw,tokDec(k.dec)).replace(/\.0$/,"");mx=parseFloat(S.snd.amt)}else{mx=k.id==="native"?Math.max(0,(k.bal||0)-(S.snd.fee||0)*1.2):(k.bal||0);S.snd.amt=String(Math.floor(mx*1e6)/1e6)}if(S.snd.cur==="inr"&&rsOK())S.snd.rs=String(Math.floor(mx*S.inr*100)/100);render();return}
 if(d.cont){openConfirm();return}
 if(d.tokpick){if(solGo())return;readSend();tokSheet();return}
 if(d.tok){S.snd.tok=d.tok;closeSheet();render();estFee();return}
 if(d.pinsw){var on=raw("tz_pinsend","1")!=="0";rawSet("tz_pinsend",on?"0":"1");render();return}
 if(d.t12){t12();return}
 if(d.lock){try{CPW.lock();sessionStorage.removeItem("v2_unl");sessionStorage.removeItem("v2_act")}catch(_){}closeSheet();lockScreen();return}
 if(d.lang){anchorPick(el,[["en","English"],["hi","हिंदी"]],S.lang,function(v){S.lang=v;lss("lang",v);theme()});return}
 if(d.thm){anchorPick(el,[["auto",t("auto")],["light",t("light")],["dark",t("dark")]],raw("tz_theme","")||"auto",function(v){rawSet("tz_theme",v==="auto"?null:v);theme()});return}});
async function boot(){theme();
 try{if(window.CPW&&CPW.has()){S.addr=CPW.address();S.mode="inapp"}}catch(e){}
 try{if(S.addr){var cb=ls("v2_bal_"+S.net+"_"+S.addr.toLowerCase(),null);if(cb&&cb.bal!=null)S.bal=cb.bal}}catch(e){}
 try{if(S.mode==="inapp")wList()}catch(e){}
 restoreSession();var unl=false;try{unl=CPW.unlocked()===true}catch(e){}if(!unl){try{sessionStorage.removeItem("v2_unl");sessionStorage.removeItem("v2_act")}catch(e){}}
 /* WalletConnect starts with the app, a moment after the first screen, so that a dApp request can reach the wallet
    without opening the dApps screen first. It loads in the background; the app does not wait for it. */
 setTimeout(function(){try{wcStart()}catch(e){}},1500);
 if(S.mode==="inapp"&&!unl){lockScreen();setInterval(function(){if(CPW.unlocked())load()},30000);return}
 render();load();setInterval(load,30000);setInterval(function(){if(alarms().length){S.mkt=0;loadMk().then(function(){tzFetch("/api/price").then(function(r){return r.json()}).then(function(pj){if(pj&&pj.inr>0)S.inr=pj.inr;if(pj&&pj.usd>0)S.usd=pj.usd;checkAlarms()}).catch(checkAlarms)})}},60000)}
window.addEventListener("pageshow",function(){theme()});
/* Android top bar: after every render, push the title, badge and picture (the bar script loads before render exists, so it cannot wrap it itself) */
(function(){var r=window.render;if(typeof r==="function"){window.render=function(){var x=r.apply(this,arguments);try{if(window.tzTopBarPush)window.tzTopBarPush()}catch(e){}return x};if(window.tzLog)tzLog("top bar: render hook on")}
/* which offline cache this page is served from: shows whether a new version (not an old cache) is running */
try{if(window.caches)caches.keys().then(function(k){if(window.tzLog)tzLog("cache: "+(k.filter(function(n){return /^tazvera/.test(n)}).join(", ")||"none"))}).catch(function(){})}catch(e){}})();
boot();


function swapScreenHTML(){return '<main class="tz-swap-screen">'+(typeof SwapPanel!=="undefined"?SwapPanel.panelHTML():"")+'</main>'}
