/* Tazvera wallet · app/tokens/add-token.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Adding a token lives here on its own, so new token work never touches the rest of the app. */
function addTokSheet(){sheet('<div class="grab"></div><div class="sht">'+esc(t("addTok"))+'</div><div class="note2">'+esc(N().name)+'</div>'+fld("tA",t("tokAddr"),"0x…","")+'<div class="err" id="tE" style="margin:8px 2px 0"></div><div style="margin-top:10px"><button class="btn" id="tGo">'+esc(t("tokFind"))+'</button></div>');
 $("tGo").onclick=async function(){var a=$("tA").value.trim(),n=N();if(!/^0x[0-9a-fA-F]{40}$/.test(a)){$("tE").textContent=t("eAddr");return}$("tE").textContent=t("loading");
  try{var sr=await rpc(n.rpc,"eth_call",[{to:a,data:"0x95d89b41"},"latest"]);var dr=await rpc(n.rpc,"eth_call",[{to:a,data:"0x313ce567"},"latest"]);if(!sr||sr==="0x")throw 0;var sym="TOKEN";try{sym=ethers.AbiCoder.defaultAbiCoder().decode(["string"],sr)[0]}catch(e){try{sym=ethers.decodeBytes32String(sr.slice(0,66))}catch(_){}}sym=String(sym).replace(/[^\w.$-]/g,"").slice(0,12)||"TOKEN";var dec=readErc20Decimals(dr);if(dec===null){$("tE").textContent=t("tokNo");return}
   try{var bq=await rpc(n.rpc,"eth_call",[{to:a,data:"0x70a08231"+S.addr.slice(2).toLowerCase().padStart(64,"0")},"latest"]);if(readErc20Uint256(bq)===null)throw 0}catch(_){$("tE").textContent=t("tokNo");return}
   var SY=sym.toUpperCase(),offi=[n.sym,"TZV","TZT"].map(function(x){return String(x).toUpperCase()});if(offi.indexOf(SY)>=0){$("tE").textContent=t("tokFake").replace("%s",sym);return}var look=TokenTrust.lookalike(sym,a,n.chainId);if(look){$("tE").textContent=t("tokLook").replace("%s",look.symbol);return}
   var l=ls("customTokens",[]);if(!Array.isArray(l))l=[];var inList=[].concat(EXTRA_TOKEN_LIST[n.chainId]||[],EXTRA_UNVERIFIED_LIST[n.chainId]||[]).some(function(x){return String(x.address).toLowerCase()===a.toLowerCase()});if(inList||l.some(function(x){return String((x&&x.addr)||x).toLowerCase()===a.toLowerCase()&&(!x.net||x.net===S.net)})){$("tE").textContent=t("dup");return}var hid=((typeof EXTRA_UNVERIFIED_HIDDEN!=="undefined")&&EXTRA_UNVERIFIED_HIDDEN[n.chainId]||[]).some(function(x){return String(x.address).toLowerCase()===a.toLowerCase()});l.push({addr:a,symbol:sym,decimals:dec,net:S.net,time:Date.now(),unv:hid||undefined});lss("customTokens",l);closeSheet();toast(t("tokAdded")+": "+sym);load()}
  catch(e){$("tE").textContent=t("tokNo")}}}


/* Which tokens show on home, per network. Saved under tokShown[key]; the first 10 of a list show until the user changes it. */
function tokAddr(x){return String(x.address||x.mint||"").toLowerCase()}
function shownSet(key,list){var m=ls("tokShown",{});if(!m||typeof m!=="object"||!Array.isArray(m[key]))return list.slice(0,10).map(tokAddr);return m[key].map(function(a){return String(a).toLowerCase()})}
function shownBuiltins(chainId){var list=(typeof TOKEN_LIST!=="undefined"&&TOKEN_LIST[chainId])||[];var set=shownSet(chainId,list);return list.filter(function(x){return set.indexOf(tokAddr(x))>=0})}
function shownSolana(){var list=solAllTokens();var set=shownSet("solana",list);return list.filter(function(x){return set.indexOf(tokAddr(x))>=0})}
function setShownFor(key,list,addr,on){var m=ls("tokShown",{});if(!m||typeof m!=="object")m={};var cur=Array.isArray(m[key])?m[key].slice():shownSet(key,list);var a=String(addr).toLowerCase();cur=cur.filter(function(x){return String(x).toLowerCase()!==a});if(on)cur.push(a);m[key]=cur;lss("tokShown",m)}

/* Manage tokens: a row of network chips on top, then one line per token: logo, symbol and name, and an On/Off switch. */
var MT_KEY="bsc";
/* Networks shown in Manage tokens come from the NETS registry: mainnets only, and only where the app has a token list (EVM) or is Solana. */
var MT_LOGOS={ethereum:"app/browser/layout/logos/chains/ethereum.svg",solana:"app/browser/layout/logos/coins/solana.png"};
function mtNets(){return Object.keys(NETS).filter(function(k){var n=NETS[k];if(n.test||n.beta)return false;if(k==="solana"||k==="tron")return true;return !!(TOKEN_LIST&&TOKEN_LIST[n.chainId])}).map(function(k){return {key:k,name:NETS[k].name,logo:MT_LOGOS[k]||null,chainKey:k}})}
function mtRows(key){
  if(key==="solana"){var on=shownSolana().map(tokAddr);var all=solAllTokens();return all.map(function(x){return {addr:x.mint,sym:x.symbol,name:x.name,img:x.logo||"",on:on.indexOf(tokAddr(x))>=0,list:all}})}
  if(key==="tron"){var tl=(typeof TRON_BUILTIN!=="undefined"?TRON_BUILTIN:[]);var tsh=tronShownAddrs();return tl.map(function(x){return {addr:x.address,sym:x.symbol,name:x.name||"",img:x.cmcId?tronLogoUrl(x.cmcId):"",on:tsh.indexOf(tokAddr(x))>=0,list:tl,chain:"tron"}})}
  var ck=NETS[key].chainId;
  var list=(TOKEN_LIST&&TOKEN_LIST[ck])||[];var sh=shownBuiltins(ck).map(tokAddr);return sortByCap(list.map(function(x){return {addr:x.address,sym:x.symbol,name:x.name||"",img:"app/assets/tokens/"+tokAddr(x)+".png",on:sh.indexOf(tokAddr(x))>=0,list:list,chain:ck}}),capOfMt)
}
/* ALL: the rows of every network, one after another. Each row remembers its own network (mk) so a switch saves to the right place. */
function mtAllRows(){var out=[];mtNets().forEach(function(c){mtRows(c.key).forEach(function(r){r.mk=c.key;r.netLogo=c.logo||"";r.netChain=c.chainKey||c.key;out.push(r)})});return out}
function mtCur(){return MT_KEY==="all"?mtAllRows():mtRows(MT_KEY)}
/* the small round network icon shown next to a token's symbol in ALL */
function mtBadge(r){if(r.netLogo)return '<img src="'+esc(r.netLogo)+'" alt="" style="width:14px;height:14px;border-radius:50%;vertical-align:middle;margin-left:6px">';return '<span style="display:inline-flex;vertical-align:middle;margin-left:6px">'+chainIcon(r.netChain||"bsc",14)+'</span>'}
function mtLogo(img,sym){return img?'<img src="'+esc(img)+'" alt="" style="width:30px;height:30px;border-radius:50%;object-fit:cover">':'<span style="width:30px;height:30px;border-radius:50%;background:var(--soft);display:inline-flex;align-items:center;justify-content:center;font-weight:700;font-size:12px;color:var(--mu)">'+esc(String(sym).slice(0,1))+'</span>'}
/* market caps for ordering Manage tokens: /api/tokencap (free CoinGecko), one request per chain, each token asked once */
var MT_CAP={},MT_TRIED={},MT_PLAT={"0x38":1,"0x1":1,"0xa4b1":1};
function capOfMt(r){return MT_CAP[r.chain+":"+String(r.addr).toLowerCase()]||null}
function loadMtCaps(){
  Object.keys(MT_PLAT).forEach(function(ck){
    var list=(TOKEN_LIST&&TOKEN_LIST[ck])||[];
    var need=list.map(function(x){return String(x.address).toLowerCase()}).filter(function(a){return /^0x[0-9a-f]{40}$/.test(a)&&!MT_TRIED[ck+":"+a]});
    var batch=need.slice(0,100);if(!batch.length)return;
    batch.forEach(function(a){MT_TRIED[ck+":"+a]=1});
    fetch("/api/marketcap?chain="+encodeURIComponent(ck)+"&addresses="+encodeURIComponent(batch.join(",")),{cache:"no-store"}).then(function(r){return r.ok?r.json():null}).then(function(j){
      if(!j){batch.forEach(function(a){delete MT_TRIED[ck+":"+a]});return}
      Object.keys(j).forEach(function(a){MT_CAP[ck+":"+a]=j[a]});
      if(document.querySelector("#sheet [data-mtnet]"))manageTokSheet();
    }).catch(function(){batch.forEach(function(a){delete MT_TRIED[ck+":"+a]})});
  });
}
function manageTokSheet(pick){
  loadMtCaps();
  /* re-draws (a switch, or new market caps) keep the scroll position; a new network chip starts at the top */
  var keepY=(!pick&&$("sheet"))?$("sheet").scrollTop:0;
  if(pick)MT_KEY=pick;
  /* the network chips: ALL first, then every network from mtNets(). This line was lost in #508, so the sheet threw and never opened */
  var nets=[{key:"all",name:"ALL"}].concat(mtNets());
  var chips=nets.map(function(c){var sel=c.key===MT_KEY;
    var inner=c.key==="all"?"All":(c.logo?'<img src="'+esc(c.logo)+'" alt="" style="width:34px;height:34px;border-radius:50%">':chainIcon(c.chainKey||"bsc",34));
    return '<button type="button" data-mtnet="'+c.key+'" aria-label="'+esc(c.name)+'" aria-pressed="'+(sel?"true":"false")+'" style="display:inline-flex;align-items:center;justify-content:center;min-width:48px;height:48px;padding:0 6px;border-radius:10px;border:1.5px solid '+(sel?"#F06D0D":"transparent")+';background:'+(sel?"var(--pill)":"transparent")+';color:var(--tx);font-weight:600;font-size:16px;flex-shrink:0">'+inner+'</button>';
  }).join("");
  var rows=mtCur().map(function(r,i){return '<div style="display:flex;align-items:center;gap:12px;padding:10px 0">'+mtLogo(r.img,r.sym)+'<div style="flex:1;min-width:0"><div style="font-weight:700;font-size:15px;color:var(--tx)">'+esc(r.sym)+(MT_KEY==="all"?mtBadge(r):'')+'</div><div style="font-size:13px;color:var(--mu);white-space:nowrap;overflow:hidden;text-overflow:ellipsis">'+esc(r.name)+'</div></div><button type="button" role="switch" aria-checked="'+(r.on?"true":"false")+'" data-mttok="'+i+'" aria-label="'+esc(r.sym)+'" style="position:relative;width:36px;height:20px;border-radius:10px;border:0;background:'+(r.on?'rgba(240,109,13,.85)':'var(--line)')+';flex-shrink:0"><span style="position:absolute;top:2px;left:'+(r.on?"18px":"2px")+';width:16px;height:16px;border-radius:50%;background:#fff;transition:left .15s"></span></button></div>'}).join("");
  sheet('<div class="grab"></div><div class="sht">'+esc(t("manTok"))+'</div><div style="display:flex;gap:8px;overflow-x:auto;padding:12px 0 8px;margin:0 -4px">'+chips+'</div><div>'+(rows||'<div class="note2">'+esc(t("manTokNote"))+'</div>')+'</div><div class="note2" style="margin-top:10px">'+esc(t("manTokNote"))+'</div>'+(MT_KEY==="solana"?'<div style="margin-top:12px"><button class="btnw" id="solAddBtn">'+esc(t("solAddMintT"))+'</button></div>':'')+'',false,keepY);
  document.querySelectorAll("[data-mtnet]").forEach(function(b){b.onclick=function(){manageTokSheet(b.getAttribute("data-mtnet"))}});
  /* the Manage tokens sheet opens full screen */
  $("sheet").classList.add("tall");
  /* set the scroll position again now that the sheet is full height; before this it was clamped to the short layout and jumped */
  $("sheet").scrollTop=keepY;
  var rowsNow=mtCur();
  document.querySelectorAll("[data-mttok]").forEach(function(b){b.onclick=function(){var r=rowsNow[Number(b.getAttribute("data-mttok"))];if(!r)return;if((r.mk||MT_KEY)==="solana"){setShownFor("solana",solAllTokens(),r.addr,!r.on)}else if(r.chain==="tron"){tronSetShown(r.addr,!r.on)}else{setShownFor(r.chain,TOKEN_LIST[r.chain],r.addr,!r.on)}
      /* flip only this switch; the list is not redrawn, so the scroll position stays put */
      r.on=!r.on;b.setAttribute("aria-checked",r.on?"true":"false");b.style.background=r.on?"rgba(240,109,13,.85)":"var(--line)";
      var knob=b.querySelector("span");if(knob)knob.style.left=r.on?"18px":"2px";
      load();}});
  var sab=$("solAddBtn");if(sab)sab.onclick=solAddSheet;
}
function solAddSheet(){
  sheet('<div class="grab"></div><div class="sht">'+esc(t("solAddMintT"))+'</div>'+fld("solMintA",t("solMintIn"),"","")+'<div class="err" id="solMintE" style="margin:8px 2px 0"></div><div id="solMintR" class="note2" style="margin-top:8px"></div><div style="margin-top:10px"><button class="btn" id="solMintGo">'+esc(t("solMintFind"))+'</button></div>');
  $("solMintGo").onclick=async function(){
    var m=$("solMintA").value.trim(),e=$("solMintE"),r=$("solMintR");e.textContent="";r.textContent="";var old0=document.getElementById("solMintAdd");if(old0)old0.remove();
    if(!SolCustomMints.valid(m)){e.textContent=t("eAddr");return}
    if(solAllTokens().some(function(x){return x.mint===m})){e.textContent=t("solMintDup");return}
    e.textContent=t("loading");
    var info=await solMintInfo(m);
    if(info.status==="not_mint"){e.textContent=t("solMintNo");return}
    if(!info.ok){e.textContent=t("solMintErr");return}
    e.textContent="";
    /* one Add button at a time: a second Find replaces the first */
    var old=document.getElementById("solMintAdd");if(old)old.remove();
    /* not on a verified list: say so in the sheet, before the user can add it */
    r.innerHTML=esc(t("solMintFound").replace("%d",info.decimals))+'<div class="note2" style="margin-top:8px;color:var(--warn,#F5A623)">'+esc(t("solMintUnv"))+'</div>';
    var go=document.createElement("button");go.className="btn";go.id="solMintAdd";go.style.marginTop="10px";go.textContent=t("solMintAdd");$("solMintR").after(go);
    go.onclick=function(){SolCustomMints.add({mint:m,decimals:info.decimals});setShownFor("solana",solAllTokens(),m,true);closeSheet();toast(t("solMintAdded"));load();manageTokSheet("solana")};
  };
}

/* ---- wallet_watchAsset (EIP-747): a dApp asks to show a token in the wallet ----
   Adding a token to the list moves no money, so there is no PIN. The user sees the address and that Tazvera has
   not verified it, and must confirm. The symbol and decimals come from the chain, never from the dApp.
   Tokens are matched by address, never by symbol. */
function watchAssetParse(o){
  if(!o||o.type!=="ERC20")return {err:-32602,msg:"Unsupported token type"};
  var a=String((o.options&&o.options.address)||"");
  if(!/^0x[0-9a-fA-F]{40}$/.test(a))return {err:-32602,msg:"Invalid token address"};
  return {addr:a};
}
async function watchAssetFlow(args,ok,bad){
  var p=watchAssetParse(args&&args[0]);
  if(p.err)return bad(p.err,p.msg);
  var n=N(),sym,dec,sr,dr;
  try{
    sr=await rpc(n.rpc,"eth_call",[{to:p.addr,data:"0x95d89b41"},"latest"]);
    dr=await rpc(n.rpc,"eth_call",[{to:p.addr,data:"0x313ce567"},"latest"]);
    if(!sr||sr==="0x"||!dr||dr==="0x")throw 0;
    sym="TOKEN";try{sym=ethers.AbiCoder.defaultAbiCoder().decode(["string"],sr)[0]}catch(e){try{sym=ethers.decodeBytes32String(sr.slice(0,66))}catch(_){}}
    sym=String(sym).replace(/[^\w.$-]/g,"").slice(0,12)||"TOKEN";
    dec=readErc20Decimals(dr);if(dec===null)throw 0;
  }catch(e){return bad(-32602,"Not a token on this network")}
  var SY=sym.toUpperCase(),reserved=[n.sym,"TZV","TZT"].map(function(x){return String(x).toUpperCase()});
  if(reserved.indexOf(SY)>=0)return bad(-32602,"This symbol is reserved");
  var look=TokenTrust.lookalike(sym,p.addr,n.chainId);
  if(look)return bad(-32602,"Too similar to a known token");
  var known=[].concat(EXTRA_TOKEN_LIST[n.chainId]||[],EXTRA_UNVERIFIED_LIST[n.chainId]||[]).some(function(x){return String(x.address).toLowerCase()===p.addr.toLowerCase()});
  var l=ls("customTokens",[]);if(!Array.isArray(l))l=[];
  var have=l.some(function(x){return String((x&&x.addr)||x).toLowerCase()===p.addr.toLowerCase()&&(!x.net||x.net===S.net)});
  if(known||have)return ok(true);
  var note=t("waUnv");
  sheet(tzSheetHTML({title:t("waTitle"),note:note,body:[
    '<div class="kv"><div><span>'+tzEsc(t("waSym"))+'</span><b>'+tzEsc(sym)+'</b></div></div>',
    '<div class="kv" style="margin-top:8px"><div><span>'+tzEsc(t("waNet"))+'</span><b>'+tzEsc(n.name)+'</b></div></div>',
    '<div class="kv" style="margin-top:8px"><div><span>'+tzEsc(t("waAddr"))+'</span><b style="word-break:break-all">'+tzEsc(p.addr)+'</b></div></div>'
  ],actions:[
    '<button type="button" class="tz-btn tz-btn--primary" id="waOk">'+tzEsc(t("waAdd"))+'</button>',
    '<button type="button" class="tz-btn tz-btn--secondary" id="waNo">'+tzEsc(t("waCancel"))+'</button>'
  ]}));
  var yes=document.getElementById("waOk"),no=document.getElementById("waNo");
  if(no)no.onclick=function(){closeSheet();bad(4001,"User rejected the request")};
  if(yes)yes.onclick=function(){
    var cur=ls("customTokens",[]);if(!Array.isArray(cur))cur=[];
    cur.push({addr:p.addr,symbol:sym,decimals:dec,net:S.net,time:Date.now(),unv:true});
    lss("customTokens",cur);closeSheet();toast(t("tokAdded")+": "+sym);ok(true);
  };
}

Object.assign(L.en,{waTitle:"Add this token?",waUnv:"Tazvera has not verified this token. Check the address before you add it.",waSym:"Symbol",waNet:"Network",waAddr:"Address",waAdd:"Add token",waCancel:"Cancel"});
Object.assign(L.hi,{waTitle:"यह टोकन जोड़ें?",waUnv:"Tazvera ने इस टोकन की पुष्टि नहीं की है। जोड़ने से पहले पता जाँच लें।",waSym:"Symbol",waNet:"नेटवर्क",waAddr:"पता",waAdd:"टोकन जोड़ें",waCancel:"रद्द करें"});

Object.assign(L.en,{solMintUnv:"Tazvera has not verified this token. Check the mint address against the project's official source before you add it."});
Object.assign(L.hi,{solMintUnv:"Tazvera ने इस टोकन की पुष्टि नहीं की है। जोड़ने से पहले mint पते को प्रोजेक्ट के आधिकारिक स्रोत से मिलाएँ।"});
