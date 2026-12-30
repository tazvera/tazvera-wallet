function ksAddr(js){try{return String(JSON.parse(js).address||"").replace(/^0x/i,"").toLowerCase()}catch(e){return""}}
/* Tazvera wallet · 22-wallets-help-backup.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* ---------- PART 3: wallets, settings groups, checkup, help center, backup, tx status, notifications ---------- */
function wList(){var l=ls("v2_wallets",null);if(!Array.isArray(l)||!l.length){var ks=raw("cp3_inapp_keystore","");if(!ks)return[];var a="";try{a=CPW.address()}catch(e){}l=[{id:"w1",name:t("wallet"),ks:ks,addr:a}];lss("v2_wallets",l);rawSet("cp3_v2_active","w1")}return l}
function wActive(){var l=wList(),id=raw("cp3_v2_active","");var w=l.find(function(x){return x.id===id});if(!w&&l.length){w=l[0];rawSet("cp3_v2_active",w.id)}return w}
function wName(){var w=S.mode==="inapp"?wActive():null;return w?w.name:t("wallet")}
function wSave(l){lss("v2_wallets",l)}
function wSyncActive(){var l=wList(),w=wActive();if(!w)return;var ks=raw("cp3_inapp_keystore","");if(ks&&w.ks!==ks){w.ks=ks;try{w.addr=CPW.address()}catch(e){}wSave(l)}}
async function wSwitch(id){wSyncActive();var l=wList(),w=l.find(function(x){return x.id===id});if(!w)return;rawSet("cp3_inapp_keystore",w.ks);rawSet("cp3_v2_active",id);try{CPW.lock()}catch(e){}S.addr=CPW.address();netReset();closeSheet();render();load();toast(w.name)}
function wSheet(){var l=wList(),cur=wActive();var COL=["#4CF07A,#000000","#18923C,#4CF07A","#4CF07A,#000000","#0F3D20,#4CF07A","#4CF07A,#000000"];
 sheet('<div class="grab"></div><div class="sht">'+esc(t("wallets"))+'</div>'+(l.length>1?'<input id="wSrch" class="inp" type="search" autocomplete="off" spellcheck="false" placeholder="'+esc(t("searchW"))+'" style="margin:0 0 10px">':'')+'<div id="wList">'+l.map(function(w,i){var on=cur&&w.id===cur.id;
  return '<div class="wrow" data-addr="'+esc(String(w.addr).toLowerCase())+'">'+'<button data-wsw="'+w.id+'" class="wmain"><span class="av" style="width:36px;height:36px;border-radius:11px;font-size:13px;background:linear-gradient(135deg,'+COL[i%5]+');'+(on?'box-shadow:0 0 0 2px var(--bg),0 0 0 4px var(--green)':'')+'">'+avatarHTML(w.addr, w.name.slice(0,1).toUpperCase())+'</span>'+'<span class="m"><b>'+esc(w.name)+'</b><small>'+esc(sh(w.addr))+'</small></span>'+'</button>'+'<button class="wdots" data-wren="'+w.id+'" aria-label="'+esc(t("renameW"))+'">'+ic("dots",22,3.2)+'</button></div>'}).join("")+'</div>'+
 '<div class="two" style="margin:14px 0 0;grid-template-columns:1fr 1fr"><button class="b2 w" data-wnew2="1">'+ic("add",18)+esc(t("newW"))+'</button><button class="b2 w" data-wimp2="1">'+ic("key",18)+esc(t("impW"))+'</button></div>');
 /* search filters the wallets on screen by name or address; nothing is stored or sent */
 var sb=document.getElementById("wSrch");if(sb)sb.oninput=function(){var q=sb.value.trim().toLowerCase();document.querySelectorAll("#wList .opt").forEach(function(o){var txt=(o.textContent+" "+(o.getAttribute("data-addr")||"")).toLowerCase();o.style.display=(!q||txt.indexOf(q)>=0)?"":"none"})}}
function wRename(id){var l=wList(),w=l.find(function(x){return x.id===id});if(!w)return;sheet('<div class="grab"></div><div class="sht">'+esc(t("renameW"))+'</div>'+fld("wN",t("name"),"",w.name)+'<div class="two" style="margin:14px 0 0;grid-template-columns:1fr 1fr"><button class="b2 g" id="wS">'+esc(t("save"))+'</button>'+(l.length>1&&w.id!==(wActive()||{}).id?'<button class="b2 w" id="wD" style="color:var(--red)">'+esc(t("removeW"))+'</button>':'<span></span>')+'</div><div class="note2">'+esc(l.length>1?t("removeNote"):"")+'</div>');
 $("wS").onclick=function(){var n=$("wN").value.trim().slice(0,20);if(!n)return;w.name=n;wSave(l);closeSheet();render()};var d=$("wD");if(d)d.onclick=function(){askPin(t("pinT"),t("removeW"),async function(p,fail){try{await CPW.unlock(p)}catch(e){return fail(t("pinBad"))}
  function go(){wRemoveWallet(id);closeSheet();netReset();render();if(S.addr)load();setTimeout(wSheet,250)}
  if(bkDone(w.addr)){if(confirm(t("removeQ")))go();else closeSheet();return}
  var ok=false;sheet('<div class="grab"></div><div class="sht">'+esc(t("rmNoBkT"))+'</div><div class="sc bad">'+ic("warn",22)+'<div><small style="font-size:13.5px;font-weight:600">'+esc(t("rmNoBkS").replace("%w",w.name))+'</small></div></div><label class="tick" style="color:var(--tx)"><input type="checkbox" id="rmOk">'+esc(t("rmNoBkTick"))+'</label><div class="tda"><button class="btnw" data-sx="1">'+esc(t("cancel2"))+'</button><button class="btn" id="rmGo" disabled style="background:var(--red);color:#fff">'+esc(t("removeW"))+'</button></div>');
  $("rmOk").onchange=function(){ok=this.checked;$("rmGo").disabled=!ok};$("rmGo").onclick=function(){if(ok)go()}})}}
/* Remove one wallet from the device: its keystore, the active pointer and the biometric unlock if that was its key */
function wRemoveWallet(id){var l=wList(),gone=l.find(function(x){return x.id===id});if(!gone)return;var rest=l.filter(function(x){return x.id!==id});
 var bioIsThis=!!gone.ks&&ksAddr(raw("cp3_bio_ks",""))===ksAddr(gone.ks);
 if(rest.length){wSave(rest);if(bioIsThis)BIO.off();if(raw("cp3_v2_active","")===id){rawSet("cp3_inapp_keystore",rest[0].ks);rawSet("cp3_v2_active",rest[0].id);try{CPW.lock()}catch(e){}S.addr=CPW.address()}}
 else{try{CPW.remove()}catch(e){rawSet("cp3_inapp_keystore",null)}rawSet("cp3_v2_wallets",null);rawSet("cp3_v2_active",null);BIO.off();S.addr="";S.mode=""}}
function wAdd(kind){askPin(t("pinT"),t("samePin"),async function(pin,fail){try{await CPW.unlock(pin)}catch(e){return fail(t("pinBad"))}wSyncActive();var l=wList(),old=raw("cp3_inapp_keystore","");
 function fin(){var id="w"+Date.now();l.push({id:id,name:wNextName(l),ks:raw("cp3_inapp_keystore",""),addr:CPW.address()});wSave(l);rawSet("cp3_v2_active",id);S.addr=CPW.address();netReset()}
 if(kind==="new"){sheet('<div class="grab"></div><div class="pinw"><div class="pt">'+esc(t("making"))+'</div></div>',true);try{/* Nothing is saved yet: the new wallet is stored only after the 12 words are checked. */var nw=ethers.Wallet.createRandom(),nks=await TzKeystore.seal(nw,pin),nph=nw.mnemonic.phrase;closeSheet();wBackup(nph,async function(){rawSet("cp3_inapp_keystore",nks);await CPW.unlock(pin);fin()})}catch(e){rawSet("cp3_inapp_keystore",old);closeSheet();toast(String(e.message||e))}}
 else{sheet('<div class="grab"></div><div class="sht">'+esc(t("impT"))+'</div><div class="note2" style="text-align:left">'+esc(t("impS"))+'</div><div id="iPB2"></div><div style="margin-top:10px"><button class="btn" id="iG2">'+esc(t("cont"))+'</button></div>',true);
  var PBX2=PB.mount($("iPB2"));
  $("iG2").onclick=async function(){var r=PBX2.check();if(!r.ok)return;var ph=PBX2.words().join(" ");try{var a=ethers.Wallet.fromPhrase(ph).address;if(l.some(function(x){return String(x.addr).toLowerCase()===a.toLowerCase()})){$("iPB2").querySelector(".pb-msg").textContent=t("dup");return}}catch(e){return}PBX2.clear();sheet('<div class="grab"></div><div class="pinw"><div class="pt">'+esc(t("making"))+'</div></div>',true);try{await CPW.imp(ph,pin);ph=null;fin();bkMark(CPW.address());closeSheet();render();load()}catch(e){rawSet("cp3_inapp_keystore",old);closeSheet();toast(String(e.message||e))}}}})}
function wBackup(ph,onOk){var w=ph.split(" "),shown=false;function d(){sheet('<div class="grab"></div><div class="sht">'+esc(t("bkT"))+'</div><div class="sc warn">'+ic("warn",20)+'<div><small style="font-size:13px;font-weight:600">'+esc(t("bkW"))+'</small></div></div><div style="position:relative;margin-top:12px;display:grid;grid-template-columns:1fr 1fr;gap:8px">'+w.map(function(x,i){return '<div style="background:var(--bg);border-radius:12px;padding:10px 12px;font-size:15px;font-weight:600;display:flex;gap:8px"><i style="font-style:normal;color:var(--mu);width:18px">'+(i+1)+'</i><span class="w12s" style="'+(shown?'':'filter:blur(6px)')+'">'+esc(x)+'</span></div>'}).join("")+(shown?'':'<button id="wRev2" style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center"><b style="display:flex;align-items:center;gap:8px;background:#000000;color:#fff;padding:11px 18px;border-radius:14px;font-size:14px">'+ic("eye",18)+esc(t("reveal"))+'</b></button>')+'</div><label class="tick" style="margin-top:14px;color:var(--tx)"><input type="checkbox" id="wOk" style="accent-color:#4CF07A">'+esc(t("wrote"))+'</label><div style="margin-top:12px"><button class="btn" id="wDn" disabled>'+esc(t("doneB"))+'</button></div>',true);
 var r=$("wRev2");if(r)r.onclick=function(){shown=true;d();var mine=$("sheet").innerHTML;setTimeout(function(){if($("sheet").innerHTML===mine)closeSheet()},180000)};var c=$("wOk");c.onchange=function(){$("wDn").disabled=!(c.checked&&shown)};$("wDn").onclick=function(){if(this.disabled)return;var ww=w;w=null;ph=null;closeSheet();verifyScreen(ww,onOk)}}d()}
/* settings sub-sheets */
function pinSheet(){var pinOn=raw("tz_pinsend","1")!=="0";function r(icn,label,right,attr){return '<button class="srow" '+attr+'><b>'+esc(label)+'</b>'+right+'</button>'}var chev=ic("right",18);
 sheet('<div class="grab"></div><div class="sht">'+esc(t("pinFp"))+'</div><div class="card pinrows" style="margin:10px 0 0">'+r("lock",t("pinSend"),'<span class="sw'+(pinOn?" on":"")+'"></span>','data-pinsw2="1"')+(BIO.on()||raw("tz_prf_cap","")==="1"?r("shield",t("fp"),'<span class="sw'+(BIO.on()?" on":"")+'"></span>','data-fp="1"'):"")+r("key",t("chPin"),chev,'data-chpin="1"')+r("act",t("alock"),'<em>'+amin()+' '+esc(t("min"))+'</em>'+chev,'data-alock="1"')+r("lock",t("lockNow"),chev,'data-lock="1"')+'</div>')}
function wordsSheet(){sheet('<div class="grab"></div><div class="sht">'+esc(t("words12"))+'</div><div class="sc warn" style="margin-top:10px">'+ic("warn",20)+'<div><small style="font-size:13px;font-weight:600">'+esc(t("bkW"))+'</small></div></div><div class="card" style="margin:12px 0 0"><button class="srow" data-s12="1"><span class="si">'+ic("eye",19)+'</span><b>'+esc(t("show12"))+'</b>'+ic("right",18)+'</button><button class="srow" data-t12="1"><span class="si">'+ic("check",19)+'</span><b>'+esc(t("test12"))+'</b>'+ic("right",18)+'</button></div>')}
/* security checkup */
var TIPS_EN=["Tazvera never asks for your 12 words. Anyone who does is a scammer.","Check the first 6 and last 4 letters of an address before sending.","Never install 'support' apps that someone sends you.","Keep your 12 words on paper, not in photos or chats.","Send a small test amount first to a new address."];
var TIPS_HI=["Tazvera कभी आपके 12 शब्द नहीं माँगता। जो माँगे, वह ठग है।","भेजने से पहले पते के पहले 6 और आख़िरी 4 अक्षर मिलाइए।","कोई 'सपोर्ट' ऐप भेजे, तो कभी इंस्टॉल मत कीजिए।","12 शब्द काग़ज़ पर रखिए, फ़ोटो या चैट में नहीं।","नए पते पर पहले छोटी रकम भेजकर जाँचिए।"];
/* Fingerprint is a convenience, not a check: on phones without WebAuthn PRF support it only opens the
   screen and the key still needs the PIN, and on phones that do not have it at all the user cannot
   finish it. Either way a checkup that can never reach 100% is a nag, not a warning. It stays as a
   setting (Settings > PIN & fingerprint) and is no longer counted here. */
function checks(){var pin=raw("tz_pinsend","1")!=="0",bk=bkDone(S.addr),am=amin()<=5;
 return [{ok:!!S.addr,t:t("c1"),s:t("c1a")},{ok:bk,t:t("c2"),s:t("c2a"),fx:"t12"},{ok:pin,t:t("pinSend"),s:t("c3a"),fx:"pin"},{ok:am,t:t("alock"),s:amin()+" "+t("min"),fx:"alock"},{ok:wbkFileDone(S.addr),t:t("c5"),s:t("c5a"),fx:"bk"}]}
function chkHTML(){var c=checks(),n=c.filter(function(x){return x.ok}).length,pc=n/c.length*100;var tips=S.lang==="hi"?TIPS_HI:TIPS_EN,tip=tips[new Date().getDate()%tips.length];
 return '<div class="tb"><button class="ib" data-tab="set" aria-label="back">'+ic("back",20)+'</button><b>'+esc(t("chkT"))+'</b></div>'+
 '<div class="hero" style="display:flex;align-items:center;gap:16px"><div style="width:74px;height:74px;border-radius:50%;background:conic-gradient(#37DE64 0 '+pc+'%,rgba(255,255,255,.15) '+pc+'% 100%);display:flex;align-items:center;justify-content:center;flex-shrink:0"><span style="width:60px;height:60px;border-radius:50%;background:#262626;display:flex;align-items:center;justify-content:center;font-weight:700;font-size:20px">'+n+'/'+c.length+'</span></div><div><b style="font-size:17px">'+esc(n===c.length?t("allSafe"):t("almost"))+'</b><div class="lb" style="margin-top:4px">'+esc(n===c.length?t("allSafe2"):t(c.length-n===1?"fixN1":"fixN").replace("%n",c.length-n))+'</div></div></div>'+
 '<div class="card" style="margin-top:14px">'+c.map(function(x){return '<div class="it"><span class="ci" style="width:30px;height:30px;background:'+(x.ok?'var(--pill)':'#E7F6EE')+';color:'+(x.ok?'var(--green)':'var(--tx)')+'">'+ic(x.ok?"check":"warn",16,2.4)+'</span><div class="m"><b style="font-size:14.5px">'+esc(x.t)+'</b><small>'+esc(x.s)+'</small></div>'+(x.ok?'':'<button class="max" style="background:var(--green);color:var(--greenTx)" data-fix="'+x.fx+'">'+esc(t("fixIt"))+'</button>')+'</div>'}).join("")+'</div>'+
 '<div class="tip" style="background:var(--card);border:1px solid var(--line);border-radius:18px;padding:14px;margin:14px 20px 0;color:var(--tx)">'+ic("shield",22)+'<span><b>'+esc(t("tipDay"))+'</b><br>'+esc(tip)+'</span></div>'}
/* help center */
function helpHTML(){var q=(S.hq||"").toLowerCase();var qs=[1,2,3,4,5,6,7].filter(function(i){return !q||(t("q"+i)+" "+t("a"+i)).toLowerCase().indexOf(q)>=0});
 function card(attr,icn,a,b){return '<button class="tl" '+attr+' style="align-items:flex-start;text-align:left;padding:14px"><span>'+ic(icn,19)+'</span><b style="font-size:14px">'+esc(a)+'</b><small style="font-weight:500;color:var(--mu);font-size:12px">'+esc(b)+'</small></button>'}
 return '<div class="tb"><button class="ib" data-tab="set" aria-label="back">'+ic("back",20)+'</button><b>'+esc(t("helpC"))+'</b></div><div class="srch">'+ic("search",19)+'<input id="hq" value="'+esc(S.hq||"")+'" placeholder="'+esc(t("srchHelp"))+'" autocomplete="off" style="flex:1;border:0;outline:0;background:none;font:500 14.5px "General Sans",Mukta,system-ui,sans-serif;color:var(--tx)"></div>'+
 (q?'':(typeof quizCard==="function"?quizCard():'')+'<div class="grid6" style="grid-template-columns:1fr 1fr;margin-top:14px">'+card('data-hc="fb"',"help",t("fbT"),t("fbS"))+card('data-hc="tzt"',"drop",t("tztT"),t("tztS"))+card('data-hc="usdt"',"conv",t("scT"),t("scS"))+card('data-hc="legal"',"info",t("legT"),t("legS"))+'</div>')+
 '<div class="sec"><b>'+esc(t("faqT"))+'</b></div><div class="card">'+(qs.length?qs.map(function(i){var open=S.hopen===i;return '<button class="srow" data-hq="'+i+'" style="flex-wrap:wrap"><b>'+esc(t("q"+i))+'</b>'+ic(open?"chev":"right",18)+(open?'<div style="width:100%;font-size:13.5px;color:var(--mu);line-height:1.6;padding:6px 0 4px;font-weight:500">'+esc(t("a"+i))+'</div>':'')+'</button>'}).join(""):'<div class="empty">'+esc(t("nothing"))+'</div>')+'</div>'}
function hcOpen(k){if(k==="fb"){sheet('<div class="grab"></div><div class="sht">'+esc(t("fbT"))+'</div><div class="ans">'+esc(t("fbP"))+'</div><div style="margin-top:12px"><a class="btn" href="mailto:contact@tazvera.com?subject=Tazvera%20feedback" style="text-decoration:none">'+esc(t("fbMail"))+'</a><a class="btnw" href="https://t.me/TazveraApp" target="_blank" rel="noopener" style="text-decoration:none;color:var(--tx)">Telegram</a></div>');return}
 if(k==="tzt"){var a="0xc75149e5C95a41b0a4c9E3378D5fc6aAAc2CC5F0",v="0x4cC2d29b65E6a2cd788a144a81e5e99bd892dE73";sheet('<div class="grab"></div><div class="sht">'+esc(t("tztT"))+'</div>'+
 '<div class="it" style="padding:12px 0"><span class="ci"><img src="'+TZVLOGO+'" alt=""></span><div class="m"><b>Tazvera (TZV)</b><small>'+esc(t("tzvP"))+'</small></div></div><div class="kv" style="margin-top:0"><div><span>'+esc(t("network"))+'</span><b>Shardeum Mainnet</b></div><div><span>'+esc(t("supply"))+'</span><b>1,000,000,000</b></div><div><span>'+esc(t("contract"))+'</span><b style="color:var(--green)">'+esc(sh(v))+' ✓</b></div></div><div style="margin-top:10px;display:flex;gap:8px"><button class="b2 w" style="flex:1;height:44px" data-cpv="'+v+'">'+ic("copy",17)+esc(t("copy"))+'</button><a class="b2 w" style="flex:1;height:44px;text-decoration:none;color:var(--tx)" href="https://explorer.shardeum.org/token/'+v+'" target="_blank" rel="noopener">'+esc(t("view"))+' ↗</a></div>'+lockBox()+
 '<div class="it" style="padding:16px 0 8px"><span class="ci"><span class="av">T</span></span><div class="m"><b>Tazvera Test (TZT)</b><small>'+esc(t("tztP"))+'</small></div></div><div class="kv" style="margin-top:0"><div><span>'+esc(t("network"))+'</span><b>Shardeum Testnet</b></div><div><span>'+esc(t("value"))+'</span><b>'+esc(t("noVal"))+'</b></div></div><div class="note2" style="color:var(--tx);font-weight:600">'+esc(t("fakeWarn"))+'</div>');
 [].forEach.call(document.querySelectorAll("#sheet [data-cpv]"),function(b){b.onclick=function(){copyText(b.getAttribute("data-cpv"))}});return}
 if(k==="usdt"){sheet('<div class="grab"></div><div class="sht">'+esc(t("scT"))+'</div><div class="ans" style="font-size:14px">'+esc(t("scP1"))+'<br><br>'+esc(t("scP2"))+'<br><br>'+esc(t("scP3"))+'</div>');return}
 if(k==="legal"){sheet('<div class="grab"></div><div class="sht">'+esc(t("legT"))+'</div><div class="ans" style="font-size:14px">'+esc(t("legP"))+'</div><div style="margin-top:12px"><a class="btn" href="https://tazvera.com/privacy.html" target="_blank" rel="noopener" style="text-decoration:none">Privacy Policy</a><a class="btnw" href="https://tazvera.com/terms.html" target="_blank" rel="noopener" style="text-decoration:none;color:var(--tx)">Terms of Use</a></div>')}}
/* backup & restore */
var BK_KEYS=["cp3_contacts","cp3_customTokens","cp3_v2_alarms","cp3_lang","tz_theme","tz_sent_to","cp3_xt_am","tz_pinsend","cp3_v2_notif"],BK_SAFE=["cp3_contacts","cp3_customTokens","cp3_v2_alarms","cp3_lang","tz_theme","cp3_v2_notif"] /* restoring never changes PIN-on-send, auto-lock or the "already sent to" list */;
function bkSheet(){sheet('<div class="grab"></div><div class="sht">'+esc(t("bkupT"))+'</div><div class="ans" style="font-size:13.5px">'+esc(t("bkupP"))+'</div><div class="stk"><button class="btn" id="bE">'+ic("dl",19)+esc(t("bkupE"))+'</button><button class="btnw" id="bI">'+esc(t("bkupI"))+'</button><input type="file" id="bF" accept=".json,application/json" style="display:none"></div>'+(S.mode==="inapp"?'<button class="dz" id="bR">'+esc(t("rmW"))+'</button><div class="note2">'+esc(t("rmNote"))+'</div>':''));$("sheet").classList.add("smallsh");
 $("bE").onclick=function(){var o={app:"Tazvera",v:1,time:new Date().toISOString(),data:{}};BK_KEYS.forEach(function(k){var v=raw(k,null);if(v!=null)o.data[k]=v});var wl=ls("v2_wallets",[]);if(Array.isArray(wl))o.data.walletNames=wl.map(function(w){return{name:w.name,addr:w.addr}});
  var b=new Blob([JSON.stringify(o,null,1)],{type:"application/json"}),u=URL.createObjectURL(b),a=document.createElement("a");a.href=u;a.download="tazvera-backup.json";document.body.appendChild(a);a.click();setTimeout(function(){URL.revokeObjectURL(u);a.remove()},1000);toast(t("saved"))};
 $("bI").onclick=function(){$("bF").click()};$("bF").onchange=function(){var f=this.files&&this.files[0];if(!f)return;var r=new FileReader();r.onload=function(){var o;try{o=JSON.parse(r.result);if(!o||o.app!=="Tazvera"||!o.data)throw 0}catch(e){toast(t("badFile"));return}
  var safe=BK_KEYS.filter(function(k){return BK_SAFE.indexOf(k)>=0&&typeof o.data[k]==="string"});
  function apply(){safe.forEach(function(k){rawSet(k,o.data[k])});S.lang=ls("lang","en");theme();closeSheet();render();load();toast(t("restored"))}
  if(S.mode==="inapp")askPin(t("pinT"),t("bkupI"),async function(p,fail){try{await CPW.unlock(p)}catch(e){return fail(t("pinBad"))}apply()});else apply()};r.readAsText(f)};
 var rb=$("bR");if(rb)rb.onclick=function(){askPin(t("pinT"),t("rmW"),async function(p,fail){try{await CPW.unlock(p)}catch(e){return fail(t("pinBad"))}closeSheet();var cur0=wActive(),addr0=(cur0&&cur0.addr)||S.addr,nm0=(cur0&&cur0.name)||t("wallet");
  function doRm(){closeSheet();var cur=wActive();if(cur)wRemoveWallet(cur.id);netReset();render();if(S.addr)load()}
  if(bkDone(addr0)){if(confirm(t("rmQ")))doRm();return}
  setTimeout(function(){var ok=false;sheet('<div class="grab"></div><div class="sht">'+esc(t("rmNoBkT"))+'</div><div class="sc bad">'+ic("warn",22)+'<div><small style="font-size:13.5px;font-weight:600">'+esc(t("rmNoBkS").replace("%w",nm0))+'</small></div></div><label class="tick" style="color:var(--tx)"><input type="checkbox" id="rmOk">'+esc(t("rmNoBkTick"))+'</label><div class="tda"><button class="btnw" data-sx="1">'+esc(t("cancel2"))+'</button><button class="btn" id="rmGo" disabled style="background:var(--red);color:#fff">'+esc(t("rmW"))+'</button></div>');
   $("rmOk").onchange=function(){ok=this.checked;$("rmGo").disabled=!ok};$("rmGo").onclick=function(){if(ok)doRm()}},250)})}}
/* notifications */
function notifOn(){return raw("cp3_v2_notif","0")==="1"}
async function notifToggle(){if(notifOn()){rawSet("cp3_v2_notif","0");render();return}try{if(window.Notification){var p=Notification.permission==="granted"?"granted":await Notification.requestPermission();if(p!=="granted"){toast(t("notifNo"));return}}else{toast(t("notifNo"));return}}catch(e){toast(t("notifNo"));return}rawSet("cp3_v2_notif","1");render();toast(t("notifYes"))}
function notify(title,body){if(!notifOn())return;try{if(window.Notification&&Notification.permission==="granted")new Notification(title,{body:body})}catch(e){}}
/* tx status tracking */
function setTxSt(hash,st){var l=txsAll(),ch=false;l.forEach(function(x){if(x.hash&&x.hash.toLowerCase()===String(hash).toLowerCase()&&x.st!==st){x.st=st;ch=true}});if(ch)lss("txs",l)}
async function receipt(net,hash){var n=NETS[net];if(!n)return null;var urls=[n.rpc].concat(n.alt||[]);for(var u of urls){try{var r=await rpc(u,"eth_getTransactionReceipt",[hash]);if(!r)continue;return r.status==="0x1"?"ok":(r.status==="0x0"?"fail":null)}catch(e){}}return null}
async function txStatus(net,hash,time){var st=await receipt(net,hash);if(st)return st;var n=NETS[net];if(!n)return null;var urls=[n.rpc].concat(n.alt||[]),seenAny=false;for(var u of urls){try{var tx=await rpc(u,"eth_getTransactionByHash",[hash]);if(tx)return null;seenAny=true}catch(e){}}if(!seenAny)return null;return Date.now()-(time||0)>10*6e4?"dropped":null}
/* Activity row tap: a transaction sheet like MetaMask's. The app's record (amount, time, status) shows at once;
   the chain adds block, gas limit, gas used, gas price, fee and nonce when the node answers. */
function txSheet(hash){var n=N(),h=String(hash||"").toLowerCase();var x=txs().find(function(y){return y.hash&&y.hash.toLowerCase()===h});if(!x)return false;
 var inn=/in|receiv|faucet|get|claim/i.test(String(x.type||""))&&!/out|sent|send/i.test(String(x.type||""));
 var stTxt=x.st==="fail"||x.ok===false?"Failed":x.st==="pending"?"Pending":x.st==="dropped"?"Dropped":"Success";
 var dt=new Date(x.time||Date.now());var when=dt.toLocaleDateString("en-IN",{day:"numeric",month:"short",year:"numeric"})+" "+dt.toLocaleTimeString("en-IN",{hour:"2-digit",minute:"2-digit"});
 var exBase=NetworkRegistry.explorerOf(S.net);var ex=exBase?exBase+"/tx/"+x.hash:"";
 var kv=function(k,v){return '<div><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>'};
 sheet('<div class="grab"></div><div class="sht">Transaction</div>'
  +'<div class="note2">'+esc(n.name||"")+' · '+esc(stTxt)+'</div>'
  +'<div class="kv">'+kv("Amount",(inn?"+":"−")+money(parseFloat(x.amt),"")+" "+(x.symbol||""))+kv("Date",when)+'<div><span>Hash</span><b style="word-break:break-all;font-size:12px">'+esc(x.hash||"")+'</b></div></div>'
  +'<div id="txDet" class="kv">'+kv("Chain details","Loading…")+'</div>'
  +(ex?'<div style="margin-top:12px"><a class="b2 g" href="'+esc(ex)+'" target="_blank" rel="noopener" style="display:block;text-align:center;text-decoration:none">Open in explorer</a></div>':''));
 if(x.hash&&/^0x[0-9a-fA-F]{64}$/.test(x.hash))txChainDetail(n,x.hash);
 else{var b=$("txDet");if(b)b.innerHTML=kv("Chain details","Not an EVM transaction hash")}
 return true}
/* try the main RPC, then the backup RPCs: the first node that answers wins */
async function rpcAny(n,m,p){var l=[n.rpc].concat(n.alt||[]),e=null;for(var i=0;i<l.length;i++){try{return await rpc(l[i],m,p)}catch(x){e=x}}throw e||new Error("no rpc")}
async function txChainDetail(n,hash){var box=$("txDet");if(!box)return;var kv=function(k,v){return '<div><span>'+esc(k)+'</span><b>'+esc(v)+'</b></div>'};
 try{var tx=await rpcAny(n,"eth_getTransactionByHash",[hash]);var r=tx?await rpcAny(n,"eth_getTransactionReceipt",[hash]):null;
  var b=$("txDet");if(!b)return;
  if(!tx){b.innerHTML=kv("Chain","Not found on the node yet");return}
  var big=function(h){try{return BigInt(h||"0x0")}catch(e){return 0n}};
  var gp=big(r&&r.effectiveGasPrice||tx.gasPrice),used=r?big(r.gasUsed):null;
  var rows=[
   ["Status",r?(r.status==="0x1"?"Success":"Failed"):"Not mined yet"],
   ["Block",r&&r.blockNumber?String(parseInt(r.blockNumber,16)):"—"],
   ["Type",String(parseInt(tx.type||"0x0",16))],
   ["Nonce",String(parseInt(tx.nonce||"0x0",16))],
   ["Gas limit",big(tx.gas).toString()],
   ["Gas used",used!==null?used.toString():"—"],
   ["Gas price",(gp/1000000000n).toString()+" Gwei"],
   ["Fee",used!==null?ethers.formatUnits(used*gp,18)+" SHM":"—"],
   ["From",tx.from||"—"],
   ["To",tx.to||"—"]];
  b.innerHTML=rows.map(function(p){return kv(p[0],p[1])}).join("");
 }catch(e){var c=$("txDet");if(c)c.innerHTML=kv("Chain details","Not reachable right now. Try again in a moment.")}}
async function trackTx(hash,net,onStep){var t0=Date.now();while(Date.now()-t0<90000){var st=await receipt(net,hash);if(st){setTxSt(hash,st);if(st==="ok"&&typeof tzSound==="function")tzSound("ok");onStep&&onStep(st);return st}await new Promise(function(r){setTimeout(r,2500)})}onStep&&onStep("slow");return "slow"}
async function checkPending(){var l=txsAll().filter(function(x){return x.st==="pending"&&x.hash&&x.net&&x.net!=="bitcoin"&&x.net!=="tron"});for(var x of l){var st=await txStatus(x.net,x.hash,x.time);if(st)setTxSt(x.hash,st)}if(l.length&&(S.tab==="home"||S.tab==="act"))render()}
/* The speed-up price: at least 10% above the old price (the network needs that to replace it) and at least the current price x 1.3. */
function speedPrice(oldP,curP){var a=oldP*11n/10n+1n,b=curP*13n/10n;return a>b?a:b}
/* Speed up a pending transaction: the same transaction (same nonce, to, value, data, limit) with a higher price.
   The price is at least 10% above the old one and at least the current price x 1.3. Needs the PIN and a fresh approval. */
async function speedUp(hash){var x=txsAll().find(function(y){return y.hash&&y.hash.toLowerCase()===String(hash).toLowerCase()});if(!x||!NETS[x.net])return;var n=NETS[x.net];
 try{var tx=await rpc(n.rpc,"eth_getTransactionByHash",[hash]);if(!tx){setTxSt(hash,"dropped");render();toast(t("speedGone"));return}
  if(tx.blockNumber){await checkPending();render();return}
  var cur=BigInt(await rpc(n.rpc,"eth_gasPrice",[])),old=BigInt(tx.gasPrice);var gp=speedPrice(old,cur);var gl=BigInt(tx.gas);
  var p={net:x.net,from:tx.from,to:tx.to,value:tx.value,data:tx.input||"0x",nonce:tx.nonce,gasPrice:gp.toString(),gasLimit:gl.toString(),sym:n.sym};
  sheet('<div class="grab"></div><div class="sht">'+esc(t("speedUp"))+'</div><div class="note2">'+esc(n.name)+'</div><div class="kv"><div><span>'+esc(t("fee"))+'</span><b>'+esc(t("upTo"))+' ≈ '+esc(money(Number(gp*gl)/1e18,""))+' '+esc(n.sym)+'</b></div></div><div style="margin-top:12px"><button class="btn" id="spGo">'+esc(t("speedConfirm"))+'</button></div>');
  $("spGo").onclick=function(){closeSheet();pinPad(t("speedUp"),function(){speedSend(p)})};
 }catch(e){toast(t("nodeRefused").replace("%m",(e&&(e.shortMessage||e.message))||String(e)))}}
async function speedSend(p){var prov=window.tazveraProvider;var tx={from:p.from,to:p.to,value:p.value,data:p.data,nonce:p.nonce};
 try{CPW.approveTransaction(tx,{gasPrice:p.gasPrice,gasLimit:p.gasLimit});var hash=await prov.request({method:"eth_sendTransaction",params:[tx]});
  var list=txsAll();list.unshift({type:"out",amt:String(Number(BigInt(p.value))/1e18),symbol:p.sym,hash:hash||"",time:Date.now(),net:p.net||S.net,st:"pending"});lss("txs",list.slice(0,300));toast(t("speedSent"));render();load()}
 catch(e){toast(t("nodeRefused").replace("%m",(e&&(e.shortMessage||e.message))||String(e)))}}
function stepsHTML(stage,amtTxt,toName,hash){var n=N();var steps=[[t("st1"),1],[t("st2"),1],[t("st3"),stage==="wait"||stage==="slow"?2:1],[stage==="fail"?t("st4f"):t("st4"),stage==="ok"?1:stage==="fail"?4:0]];
 var head=stage==="ok"?'<div class="ok2">'+ic("check",38,2.6)+'</div><h3>'+esc(t("doneT"))+'</h3>':stage==="fail"?'<div class="ok2" style="background:var(--redSoft);color:var(--red)">'+ic("x",34,2.4)+'</div><h3>'+esc(t("failT"))+'</h3>':'<div class="ok2" style="background:#E7F6EE;color:var(--tx)">'+ic("act",34)+'</div><h3>'+esc(stage==="slow"?t("slowT"):t("confT"))+'</h3>';
 return '<div class="grab"></div><div class="done">'+head+'<p>'+esc(amtTxt)+(toName?' → '+esc(toName):'')+'</p></div><div style="margin:14px 6px 0">'+steps.map(function(s,i){var c=s[1]===1?'background:var(--green);color:#fff':s[1]===2?'background:#E7F6EE;color:var(--tx)':s[1]===4?'background:var(--redSoft);color:var(--red)':'background:var(--soft);color:var(--mu)';var line=i<3?'<span style="position:absolute;left:13px;top:30px;bottom:2px;width:2px;background:'+(s[1]===1?'var(--green)':'var(--line)')+'"></span>':'';return '<div style="display:flex;gap:14px;align-items:center;position:relative;padding-bottom:16px">'+line+'<span style="width:28px;height:28px;border-radius:50%;display:flex;align-items:center;justify-content:center;flex-shrink:0;'+c+'">'+ic(s[1]===2?"act":s[1]===4?"x":"check",15,2.4)+'</span><b style="font-size:14.5px">'+esc(s[0])+'</b></div>'}).join("")+'</div>'+
 '<div class="kv" style="margin-top:0"><div><span>'+esc(t("from"))+'</span><b>'+esc(wName()+" · "+sh(S.addr))+'</b></div><div><span>'+esc(t("fee"))+'</span><b>'+esc(feeTxt())+'</b></div></div>'+
 '<div style="margin-top:14px">'+(hash?'<a class="btnw" href="'+esc(NetworkRegistry.explorerOf(S.net)+'/tx/'+hash)+'" data-exurl="'+esc(NetworkRegistry.explorerOf(S.net)+'/tx/'+hash)+'" target="_blank" rel="noopener" style="text-decoration:none;color:var(--tx);margin:0 0 10px">'+esc(t("view"))+' ↗</a><div class="note2" style="word-break:break-all;font-size:11px">'+esc(NetworkRegistry.explorerOf(S.net)+'/tx/'+hash)+'</div>':'')+(stage==="wait"?'':'<button class="btn" id="dOk">'+esc(t("doneB"))+'</button>')+'</div>'}
/* rpc fallback */
var RPCB={"https://data-seed-prebsc-1-s1.bnbchain.org:8545":["https://bsc-testnet-rpc.publicnode.com"],"https://ethereum-sepolia-rpc.publicnode.com":["https://sepolia.drpc.org"],"https://bsc-rpc.publicnode.com":["https://bsc-dataseed.binance.org","https://binance.llamarpc.com"],"https://ethereum-rpc.publicnode.com":["https://eth.llamarpc.com","https://rpc.ankr.com/eth"]};


/* add TZV to MetaMask (desktop/browser wallets) */

/* TZV locks (verified lock contracts on Shardeum Mainnet) */
var TZV_LOCKS=[{k:"lkF",a:"0xCA3a736464F6E0D5Ab5d9675FE26B878e6A0eb08",d:"lkFd"},{k:"lkT",a:"0x9f1Da8bc7083E73F1CE93ea14AFe7f22Bbaf3C6B",d:"lkTd"},{k:"lkL",a:"0x4Cb4a91694B0CDdE83fe68EC34376f3AC1F1b790",d:"lkLd"}];
function lockBox(){return '<div style="margin-top:14px;padding:14px;border-radius:16px;background:var(--soft)"><b style="display:block;font-size:15px">🔒 '+esc(t("lkTitle"))+'</b><small style="display:block;color:var(--mu);font-size:12.5px;margin-top:2px;line-height:1.45">'+esc(t("lkSub"))+'</small>'+
 TZV_LOCKS.map(function(l){return '<a href="https://explorer.shardeum.org/address/'+l.a+'" target="_blank" rel="noopener" style="display:flex;align-items:center;gap:10px;margin-top:10px;text-decoration:none;color:var(--tx)"><div style="flex:1;min-width:0"><b style="display:block;font-size:13.5px">'+esc(t(l.k))+' · '+esc(t("lk15"))+'</b><small style="display:block;color:var(--mu);font-size:12px;line-height:1.4">'+esc(t(l.d))+'</small></div><span style="color:var(--green);font-weight:600;font-size:13px;white-space:nowrap">'+esc(t("view"))+' ↗</span></a>'}).join("")+'</div>'}

/* the next free "Wallet N" name */
function wNextName(l){var base=S.lang==="hi"?"वॉलेट":"Wallet",i=(l||[]).length+1;while((l||[]).some(function(x){return x.name===base+" "+i}))i++;return base+" "+i}

/* explorer link: open it from the click itself, so a WebView that ignores target=_blank still opens it */
document.addEventListener("click",function(e){var a=e.target.closest&&e.target.closest("a[data-exurl]");if(!a)return;e.preventDefault();try{window.open(a.getAttribute("data-exurl"),"_blank","noopener")}catch(err){location.href=a.getAttribute("data-exurl")}});
