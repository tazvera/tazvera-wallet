/* Tazvera wallet · 25-settings.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* PIN and strong-lock rows show on every device. They are live only for a Tazvera wallet made in this app;
   on a device without one, the row says so and explains what to do, instead of disappearing. */
Object.assign(L.en,{pinNeedW:"Create a Tazvera wallet first. The PIN and password protect that wallet."});
Object.assign(L.hi,{pinNeedW:"पहले Tazvera वॉलेट बनाइए। PIN और पासवर्ड उसी वॉलेट पर लगते हैं।"});
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-needw]");if(b)toast(t("pinNeedW"))});
Object.assign(L.en,{setAlertsT:"Alerts",setSecurityT:"Security"});
Object.assign(L.hi,{setAlertsT:"अलर्ट",setSecurityT:"सुरक्षा"});
/* the sub-pages of Settings (Alerts, Security) are the same page, one level down; S.setSub says which */
document.addEventListener("click",function(e){var b=e.target.closest&&e.target.closest("[data-setsub]");if(!b)return;S.setSub=b.getAttribute("data-setsub")||"";render();window.scrollTo(0,0)});
/* ---------- SETTINGS ---------- */
function setHTML(){var th=raw("tz_theme","");var thL=th==="dark"?t("dark"):th==="light"?t("light"):t("auto");var c=checks(),n=c.filter(function(x){return x.ok}).length;
 function r(icn,label,right,attr){return '<button class="srow" '+attr+'><span class="si">'+ic(icn,20)+'</span><b>'+esc(label)+'</b>'+right+'</button>'}
 function grp(title,rows){return '<div class="day">'+esc(title)+'</div><div class="setrows">'+rows+'</div>'}
 var chev=ic("right",18),nw=S.mode==="inapp"?wList().length:0;
 /* Four groups, in this order: General, Security and privacy, Transactions and assets, More.
    Each row is the same button as before (same attribute, same action); only the grouping changed. */
 var gen=r("globe",t("network"),'<em>'+esc(N().name)+'</em>'+chev,'data-netman="1"')+r("lang",t("lang"),'<em>'+(S.lang==="hi"?"हिंदी":"English")+'</em>'+chev,'data-lang="1"')+r("theme",t("theme"),'<em>'+esc(thL)+'</em>'+chev,'data-thm="1"')+r("bell",t("setAlertsT"),chev,'data-setsub="alerts"');
 var sec=r("lock",t("dkNavT"),'<em class="wrap" style="color:var(--mu)">'+esc(dkStatus())+'</em>'+chev,'data-dk="1"')+r("shield",t("chkT"),'<em style="color:'+(n===c.length?'var(--green)':'var(--tx)')+';font-weight:600">'+n+'/'+c.length+'</em>'+chev,'data-tab="chk"')+(S.mode==="inapp"?r("pin",t("pinFp"),chev,'data-pinsheet="1"')+r("key",t("slT"),'<em>'+esc(passOn()?t("slOn"):t("slOff"))+'</em>'+chev,'data-slock="1"')+r("words",t("words12"),chev,'data-words="1"'):r("pin",t("pinFp"),'<em>'+esc(t("pinNeedW"))+'</em>'+chev,'data-needw="1"')+r("words",t("slT"),'<em>'+esc(t("pinNeedW"))+'</em>'+chev,'data-needw="1"'));
 var tx=r("conv",t("curT"),'<em>'+(curC()==="usd"?"$ USD":"₹ INR")+'</em>'+chev,'data-curset="1"');
 var more=r("backup",t("bkupT"),chev,'data-bk="1"')+r("life",t("helpC"),chev,'data-tab="helpc"')+r("tzmark",t("aboutT"),'<em>'+esc(APP_VERSION)+'</em>'+chev,'data-about="1"');
 return '<div class="tb"><button class="ib" '+(S.setSub?'data-setsub=""':'data-tab="home"')+' aria-label="back">'+ic("back",20)+'</button><b>'+esc(S.setSub==="alerts"?t("setAlertsT"):S.setSub==="sec"?t("setSecurityT"):t("set"))+'</b></div><button class="wc" '+'data-wsheet="1"'+'><span class="av">'+avatarHTML(S.addr, String(wName()).charAt(0))+'</span><div style="flex:1"><b>'+esc(wName())+'</b><small>'+esc(sh(S.addr))+(nw>1?" · "+nw+" "+esc(t("wallets")).toLowerCase():"")+'</small></div>'+ic("right",18)+'</button>'+
 (S.setSub==="alerts"?grp(t("setAlertsT"),r("bell",t("notif"),'<span class="sw'+(notifOn()?" on":"")+'"></span>','data-notif="1"')+r("sound",t("sndT"),'<span class="sw'+(sndOn()?" on":"")+'"></span>','data-sndsw="1"')+r("pulse",t("vibT"),'<span class="sw'+(vibOn()?" on":"")+'"></span>','data-vibsw="1"')):S.setSub==="sec"?grp(t("setSecurityT"),sec):grp(t("grpGen"),gen+r("shield",t("setSecurityT"),chev,'data-setsub="sec"')+tx)+grp(t("grpMore"),r("addrbook",t("tBook"),chev,'data-tool="book"')+more))+'<div class="ver">Tazvera · '+esc(t("verN"))+' '+esc(APP_VERSION)+'</div>'}
function t12(){sheet('<div class="grab"></div><div class="sht">'+esc(t("t12T"))+'</div><div class="note2" style="text-align:left">'+esc(t("t12P"))+'</div><textarea class="w12" id="w12" autocomplete="off" autocapitalize="off" spellcheck="false"></textarea><div class="err" id="w12r" style="margin:8px 2px 0"></div><div style="margin-top:10px"><button class="btn" id="w12b">'+esc(t("check"))+'</button></div>');
 $("w12b").onclick=function(){var ta=$("w12"),r=$("w12r"),ph=ta.value.trim().toLowerCase().replace(/\s+/g," ");ta.value="";try{var a=ethers.Wallet.fromPhrase(ph).address;if(a.toLowerCase()===S.addr.toLowerCase()){r.style.color="var(--green)";r.textContent=t("t12ok");lss("backup_ok",1);bkMark(S.addr)}else{r.style.color="var(--red)";r.textContent=t("t12no")}}catch(e){r.style.color="var(--red)";r.textContent=t("t12bad")}}}
