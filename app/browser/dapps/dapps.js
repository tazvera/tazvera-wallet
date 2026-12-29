/* Tazvera wallet · dApps discovery · MIT */
"use strict";
/* Network slots for the dApp catalogue.
   LIVE: networks whose dApps are shown now.
   PLANNED: networks reserved for later, one at a time. They are not shown and no dApp may use them yet. */
var DAPP_NETWORKS_LIVE={bsc:true,ethereum:true,shardeum:true,polygon:true,arbitrum:true,base:true,optimism:true,avalanche:true,robinhood:true};
var DAPP_NETWORKS_PLANNED=[];
var TAZVERA_DAPPS=[],TAZVERA_DAPPS_READY=false,TAZVERA_DAPPS_LOADING=false,TAZVERA_DAPPS_ERROR="";
function dappsLoad(){
 if(TAZVERA_DAPPS_READY||TAZVERA_DAPPS_LOADING)return;TAZVERA_DAPPS_LOADING=true;
 /* The catalogue ships as a script (catalog.js), so it loads with the rest of the app; fetch is the fallback. */
 var fromScript=typeof TAZVERA_CATALOG!=="undefined"?Promise.resolve(TAZVERA_CATALOG):null;
 (fromScript||tzFetch("/app/browser/dapps/catalog.json",{cache:"no-cache"}).then(function(r){if(!r.ok)throw Error("catalog unavailable");return r.json()})).then(function(data){
  if(!data||data.schemaVersion!==1||!Array.isArray(data.items))throw Error("invalid catalogue");
  TAZVERA_DAPPS_ERROR="";
  /* Networks the catalogue may use. To add a network later: add it to DAPP_NETWORKS_LIVE below (its chain must already exist in NetworkRegistry) and add its dApps to catalog.json. */
  var allowed=DAPP_NETWORKS_LIVE;
  TAZVERA_DAPPS=data.items.filter(function(x){return x&&x.domainVerified===true&&typeof x.id==="string"&&typeof x.name==="string"&&typeof x.description==="string"&&/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(x.domain||"")&&Array.isArray(x.networks)&&x.networks.length>0&&x.networks.every(function(n){return !!allowed[n]})&&x.icon&&typeof x.icon.mark==="string"&&x.icon.mark.length<=2});
  if(!TAZVERA_DAPPS.length)TAZVERA_DAPPS_ERROR="no usable entries";
  TAZVERA_DAPPS_READY=true;if(S.tab==="dapps")render();
 }).catch(function(e){TAZVERA_DAPPS=[];TAZVERA_DAPPS_ERROR=String(e&&e.message||e||"load failed");TAZVERA_DAPPS_READY=true;if(S.tab==="dapps")render()}).finally(function(){TAZVERA_DAPPS_LOADING=false});
}
function dappChainKeys(){return ["all"].concat(NetworkRegistry.all().filter(function(n){return !n.test&&!n.beta&&n.kind!=="solana"&&n.kind!=="bitcoin"&&n.kind!=="tron"}).map(function(n){return n.key}))}
function dappSelectedChain(){var v=ls("dappSelectedChain","all");return dappChainKeys().indexOf(v)>=0?v:"all"}
function dappChainName(v){return v==="bsc"?"BNB Smart Chain":v==="shardeum"?"Shardeum":"All"}
function dappLoadErrorHTML(){var why=String(TAZVERA_DAPPS_ERROR||"").replace(/[<>&]/g,"");return '<div class="tz-dapp-empty"><p>dApps could not load.</p><p class="tz-dapp-why" style="font-size:12px;opacity:.7;word-break:break-word">Reason: '+(why||"unknown")+' · code '+(typeof TAZVERA_CATALOG!=="undefined"?"script-ok":"script-missing")+' · items '+(TAZVERA_DAPPS?TAZVERA_DAPPS.length:0)+'</p>'+tzButtonHTML("Try again",{variant:"secondary",id:"tzDappsRetry"})+'</div>'}
function dappsRetry(){TAZVERA_DAPPS_READY=false;TAZVERA_DAPPS_ERROR="";dappsLoad();render()}
function dappChainCount(v){return TAZVERA_DAPPS.filter(function(x){return v==="all"||x.networks.indexOf(v)>=0}).length}
/* network names and icons. The button shows only the icon; the list shows icon + name + count. */
function chainName(v){var r=v==="all"?null:NetworkRegistry.resolve(v);return v==="all"?"All networks":(r&&r.name)||v}
/* Chain logos, in this order: a file in logos/chains/ (if one is added), then the default (Shardeum: app/img/shm.png;
   BNB Smart Chain: CoinGecko's BNB icon). If neither loads, the circle shows the chain's first letter (B, S). */
var CHAIN_LOGO={},CHAIN_TRY={};
function chainLogoSources(v){return v==="bsc"?["app/browser/layout/logos/chains/bnb-chain.png"]:["app/browser/layout/logos/chains/shardeum.png",SHMLOGO]}
function chainLogoCheck(v){
 if(CHAIN_LOGO[v])return;CHAIN_LOGO[v]="checking";
 var list=chainLogoSources(v),i=0;
 (function next(){
  if(i>=list.length){CHAIN_LOGO[v]="missing";
   /* try again later (at most 3 times): a first failed load should not hide the logo for the whole session */
   CHAIN_TRY[v]=(CHAIN_TRY[v]||0)+1;if(CHAIN_TRY[v]<=3)setTimeout(function(){if(CHAIN_LOGO[v]==="missing")CHAIN_LOGO[v]=undefined;if(typeof render==="function")render()},2000*CHAIN_TRY[v]);return}
  var u=list[i++],im=new Image();
  im.onload=function(){CHAIN_LOGO[v]=u;if(typeof render==="function")render()};
  im.onerror=next;
  im.src=u;
 })();
}
function chainIcon(v,size){
 var px='width:'+size+'px;height:'+size+'px';
 if(v==="all")return '<span class="tz-chain-ico tz-chain-all" style="'+px+';font-size:12px" aria-hidden="true">All</span>';
 var u=netLogo(v);
 if(u)return '<span class="tz-chain-ico" style="'+px+';background-image:url('+u+')" aria-hidden="true"></span>';
 return '<span class="tz-chain-ico tz-chain-letter" style="'+px+';font-size:'+Math.round(size*0.5)+'px" aria-hidden="true">'+esc(chainName(v).charAt(0))+'</span>';
}
function dappChainPicker(){
 if(!S.dappChainPickerOpen)return "";var selected=dappSelectedChain();
 return '<div class="tz-chain-pop" role="listbox" aria-label="Choose network"><div class="tz-chain-title">'+esc(chainName(selected))+'</div>'+
  dappChainKeys().map(function(v){return '<button type="button" role="option" class="tz-chain-opt" data-chain-select="'+v+'" aria-selected="'+(selected===v?'true':'false')+'">'+chainIcon(v,20)+'<span class="tz-chain-name">'+esc(chainName(v))+'</span></button>'}).join("")+'</div>';
}
var DAPP_CATEGORY={pancake:"DEX",oneinch:"DEX",uniswap:"DEX",sushi:"DEX",curve:"DEX",thena:"DEX",quickswap:"DEX",camelot:"DEX",aero:"DEX",lfj:"DEX",venus:"Lending",aave:"Lending",nfts2me:"NFT","shardeum-dashboard":"Staking",sikka:"Launchpad",bscscan:"Explorer"};
var DAPP_CATS=["All","DEX","Lending","NFT","Launchpad","Staking","Explorer","Bridge"];
function dappCatRow(cats,cur){return '<div class="tz-cat-row" role="group" aria-label="Category">'+cats.map(function(c){return '<button type="button" class="tz-cat'+(cur===c?' on':'')+'" data-cat="'+c+'" aria-pressed="'+(cur===c?'true':'false')+'">'+c+'</button>'}).join("")+'</div>'}
function dappNetworkLabel(x){return x.networks.map(function(n){return n==="bsc"?"BNB Smart Chain":n==="ethereum"?"Ethereum":"Shardeum"}).join(" · ")}
function dappIcon(x,kind){
 var shm=x.id==="shardeum-dashboard";
 var col=x.icon&&/^#[0-9a-f]{6}$/i.test(x.icon.color||"")?' style="background:'+x.icon.color+'"':"";
 var file=shm?"/app/browser/layout/logos/chains/shardeum.png":typeof x.iconFile==="string"&&/^app\/browser\/layout\/logos\/[a-z0-9._-]+\.(?:png|svg)$/i.test(x.iconFile)?"/"+x.iconFile:"";
 var bleed=x.icon&&x.icon.bleed===true?" bleed":"";
 return '<span class="tz-dapp-mark '+(kind||"")+bleed+'"'+col+' aria-hidden="true"><span class="tz-dapp-fallback">'+esc((x.icon&&x.icon.mark)||x.name.slice(0,1))+'</span>'+(file?'<img class="tz-dapp-logo" src="'+esc(file)+'" alt="" draggable="false" loading="lazy">':"")+'</span>';
}
function dappDomainStatus(x){return x.domainVerified===true?"":'<small class="tz-domain-unverified">Domain not verified</small>'}
/* Directory row: one line per dApp inside a single list card, the way app stores list apps. */
function dappRow(x){
 return '<button type="button" class="tz-dapp-row" data-dapp-open="'+esc(x.id)+'" aria-label="Open '+esc(x.name)+'">'+dappIcon(x)+'<span class="tz-row-text"><b>'+esc(x.name)+'</b><small>'+esc(x.description)+'</small></span><span class="tz-row-go" aria-hidden="true">›</span></button>';
}
function dappTile(x){
 var cat=DAPP_CATEGORY[x.id];
 return '<button type="button" class="tz-dapp-tile" data-dapp-open="'+esc(x.id)+'" aria-label="Open '+esc(x.name)+'"><span class="tz-tile-head">'+dappIcon(x)+'<span class="tz-tile-name"><b>'+esc(x.name)+'</b><code>'+esc(x.domain)+'</code></span></span><small class="tz-tile-desc">'+esc(x.description)+'</small><span class="tz-tile-tags"><span class="tz-tag tz-tag-chain">'+esc(dappNetworkLabel(x))+'</span>'+(DAPP_CATS.indexOf(cat)>0?'<span class="tz-tag">'+esc(cat)+'</span>':'')+'</span>'+dappDomainStatus(x)+'</button>';
}
function dappQuick(x){
 return '<button type="button" class="tz-quick-item" data-dapp-open="'+esc(x.id)+'" aria-label="Open '+esc(x.name)+'">'+dappIcon(x)+'<span class="tz-quick-text"><b>'+esc(x.name)+'</b><small>'+esc(dappNetworkLabel(x))+'</small></span></button>';
}
function dappPopular(x){return '<button type="button" class="tz-popular-item" data-dapp-open="'+esc(x.id)+'" aria-label="Open '+esc(x.name)+'">'+dappIcon(x,"popular")+'<span>'+esc(x.name)+'</span></button>'}
function dappBookmark(x){
 return '<button type="button" class="tz-bookmark" data-dapp-open="'+esc(x.id)+'" aria-label="Open '+esc(x.name)+'">'+dappIcon(x,"bookmark-icon")+'<span>'+esc(x.name)+'</span></button>';
}
function dappFeatured(x){
 return '<article class="tz-dapp-feature" aria-label="Featured dApp"><div class="tz-dapp-feature-top"><span class="tz-featured-label">Featured</span><span class="tz-tag tz-tag-chain">'+esc(dappNetworkLabel(x))+'</span></div>'+
  '<div class="tz-dapp-feature-main"><span class="tz-hero-logo" aria-hidden="true"><i class="tz-ring tz-ring-out"></i><i class="tz-ring tz-ring-in"></i>'+dappIcon(x,"hero")+'</span>'+'<div class="tz-dapp-feature-copy"><h3>'+esc(x.name)+'</h3><p>'+esc(x.description)+'</p><code>'+esc(x.domain)+'</code></div></div>'+
  '<button type="button" class="tz-open-inert" data-dapp-open="'+esc(x.id)+'">Open</button></article>';
}
function dappIsAddress(v){var s=String(v||"").trim();return !!s&&!/\s/.test(s)&&(/^(https?:\/\/)/i.test(s)||/^[a-z0-9-]+(\.[a-z0-9-]+)+(?::\d{1,5})?(\/[^\s]*)?$/i.test(s))}
function dappAddressUrl(v){if(!dappIsAddress(v))return "";return brwClean(v)||""}
function dappOpenAddress(v){var u=dappAddressUrl(v);if(!u){toast("Enter a valid website address.");return}S.dappChainPickerOpen=false;brwLaunch(u)}
function dappOpenById(id){
 var x=TAZVERA_DAPPS.find(function(v){return v.id===id});
 if(!x||!/^[a-z0-9.-]+\.[a-z]{2,}$/i.test(x.domain||"")){toast("Invalid dApp URL.");return}
 S.dappChainPickerOpen=false;brwLaunch("https://"+x.domain);
}
/* The directory, grouped by category when "All" is shown: one labelled section per category, with its count. */
function dappDirectory(list,showHero,q,url,cat){
 if(!list.length)return TAZVERA_DAPPS_ERROR?dappLoadErrorHTML():'<p class="tz-dapp-empty">No dApps match your search or filter.</p>';
 if(q||url||cat!=="All"){
  var t=q?"Results":cat;
  return '<section class="tz-dapps-section" aria-label="'+esc(t)+'"><div class="tz-dapps-section-head"><h2>'+esc(t)+'</h2><span class="tz-count">'+list.length+'</span></div><div class="tz-dapp-list">'+list.map(dappRow).join("")+'</div></section>';
 }
 var groups=DAPP_CATS.slice(1).map(function(c){return {name:c,items:list.filter(function(x){return DAPP_CATEGORY[x.id]===c})}});
 var other=list.filter(function(x){return !DAPP_CATEGORY[x.id]});if(other.length)groups.push({name:"Other",items:other});
 return groups.filter(function(g){return g.items.length}).map(function(g){
  return '<section class="tz-dapps-section" aria-label="'+esc(g.name)+'"><div class="tz-dapps-section-head"><h2>'+esc(g.name)+'</h2><span class="tz-count">'+g.items.length+'</span></div><div class="tz-dapp-list">'+g.items.map(dappRow).join("")+'</div></section>';
 }).join("");
}
function dappsHTML(){
 wcStart();dappsLoad();var raw=String(S.dappQuery||"").trim(),q=raw.toLowerCase(),url=dappAddressUrl(raw),chain=dappSelectedChain();
 var catsAvail=["All"].concat(DAPP_CATS.slice(1).filter(function(c){return TAZVERA_DAPPS.some(function(x){return DAPP_CATEGORY[x.id]===c&&(chain==="all"||x.networks.indexOf(chain)>=0)})}));
 var cat=catsAvail.indexOf(S.dappCat)>=0?S.dappCat:"All";
 var items=TAZVERA_DAPPS.filter(function(x){return (chain==="all"||x.networks.indexOf(chain)>=0)&&(q||url||cat==="All"||DAPP_CATEGORY[x.id]===cat)&&(!q||url||[x.name,x.description,x.domain,dappNetworkLabel(x)].join(" ").toLowerCase().indexOf(q)>=0)});
 var showHero=!q&&!url&&cat==="All";
 var QUICK_IDS=["venus","oneinch","sikka","shardeum-dashboard"];
 var featured=showHero?(items.find(function(x){return x.id==="pancake"})||null):null;
 var quick=showHero?QUICK_IDS.map(function(id){return items.find(function(x){return x.id===id})}).filter(Boolean):[];
  /* the category sections list every dApp, as an app store does; the hero above is a highlight, not a filter */
 var popular=items;
  /* Popular: a plain row of round icons with names, no card around it (the way Trust Wallet's dApp browser lists its apps) */
 var pancake=items.find(function(x){return x.id==="pancake"});
 var swap=(showHero&&pancake&&(chain==="all"||pancake.networks.indexOf(chain)>=0)&&typeof SwapPanel!=="undefined")?SwapPanel.panelHTML():"";
 var hero=swap+(quick.length?'<section class="tz-popular" aria-label="Popular"><h2>Popular</h2><div class="tz-popular-row">'+quick.map(dappPopular).join("")+'</div></section>':'');
 var suggestion=url?'<button type="button" class="tz-address-suggestion" data-dapp-address="'+esc(url)+'"><span aria-hidden="true">↗</span><span><b>Open '+esc(url)+'</b><small>Open website in a new tab</small></span><span>Enter ↵</span></button>':"";
 var addrShort=S.addr?S.addr.slice(0,6)+"…"+S.addr.slice(-4):"";
 return '<main class="tz-dapps-shell"><header class="tz-dapps-header"><div class="tz-dapps-header-left"><button class="tz-dapps-back" type="button" data-tab="exp" aria-label="Back">'+tzIcon("back",22)+'</button><h1>dApps</h1></div><div class="tz-chain-wrap"><button class="tz-chain-trigger" type="button" data-chain-toggle="1" aria-haspopup="listbox" aria-expanded="'+(S.dappChainPickerOpen?'true':'false')+'" aria-label="'+esc(chainName(chain))+'">'+chainIcon(chain,24)+'</button>'+dappChainPicker()+'</div></header>'+
 '<form class="tz-dapps-search-wrap" id="tzDappSearchForm" autocomplete="off"><label class="tz-dapps-search"><span aria-hidden="true">⌕</span><input id="tzDappSearch" type="search" value="'+esc(raw)+'" placeholder="Search dApps or enter a website" autocomplete="off" spellcheck="false" aria-label="Search dApps or enter a website"></label>'+suggestion+'</form>'+
 ''+(q?'':dappCatRow(catsAvail,cat))+wcStatusHTML()+
 ''+hero+
 '<p class="tz-results-meta">'+items.length+' dApp'+(items.length===1?"":"s")+' · '+esc(chainName(chain))+'</p>'+dappDirectory(popular,showHero,q,url,cat)+'</main>';
}
document.addEventListener("keydown",function(e){if(e.key==="Escape"&&S.dappChainPickerOpen){S.dappChainPickerOpen=false;render()}});
document.addEventListener("click",function(e){
 if(S.dappChainPickerOpen&&!(e.target&&e.target.closest&&e.target.closest(".tz-chain-wrap"))){S.dappChainPickerOpen=false;render()}
 if(e.target&&e.target.closest&&e.target.closest("#tzDappsRetry")){dappsRetry();return}
 var t=e.target&&e.target.closest?e.target.closest("[data-chain-toggle],[data-chain-select],[data-dapp-open],[data-dapp-address],[data-dapp-copy],[data-cat]"):null;if(!t)return;
 if(t.hasAttribute("data-dapp-copy")){copyText(S.addr);return}
 if(t.hasAttribute("data-cat")){S.dappCat=t.getAttribute("data-cat");render();return}
 if(t.hasAttribute("data-chain-toggle")){S.dappChainPickerOpen=!S.dappChainPickerOpen;render();return}
 if(t.hasAttribute("data-chain-select")){lss("dappSelectedChain",t.getAttribute("data-chain-select"));S.dappChainPickerOpen=false;render();return}
 if(t.hasAttribute("data-dapp-open")){dappOpenById(t.getAttribute("data-dapp-open"));return}
 if(t.hasAttribute("data-dapp-address"))dappOpenAddress(t.getAttribute("data-dapp-address"));
});
document.addEventListener("submit",function(e){if(!e.target||e.target.id!=="tzDappSearchForm")return;e.preventDefault();var input=document.getElementById("tzDappSearch");if(input&&wcPair(input.value)){input.value="";return}if(input&&dappIsAddress(input.value))dappOpenAddress(input.value)});
document.addEventListener("input",function(e){
 if(!e.target||e.target.id!=="tzDappSearch")return;S.dappQuery=e.target.value;var pos=e.target.selectionStart;render();
 var next=document.getElementById("tzDappSearch");if(next){next.focus();try{next.setSelectionRange(pos,pos)}catch(ignore){}}
});
document.addEventListener("load",function(e){
 var img=e.target;if(!img||!img.classList||!img.classList.contains("tz-dapp-logo"))return;
 if(img.parentNode&&img.parentNode.classList)img.parentNode.classList.add("has-logo");
},true);
document.addEventListener("error",function(e){
 var img=e.target;if(!img||!img.classList||!img.classList.contains("tz-dapp-logo"))return;
 img.style.display="none";if(img.parentNode&&img.parentNode.classList)img.parentNode.classList.remove("has-logo");var fallback=img.parentNode&&img.parentNode.querySelector(".tz-dapp-fallback");if(fallback)fallback.style.opacity="1";
},true);
