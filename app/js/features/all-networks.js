/* Tazvera wallet · app/js/features/all-networks.js · MIT License
   "All networks" on the home screen: one list of the native balance on every mainnet, and one total in the user's currency.
   The current network does not change: send, receive and activity keep using it. Each row is read on its own, with no
   change to the current network's state. Tokens on each network come in a later step. */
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
/* USD (or INR) price of a network's coin, or null when there is none */
function allPx(k){var sym=NETS[k]&&NETS[k].sym;var id=sym&&(NATIVE_PRICE_ID[sym]||TOKEN_PRICE_ID[sym]);var m=id&&S.mk&&S.mk[id];var p=m&&m[curC()];return p>0?p:null}
/* the total of the rows that have a balance and a price; null when none has both */
function allTotalOf(rows,pxOf){var sum=0,any=false;rows.forEach(function(r){var p=pxOf(r.k);if(r.bal==null||p==null)return;sum+=r.bal*p;any=true});return any?sum:null}
/* reads every mainnet once; a failed network does not stop the others */
function allLoad(){
  if(ALLV.loading)return;ALLV.loading=true;
  Promise.all(allKeys().map(function(k){return allReadOne(k).then(function(v){return{k:k,bal:v,err:false}},function(){return{k:k,bal:null,err:true}})}))
  .then(function(rows){ALLV.rows=rows;ALLV.t=Date.now();ALLV.loading=false;if(allOn()&&typeof render==="function")render()});
}
/* a coin amount, rounded to 6 decimals, no trailing zeros (no exponent form in this range) */
function allFmt(v){return String(Math.round(Number(v)*1e6)/1e6)}
function allHomeHTML(){
  if(!ALLV.rows&&!ALLV.loading)allLoad();
  var rows=ALLV.rows||[];
  var tot=ALLV.rows?allTotalOf(rows,allPx):null;
  var list=rows.map(function(r){
    var n=NETS[r.k],p=allPx(r.k);
    var bal=r.bal==null?(r.err?'<button class="bretry" data-allreload="1">'+esc(S.lang==="hi"?"⟳ फिर कोशिश":"⟳ Retry")+'</button>':balSpin()):esc(allFmt(r.bal))+' '+esc(n.sym);
    var val=r.bal!=null&&p!=null?esc(money(r.bal*p)):'<small class="soln">—</small>';
    return '<button class="it" data-allpick="'+esc(r.k)+'" style="width:100%;text-align:left"><span class="ci">'+(netLogo(r.k)?'<img src="'+netLogo(r.k)+'" alt="">':'<b>'+esc(String(n.sym||"").slice(0,2))+'</b>')+'</span><div class="m"><b>'+esc(n.name)+'</b><small>'+esc(n.sym)+'</small></div><div style="text-align:right"><b>'+bal+'</b><div>'+val+'</div></div></button>';
  }).join("");
  if(!S.addr)return '<div class="hero"><div class="lb">'+esc(t("allNet"))+'</div><small class="soln">'+esc(t("allNoWallet"))+'</small></div>';
  return '<div class="hero"><div class="lb">'+esc(t("allNet"))+'</div><div class="amt">'+(ALLV.rows==null?balSpin():(tot==null?'—':esc(money(tot))))+'</div><small class="soln">'+esc(t("allTap"))+'</small></div>'+
    '<div class="sec"><b>'+esc(t("allList"))+'</b></div><div class="card">'+list+'</div>';
}
/* a tap on a network row: that network becomes the current one, the way the network sheet does it */
document.addEventListener("click",function(e){
  var el=e.target&&e.target.closest?e.target.closest("[data-allpick],[data-allreload]"):null;if(!el)return;
  if(el.getAttribute("data-allreload")!==null){ALLV.rows=null;allLoad();render();return}
  var k=el.getAttribute("data-allpick");if(!NETS[k])return;
  lss("v2view","");S.net=k;lss("v2net",k);if(!NETS[k].kind){lss("v2net_evm",k)}netReset();S.snd.tok="native";render();load();
});

if(typeof L!=="undefined"){
  Object.assign(L.en,{allNet:"Total, all networks",allTap:"Tap a network to open it.",allList:"Networks",allNoWallet:"Unlock the wallet to see all networks."});
  Object.assign(L.hi,{allNet:"कुल, सभी नेटवर्क",allTap:"किसी नेटवर्क पर दबाएँ, वह खुल जाएगा।",allList:"नेटवर्क",allNoWallet:"सभी नेटवर्क देखने के लिए वॉलेट खोलें।"});
}
