/* Tazvera wallet · app/js/features/all-networks.js · MIT License
   "All networks" on the home screen: every mainnet's native balance and its EVM tokens, with one total in the user's currency.
   The current network does not change: send, receive and activity keep using it. Each network is read on its own, with stateless
   calls. A token counts in the total only when it is on the verified built-in list (matched by address) and has a price.
   Solana, Bitcoin and Tron tokens come in a later step. */
var ALLV={loading:false,rows:null,t:0};
function allOn(){return ls("v2view","")==="all"}
/* mainnets only: test networks and the beta-gated ones are left out */
function allKeys(){return Object.keys(NETS).filter(function(k){var n=NETS[k];return !n.beta&&!n.test})}
function allPost(url,body){return fetch(url,{method:"POST",headers:{"content-type":"application/json"},body:JSON.stringify(body),signal:AbortSignal.timeout(15000)}).then(function(r){if(!r.ok)throw new Error("http "+r.status);return r.json()})}
/* the native balance of one network, in coins. Throws when it cannot be read; the caller shows a retry for that row only. */
function allReadOne(k){
  var n=NETS[k];
  if(n.kind==="tron")return tronAddrNow().then(function(a){if(!a)throw new Error("no address");return allPost("/api/tron",{action:"balance",address:a})}).then(function(j){var v=Number(j.sun);if(!isFinite(v))throw new Error("bad");return v/1e6});
  if(n.kind==="bitcoin")return btcAddrNow().then(function(a){if(!a)throw new Error("no address");return allPost("/api/bitcoin",{address:a})}).then(function(j){var v=Number(j.sats);if(!isFinite(v))throw new Error("bad");return v/1e8});
  if(n.kind==="solana"){var a=S.addr?(function(){try{return localStorage.getItem(solKey(S.addr))||""}catch(e){return ""}})():"";if(!a)return Promise.reject(new Error("no address"));return solApi("getBalance",[a]).then(function(r){var lp=r&&r.value;if(typeof lp!=="number"||!isFinite(lp))throw new Error("bad");return lp/1e9})}
  if(!S.addr||!n.rpc)return Promise.reject(new Error("no address"));
  return rpc(n.rpc,"eth_getBalance",[S.addr,"latest"]).then(function(h){return Number(BigInt(h))/1e18});
}
/* the price of a coin id, or null when there is none */
function allPriceOf(id){var m=id&&S.mk&&S.mk[id];var p=m&&m[curC()];return p>0?p:null}
/* USD (or INR) price of a network's native coin, or null */
function allPx(k){var sym=NETS[k]&&NETS[k].sym;return allPriceOf(sym&&(NATIVE_PRICE_ID[sym]||TOKEN_PRICE_ID[sym]))}
/* a token's price: only for a verified built-in token, looked up by its listed symbol; everything else has no price */
function allPxTok(tok){return tok&&tok.trusted?allPriceOf(TOKEN_PRICE_ID[tok.symbol]):null}
/* the EVM tokens of one network that show in this view: listed and built-in shown tokens (trusted), then the user's own (not trusted); one per address */
function allEvmTokens(k){
  var n=NETS[k];var cid=n.chainId;
  var listed=(EXTRA_TOKEN_LIST[cid]||[]).map(function(x){return{addr:x.address,symbol:x.symbol,decimals:x.decimals,trusted:true}});
  var built=(typeof shownBuiltins==="function"?shownBuiltins(cid):[]).map(function(x){return{addr:x.address,symbol:x.symbol,decimals:x.decimals,trusted:true}});
  var own=ls("customTokens",[]);if(!Array.isArray(own))own=[];
  var mine=own.filter(function(x){return x&&x.net===k&&/^0x[0-9a-fA-F]{40}$/.test(x.addr||"")}).map(function(x){return{addr:x.addr,symbol:String(x.symbol||"TOKEN"),decimals:x.decimals,trusted:false}});
  var seen={};
  return listed.concat(built,mine).filter(function(x){var a=String(x.addr||"").toLowerCase();if(!/^0x[0-9a-f]{40}$/.test(a)||seen[a]||typeof x.decimals!=="number")return false;seen[a]=1;return true});
}
/* the balance of one token of an EVM network: balanceOf(address), scaled by its decimals */
function allReadToken(k,tok){
  var d="0x70a08231"+S.addr.slice(2).toLowerCase().padStart(64,"0");
  return rpc(NETS[k].rpc,"eth_call",[{to:tok.addr,data:d},"latest"]).then(function(r){if(!r||r==="0x")throw new Error("none");return Number(BigInt(r))/Math.pow(10,tok.decimals)});
}
/* every token of one EVM network, with its balance or its own error */
function allTokenRows(k){
  if(NETS[k].kind||!S.addr||!NETS[k].rpc)return Promise.resolve([]);
  return Promise.all(allEvmTokens(k).map(function(tok){return allReadToken(k,tok).then(function(v){return Object.assign({},tok,{bal:v,err:false})},function(){return Object.assign({},tok,{bal:null,err:true})})}));
}
/* the total: native coins and trusted tokens that have a balance and a price; null when none has both */
function allTotalOf(rows,pxOf){
  var sum=0,any=false;
  rows.forEach(function(r){
    var p=pxOf(r.k);if(r.bal!=null&&p!=null){sum+=r.bal*p;any=true}
    (r.tokens||[]).forEach(function(tok){var tp=allPxTok(tok);if(tok.bal!=null&&tp!=null){sum+=tok.bal*tp;any=true}});
  });
  return any?sum:null;
}
/* reads every mainnet once; a failed network or token does not stop the others */
function allLoad(){
  if(ALLV.loading)return;ALLV.loading=true;
  Promise.all(allKeys().map(function(k){
    var nat=allReadOne(k).then(function(v){return{bal:v,err:false}},function(){return{bal:null,err:true}});
    var tok=allTokenRows(k).catch(function(){return[]});
    return Promise.all([nat,tok]).then(function(p){return{k:k,bal:p[0].bal,err:p[0].err,tokens:p[1]}});
  })).then(function(rows){ALLV.rows=rows;ALLV.t=Date.now();ALLV.loading=false;if(allOn()&&typeof render==="function")render()});
}
/* a coin amount, rounded to 6 decimals, no trailing zeros (no exponent form in this range) */
function allFmt(v){return String(Math.round(Number(v)*1e6)/1e6)}
/* every native coin and token of every network in one list, highest value first; rows with no value go last */
function allAssets(rows){
  var out=[];
  rows.forEach(function(r){
    var n=NETS[r.k];
    out.push({k:r.k,net:n,sym:n.sym,name:n.name,bal:r.bal,err:!!r.err,px:allPx(r.k),img:netLogo(r.k)||"",native:true,unv:false});
    (r.tokens||[]).forEach(function(tok){
      out.push({k:r.k,net:n,sym:tok.symbol,name:tok.symbol,bal:tok.bal,err:!!tok.err,px:allPxTok(tok),img:tok.trusted?"app/assets/tokens/"+String(tok.addr).toLowerCase()+".png":"",unv:!tok.trusted});
    });
  });
  function val(x){return x.bal!=null&&x.px!=null?x.bal*x.px:null}
  out.sort(function(a,b){var va=val(a),vb=val(b);if(va==null||vb==null)return (va==null)-(vb==null);return vb-va});
  return out;
}
/* one row, built like the home token card: logo, name and network, amount and value; a small network badge on the logo */
function allRowHTML(x){
  var nl=x.native?'':netLogo(x.k);
  var logo=x.img?'<img src="'+esc(x.img)+'" alt="">':'<b style="font-size:13px">'+esc(String(x.sym||"").slice(0,1))+'</b>';
  var badge=nl?'<img src="'+esc(nl)+'" alt="" style="position:absolute;right:-4px;bottom:-4px;width:16px;height:16px;border-radius:50%">':'';
  var amt=x.bal==null?(x.err?'—':balSpin()):esc(allFmt(x.bal))+' '+esc(x.sym);
  var val=x.bal!=null&&x.px!=null?esc(money(x.bal*x.px)):'<small class="soln">—</small>';
  return '<div class="it"><span class="ci" style="position:relative">'+logo+badge+'</span><div class="m"><b>'+esc(x.name)+'</b><small>'+esc(x.native?x.sym:x.net.name)+(x.unv?' · '+esc(t("allUnv")):'')+'</small></div><div class="r"><b>'+amt+'</b><small>'+val+'</small></div></div>';
}
function allHomeHTML(){
  if(!ALLV.rows&&!ALLV.loading)allLoad();
  var rows=ALLV.rows||[];
  var tot=ALLV.rows?allTotalOf(rows,allPx):null;
  if(!S.addr)return '<div class="hero"><div class="lb">'+esc(t("allNet"))+'</div><small class="soln">'+esc(t("allNoWallet"))+'</small></div>';
  var retry=rows.some(function(r){return r.err})?' <button class="bretry" data-allreload="1">'+esc(S.lang==="hi"?"⟳ फिर कोशिश":"⟳ Retry")+'</button>':'';
  var body=ALLV.rows==null?balSpin():allAssets(rows).map(allRowHTML).join("");
  return '<div class="hero"><div class="lb">'+esc(t("allNet"))+'</div><div class="amt">'+(ALLV.rows==null?balSpin():(tot==null?'—':esc(money(tot))))+'</div><small class="soln">'+esc(t("allTap"))+'</small></div>'+
    '<div class="sec"><b>'+esc(t("allList"))+'</b>'+retry+'</div><div class="card">'+body+'</div>';
}
/* a tap on a network row: that network becomes the current one, the way the network sheet does it */
document.addEventListener("click",function(e){
  var el=e.target&&e.target.closest?e.target.closest("[data-allpick],[data-allreload]"):null;if(!el)return;
  if(el.getAttribute("data-allreload")!==null){ALLV.rows=null;allLoad();render();return}
  var k=el.getAttribute("data-allpick");if(!NETS[k])return;
  lss("v2view","");S.net=k;lss("v2net",k);if(!NETS[k].kind){lss("v2net_evm",k)}netReset();S.snd.tok="native";render();load();
});

if(typeof L!=="undefined"){
  Object.assign(L.en,{allNet:"Total, all networks",allTap:"Every network, combined.",allList:"Assets, all networks",allNoWallet:"Unlock the wallet to see all networks.",allUnv:"Not verified",allRowName:"All",allRowSub:"Total of every mainnet"});
  Object.assign(L.hi,{allNet:"कुल, सभी नेटवर्क",allTap:"सभी नेटवर्क मिलाकर।",allList:"सभी नेटवर्क के टोकन",allNoWallet:"सभी नेटवर्क देखने के लिए वॉलेट खोलें।",allUnv:"सत्यापित नहीं",allRowName:"सभी नेटवर्क",allRowSub:"सभी मेननेट का कुल"});
}
