/* Tazvera wallet · app/swap/swap-panel.js · MIT License · https://github.com/tazvera/tazvera-wallet
   Swap panel on the dApps screen, step 1: pick two tokens, type an amount, see the PancakeSwap quote and the minimum received.
   Review opens a summary sheet. Approve and Swap send transactions only after the PIN, only on the network the swap is for (BNB Smart Chain or Ethereum),
   and show success only when the chain reports a successful receipt. */
"use strict";
var SwapPanel=(function(){
  var NET="bsc";
  var NATIVE="native";
  var USDT="0x55d398326f99059fF775485246999027B3197955";
  var st={from:NATIVE,to:USDT,amt:"",out:null,impact:null,busy:false,err:"",req:0,bal:{}};
  var SLIP_BPS=50n; /* 0.5 % default slippage, shown to the user; changed only from the slippage sheet */
  var SLIP_CHOICES=[10n,50n,100n];
  /* the chosen slippage is kept across app restarts; a stored value that is not one of the choices is ignored */
  /* a custom value is allowed from 0.01 % (1 bp) to 5 % (500 bp); anything else in storage is ignored */
  var SLIP_MIN_BPS=1,SLIP_MAX_BPS=500;
  try{var savedSlip=Number(localStorage.getItem("cp3_swap_slip"));if(Number.isInteger(savedSlip)&&savedSlip>=SLIP_MIN_BPS&&savedSlip<=SLIP_MAX_BPS)SLIP_BPS=BigInt(savedSlip)}catch(e){}
  /* the swap is refused by the router after this many minutes (default 20). Set in the same sheet as slippage: 1 to 60 minutes. */
  var DL_MIN=20,DL_MIN_MIN=1,DL_MAX_MIN=60;
  try{var savedDl=Number(localStorage.getItem("cp3_swap_deadline"));if(Number.isInteger(savedDl)&&savedDl>=DL_MIN_MIN&&savedDl<=DL_MAX_MIN)DL_MIN=savedDl}catch(e){}
  /* MAX keeps this much native coin for the network fee (0.003 BNB or ETH), so the send can still pay for gas */
  var GAS_RESERVE=3000000000000000n;
  var balReq=0,balKey="";
  /* LI.FI's chain list: read once per page load. lifiState: "" not asked, "loading", "ok", "error". */
  var lifiChains=null,lifiState="",netSeen=null;
  /* the swap follows the wallet's network; false when the network has no swap here */
  function syncChain(){
    var n=N();if(!n||!PancakeRouter.setChain(n.chainId))return false;
    NET=PancakeRouter.info().net;return true;
  }
  function slipText(){return (Number(SLIP_BPS)/100)+"%"}
  /* token logo: app/assets/tokens/<address-lower>.png; the letter under it shows if the logo is missing */
  function logoHTML(t,cls){
    if(!t)return "";
    var letter=esc2(String(t.symbol||"?").charAt(0));
    /* the native coin uses its chain logo; other tokens use their own PNG */
    var src=t.id===NATIVE?nativeLogo():"app/assets/tokens/"+String(t.addr).toLowerCase()+".png";
    return '<span class="'+cls+'"><span class="tz-tok-letter" aria-hidden="true">'+letter+'</span><img alt="" src="'+esc2(src)+'"></span>';
  }
  /* LI.FI mode: the wallet's network has no router here, so LI.FI quotes it. Its native coin is the zero address in LI.FI. */
  var ZERO_ADDR="0x0000000000000000000000000000000000000000";
  function lifiMode(){var n=N();return !!n&&!PancakeRouter.has(n.chainId)}
  function lifiReady(){return lifiMode()&&lifiState==="ok"&&LiFi.supports(lifiChains,N().dec)}
  function chainInfo(){
    if(!lifiMode()){var r=PancakeRouter.info();return {chainId:r.chainId,name:r.name,label:r.label,nativeSym:r.nativeSym,nativeName:r.nativeName,wrapped:PancakeRouter.wbnb,fee:r.fee}}
    var n=N();return {chainId:n.chainId,name:"LI.FI",label:n.name,nativeSym:n.sym,nativeName:n.sym,wrapped:ZERO_ADDR,fee:"In the quote"};
  }
  function tokens(){
    syncChain();
    var info=chainInfo();
    var list=[{id:NATIVE,symbol:info.nativeSym,name:info.nativeName,decimals:18,addr:info.wrapped}];
    ((typeof TOKEN_LIST!=="undefined"&&TOKEN_LIST[info.chainId])||[]).forEach(function(t){
      if(String(t.address).toLowerCase()===String(info.wrapped).toLowerCase())return;
      list.push({id:t.address,symbol:t.symbol,name:t.name,decimals:t.decimals,addr:t.address});
    });
    /* the saved "To" token may belong to another network (BSC USDT on Ethereum): fall back to a token of this list */
    if(!list.some(function(t){return t.id===st.from}))st.from=NATIVE;
    if(!list.some(function(t){return t.id===st.to})||st.to===st.from){st.to=(list.find(function(t){return t.id!==st.from})||list[0]).id}
    return list;
  }
  function byId(id){return tokens().find(function(t){return t.id===id})||null}
  /* token base units to text with at most 6 decimals, using ethers (the same library the send screen parses amounts with) */
  function tokenText(base,dec){
    var s=ethers.formatUnits(BigInt(base),dec),i=s.indexOf(".");
    if(i<0)return s;
    var t=s.slice(0,i+7);
    return t.indexOf(".")>=0?t.replace(/0+$/,"").replace(/\.$/,""):t;
  }
  function esc2(v){return String(v).replace(/[&<>"']/g,function(c){return {"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]})}
  async function quote(){
    var my=++st.req;st.out=null;st.impact=null;st.err="";st.lifiTool="";st.lifiQuote=null;
    var viaLifi=lifiMode();
    if(viaLifi&&!lifiReady()){
      if(lifiState==="")ensureChains();
      st.err=lifiState==="error"?"Could not check swap support for this network. Check your connection.":"Checking swap support…";
      return draw();
    }
    if(!viaLifi&&!syncChain()){st.err="Switch the network to a supported network to swap.";draw();return}
    var a=byId(st.from),b=byId(st.to);
    if(!a||!b||a.id===b.id){st.err="Choose two different tokens.";return draw()}
    var base=EvmAdapter.amountToBase(st.amt,a.decimals);
    if(!base||base<=0n){st.busy=false;st.err=st.amt?"Enter a valid amount.":"";return draw()}
    if(viaLifi)return quoteLifi(my,a,b,base);
    var path=PancakeRouter.path(a.addr,b.addr);
    var q=PancakeRouter.quoteCall(base,path);
    if(!q){st.err="No route for this pair.";return draw()}
    st.busy=true;draw();
    try{
      var net=NetworkRegistry.resolve(NET);
      var res=await rpc(net.rpc,"eth_call",[{to:q.to,data:q.data},"latest"]);
      var out=PancakeRouter.decodeAmountOut(res);
      if(my!==st.req)return;
      st.out=out;st.busy=false;
      if(!out||out===0n)st.err="No quote: this pair has no liquidity on "+PancakeRouter.info().name+".";
    }catch(e){if(my!==st.req)return;st.busy=false;st.err="Could not get a quote. Check your connection and try again."}
    draw();
    if(st.out!=null&&st.out>0n&&!st.err){
      try{var imp=await impactOf(a,b,base,st.out,path);if(my===st.req){st.impact=imp;draw()}}catch(e){}
    }
  }
  /* LI.FI quote for a network without a router. Read-only: nothing is signed or sent. */
  function lifiParams(a,b,base){
    var n=N();
    return {fromChain:n.dec,toChain:n.dec,fromToken:a.id===NATIVE?ZERO_ADDR:a.addr,toToken:b.id===NATIVE?ZERO_ADDR:b.addr,fromAmount:base.toString(),fromAddress:S.addr,slippage:Number(SLIP_BPS)/10000};
  }
  async function quoteLifi(my,a,b,base){
    var n=N();st.busy=true;draw();
    try{
      var r=await LiFi.quote(lifiParams(a,b,base),function(u,o){return fetch(u,o)});
      if(my!==st.req)return;
      st.busy=false;st.lifiTool=r.tool||"";st.lifiQuote=r;
      var out=BigInt(r.toAmount);
      if(out<=0n)st.err="No quote on this network for this pair.";else st.out=out;
    }catch(e){if(my!==st.req)return;st.busy=false;st.err=e&&e.message?e.message:"Could not get a quote. Check your connection and try again."}
    draw();
  }
  /* price impact: how much this trade's own size moves the price. Compared with a trade of 1% of the amount, at the same moment. */
  async function impactOf(a,b,base,out,path){
    var small=base/100n;if(small<=0n)return null;
    var q=PancakeRouter.quoteCall(small,path);if(!q)return null;
    var net=NetworkRegistry.resolve(NET);
    var res=await rpc(net.rpc,"eth_call",[{to:q.to,data:q.data},"latest"]);
    var spot=PancakeRouter.decodeAmountOut(res);
    if(!spot||spot===0n)return null;
    var bps=(base*spot-out*small)*10000n/(base*spot);
    if(bps<0n)bps=0n;
    return Number(bps)/100;
  }
  function impactRow(){
    var v=st.impact;
    if(v==null)return tzInfoRowHTML("Price impact","—");
    return tzInfoRowHTML("Price impact",money(v,"%"),v>=5?"bad":v>=1?"warn":"ok");
  }
  function outLine(){
    var b=byId(st.to);if(!b)return "";
    if(st.busy)return "<span class=\"tz-swap-muted\">Getting quote…</span>";
    if(st.err)return "<span class=\"tz-swap-err\">"+esc2(st.err)+"</span>";
    if(st.out==null)return "<span class=\"tz-swap-muted\">Enter an amount to see the price</span>";
    var min=PancakeRouter.minOut(st.out,SLIP_BPS);
    return "<b class=\"tz-swap-out\">"+esc2(tokenText(st.out,b.decimals))+" "+esc2(b.symbol)+"</b><small>Minimum received ("+esc2(slipText())+" slippage): "+esc2(tokenText(min,b.decimals))+" "+esc2(b.symbol)+"</small>";
  }
  /* the token card shows only the logo; the full list opens in a sheet */
  function pickerHTML(side,sel){
    var t=byId(sel);
    var chevron='<svg class="tz-pick-chev" width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 4.5 6 8l3.5-3.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    return "<button type=\"button\" class=\"tz-pick tz-pick-pill\" id=\"tzPick"+side+"\" aria-label=\""+(side==="from"?"From":"To")+" token: "+esc2(t?t.symbol:"")+"\">"+logoHTML(t,"tz-pick-logo")+"<span class=\"tz-pick-sym\">"+esc2(t?t.symbol:"Select")+"</span>"+chevron+"</button>";
  }
  function pickSheet(side){
    var cur=side==="from"?st.from:st.to;
    var rows=tokens().map(function(t){
      return "<button type=\"button\" class=\"tz-row tz-pick-row"+(t.id===cur?" is-on":"")+"\" data-pick-side=\""+side+"\" data-pick-id=\""+esc2(t.id)+"\">"+logoHTML(t,"tz-pick-logo")+
        "<span class=\"tz-pick-text\"><b>"+esc2(t.symbol)+"</b><small>"+esc2(t.name)+"</small></span></button>";
    });
    sheet(tzSheetHTML({title:side==="from"?"Pay with":"Receive",body:rows,actions:[]}));
  }
  /* Slippage and deadline: a small card under the tune icon, not a full-screen sheet. Closes on a tap outside. */
  function closeSettingsPop(){
    var old=document.getElementById("tzSwapPop");if(old)old.remove();
    document.removeEventListener("click",popOutside,true);
  }
  function popOutside(e){var box=document.getElementById("tzSwapPop");if(box&&!box.contains(e.target)&&!(e.target.closest&&e.target.closest("#tzSwapSettings")))closeSettingsPop()}
  function settingsPop(anchor){
    closeSettingsPop();
    var chips=SLIP_CHOICES.map(function(bp){var on=bp===SLIP_BPS;
      return '<button type="button" class="tz-pop-chip'+(on?" is-on":"")+'" data-slip="'+String(bp)+'" aria-pressed="'+(on?"true":"false")+'">'+esc2((Number(bp)/100)+"%")+'</button>'}).join("");
    var box=document.createElement("div");box.id="tzSwapPop";box.className="tz-pop";box.setAttribute("role","dialog");box.setAttribute("aria-label","Slippage and deadline");
    box.innerHTML='<div class="tz-pop-sec"><div class="tz-pop-lab">Slippage</div><div class="tz-pop-chips">'+chips+'</div>'+
      '<div class="tz-pop-row"><input class="tz-pop-in" id="tzSlipInput" type="text" inputmode="decimal" autocomplete="off" placeholder="Custom" aria-label="Custom slippage in percent"><span class="tz-pop-unit">%</span></div></div>'+
      '<div class="tz-pop-sec"><div class="tz-pop-lab">Deadline</div><div class="tz-pop-row"><input class="tz-pop-in" id="tzDlInput" type="text" inputmode="numeric" autocomplete="off" value="'+String(DL_MIN)+'" aria-label="Deadline in minutes"><span class="tz-pop-unit">min</span></div></div>'+
      '<button type="button" class="tz-pop-save" id="tzSlipApply">Save</button>';
    document.body.appendChild(box);
    var r=anchor.getBoundingClientRect(),w=box.offsetWidth;
    box.style.left=Math.max(8,Math.min(r.right-w,window.innerWidth-w-8))+"px";
    box.style.top=(r.bottom+window.scrollY+6)+"px";
    setTimeout(function(){document.addEventListener("click",popOutside,true)},0);
  }
  function lifiSendOn(){return tzFeatureOn("swapLifiSend")}
  function canReview(){return (!lifiMode()||lifiSendOn())&&!st.busy&&!st.err&&st.out!=null&&st.out>0n}
  function btnLabel(){
    if(!st.amt)return "Enter an amount";
    if(lifiMode()&&!lifiSendOn())return st.err?"Unavailable":st.busy?"Getting quote…":st.out?"Swap here: coming next":"No quote";
    if(st.err)return "Unavailable";
    if(st.busy)return "Getting quote…";
    return canReview()?"Review swap":"No quote";
  }
  /* "1 BTC = x ETH" for the amounts on the screen: the same rate the review sheet shows */
  function rateText(){
    var a=byId(st.from),b=byId(st.to);
    if(!a||!b||st.out==null||st.out<=0n)return "—";
    var base=EvmAdapter.amountToBase(st.amt,a.decimals);if(!base||base<=0n)return "—";
    return "1 "+a.symbol+" = "+tokenText(st.out*(10n**BigInt(a.decimals))/base,b.decimals)+" "+b.symbol;
  }
  function routeText(){var a=byId(st.from),b=byId(st.to);return a&&b?a.symbol+" → "+b.symbol+(lifiMode()&&st.lifiTool?" · "+st.lifiTool:""):"—"}
  /* the balance line under a card label: "--" with no wallet, "…" while loading */
  function balText(id){
    var t=byId(id);if(!t)return "";
    if(!S.addr)return "Balance --";
    var b=st.bal[id];if(b===undefined)return st.balErr?"Balance --":"Balance …";
    return "Balance "+tokenText(b,t.decimals)+" "+t.symbol;
  }
  /* reads the balances of only the two selected tokens (native coin or ERC-20 balanceOf). A newer request replaces an older one. */
  async function loadBal(){
    var my=++balReq;
    if(!S.addr)return;
    var net=NetworkRegistry.resolve(NET),out={},failed=false;
    await Promise.all([st.from,st.to].map(async function(id){
      var t=byId(id);if(!t)return;
      try{
        var r=id===NATIVE?await rpc(net.rpc,"eth_getBalance",[S.addr,"latest"]):await rpc(net.rpc,"eth_call",[{to:t.addr,data:EvmAdapter.balanceOfData(S.addr)},"latest"]);
        out[id]=BigInt(r||"0x0");
      }catch(e){failed=true}
    }));
    if(my!==balReq)return;
    st.bal=out;st.balErr=failed;draw();
  }
  /* the network message: the wallet's chain is checked against LI.FI's list; the list is read once, then the panel is redrawn */
  function ensureChains(){
    if(lifiState!=="")return;
    lifiState="loading";
    LiFi.chains(function(u,o){return fetch(u,o)}).then(function(set){lifiChains=set;lifiState="ok";redrawPanel()},function(){lifiState="error";redrawPanel()});
  }
  function redrawPanel(){var el=document.getElementById("tzSwapPanel");if(el)el.outerHTML=panelHTML()}
  function unsupportedHTML(){
    var n=N(),name=n?n.name:"this network",msg;
    if(lifiState==="")ensureChains();
    if(lifiState==="loading"||lifiState==="")msg="Checking swap support for "+name+"…";
    else if(lifiState==="error")msg="Could not check swap support for "+name+". Check your connection and try again.";
    else if(n&&LiFi.supports(lifiChains,n.dec))msg=name+" is on LI.FI. Quotes for this network come in the next step.";
    else msg="Swap is not available on "+name+" yet.";
    return '<section class="tz-sw" id="tzSwapPanel" aria-label="Swap"><p class="tz-sw-sub">'+esc2(msg)+'</p></section>';
  }
  function panelHTML(){
    /* a new network starts with no amount, quote or balance: nothing from the last chain carries over */
    if(S.net!==netSeen){netSeen=S.net;st.amt="";st.out=null;st.impact=null;st.err="";st.bal={};balKey=""}
    if(!syncChain()&&!lifiReady())return unsupportedHTML();
    var ready=canReview();
    var key=NET+"|"+(S.addr||"")+"|"+st.from+"|"+st.to;
    if(key!==balKey){balKey=key;setTimeout(loadBal,0)}
    /* Fixed layout, top to bottom. Each control has one place:
       page header: back (left), title (middle). Nothing on the right.
       card header: "Swap" (left), settings gear (right).
       From: label + balance + MAX (top line); amount + token button (amount line).
       flip button (centre), To: label + balance (top line); amount + token button (amount line). */
    return "<section class=\"tz-sw\" id=\"tzSwapPanel\" aria-label=\"Swap\">"+
      "<header class=\"tz-sw-head\"><button type=\"button\" class=\"tz-sw-back\" data-tab=\"home\" aria-label=\"Back\">"+tzIcon("back",22)+"</button><div><h2 class=\"tz-sw-title\">Swap</h2><p class=\"tz-sw-sub\">"+esc2(chainInfo().name+" · "+chainInfo().label)+"</p></div></header>"+
      "<div class=\"tz-sw-card\">"+
        "<div class=\"tz-sw-cardhead\"><button type=\"button\" class=\"tz-sw-tool\" id=\"tzSwapSettings\" aria-label=\"Slippage and deadline\">"+tzIcon("tune",22)+"</button></div>"+
        "<div class=\"tz-field tz-sw-side\"><div class=\"tz-field-top\"><span>From</span><span class=\"tz-sw-topright\"><span class=\"tz-sw-bal\" id=\"tzBalfrom\">"+esc2(balText(st.from))+"</span><span class=\"tz-sw-pcts\"><button type=\"button\" class=\"tz-sw-max\" data-pct=\"25\">25%</button><button type=\"button\" class=\"tz-sw-max\" data-pct=\"50\">50%</button><button type=\"button\" class=\"tz-sw-max\" id=\"tzSwapMax\" data-pct=\"100\">MAX</button></span></span></div>"+
          "<div class=\"tz-field-row\"><input class=\"tz-field-amount tz-sw-amt\" id=\"tzSwapAmt\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" placeholder=\"0.0\" value=\""+esc2(st.amt)+"\" aria-label=\"Amount\">"+
          pickerHTML("from",st.from)+"</div></div>"+
        "<div class=\"tz-sw-flip\"><button type=\"button\" class=\"tz-sw-flipbtn\" id=\"tzSwapFlip\" aria-label=\"Switch tokens\">"+tzIcon("swap",20)+"</button></div>"+
        "<div class=\"tz-field tz-sw-side\"><div class=\"tz-field-top\"><span>To</span><span class=\"tz-sw-bal\" id=\"tzBalto\">"+esc2(balText(st.to))+"</span></div>"+
          "<div class=\"tz-field-row\"><div class=\"tz-sw-out\" id=\"tzSwapOut\" aria-live=\"polite\">"+outLine()+"</div>"+
          pickerHTML("to",st.to)+"</div></div>"+
      "</div>"+
      "<div class=\"tz-sw-rows\">"+
        tzInfoRowHTML("Rate",rateText())+
        tzInfoRowHTML("Route",routeText())+
        tzInfoRowHTML("Fee",chainInfo().fee+(lifiMode()?"":" ("+chainInfo().name+")"))+
        tzInfoRowHTML("Slippage",slipText())+impactRow()+
      "</div>"+
      "<div class=\"tz-sw-action\">"+tzButtonHTML(btnLabel(),{variant:"primary",id:"tzSwapReview",disabled:!ready})+"</div>"+
    "</section>";
  }
  function draw(){
    var el=document.getElementById("tzSwapPanel");
    if(!el)return;
    var out=document.getElementById("tzSwapOut");if(out)out.innerHTML=outLine();
    var bf=document.getElementById("tzBalfrom");if(bf)bf.textContent=balText(st.from);
    var bt=document.getElementById("tzBalto");if(bt)bt.textContent=balText(st.to);
    var go=document.getElementById("tzSwapReview");
    if(go){go.disabled=!canReview();go.setAttribute("aria-disabled",canReview()?"false":"true");go.textContent=btnLabel()}
    var rows=document.querySelector("#tzSwapPanel .tz-sw-rows");
    if(rows)rows.innerHTML=tzInfoRowHTML("Rate",rateText())+tzInfoRowHTML("Route",routeText())+tzInfoRowHTML("Fee",chainInfo().fee+(lifiMode()?"":" ("+chainInfo().name+")"))+tzInfoRowHTML("Slippage",slipText())+impactRow();
  }
  /* re-draws the whole card (logos, labels, slippage) and asks for a fresh quote */
  function rerender(){
    var el=document.getElementById("tzSwapPanel");
    if(el)el.outerHTML=panelHTML();
    quote();
  }
  /* Read-only: asks the token contract how much the router may already spend from this wallet. */
  async function allowanceOf(a,spender){
    if(a.id===NATIVE)return null;
    var c=PancakeRouter.allowanceCall(S.addr,spender||PancakeRouter.router,a.addr);
    var net=NetworkRegistry.resolve(NET);
    var res=await rpc(net.rpc,"eth_call",[{to:c.to,data:c.data},"latest"]);
    return BigInt(res||"0x0");
  }
  var TX_WAIT_MS=180000;
  var busy=false;
  function plan(){
    var a=byId(st.from),b=byId(st.to);
    var base=EvmAdapter.amountToBase(st.amt,a.decimals);
    return {a:a,b:b,base:base,min:PancakeRouter.minOut(st.out,SLIP_BPS)};
  }
  function kindOf(a,b){return a.id===NATIVE?"ethForTokens":(b.id===NATIVE?"tokensForEth":"tokensForTokens")}
  function swapTx(p){
    var path=PancakeRouter.path(p.a.addr,p.b.addr);
    var data=PancakeRouter.swapData(kindOf(p.a,p.b),p.base,p.min,path,S.addr,Math.floor(Date.now()/1000)+DL_MIN*60);
    if(!data)throw Object.assign(new Error("No route for this pair. Nothing was sent."),{appSide:true});
    return {from:S.addr,to:PancakeRouter.router,value:p.a.id===NATIVE?"0x"+p.base.toString(16):"0x0",data:data};
  }
  function approveTx(p,spender){
    return {from:S.addr,to:p.a.addr,value:"0x0",data:PancakeRouter.approveData(spender||PancakeRouter.router,p.base)};
  }
  /* The wallet must be on BNB Smart Chain (chain id 56); otherwise nothing is sent. */
  async function requireChain(){
    var want=chainInfo().chainId;
    var id=await window.tazveraProvider.request({method:"eth_chainId",params:[]});
    if(String(id).toLowerCase()!==want)throw Object.assign(new Error("Switch the wallet to "+chainInfo().label+". Nothing was sent."),{appSide:true});
  }
  async function gasFor(tx){
    var net=NetworkRegistry.resolve(NET);
    var gp=BigInt(await rpc(net.rpc,"eth_gasPrice",[]));
    var g=BigInt(await rpc(net.rpc,"eth_estimateGas",[tx]));
    if(g<=0n)throw Object.assign(new Error("Fee estimate failed. Nothing was sent."),{appSide:true});
    return {gasPrice:(gp*13n/10n).toString(),gasLimit:(g*12n/10n).toString()};
  }
  async function waitReceipt(hash){
    var net=NetworkRegistry.resolve(NET),t0=Date.now();
    while(Date.now()-t0<TX_WAIT_MS){
      var r=await rpc(net.rpc,"eth_getTransactionReceipt",[hash]);
      if(r)return r.status==="0x1"?"ok":"fail";
      await new Promise(function(res){setTimeout(res,2500)});
    }
    return "slow";
  }
  /* The result sheet: a status row, the transaction hash, and an explorer link when there is a hash. */
  function resultSheet(title,text,btn,onBtn,hash,tone){
    var rows=[tzInfoRowHTML("Status",title,tone)];
    if(hash){
      rows.push(tzInfoRowHTML("Transaction",hash.slice(0,10)+"…"+hash.slice(-6)));
      rows.push('<a class="tz-row tz-row-link" href="'+esc2(PancakeRouter.info().explorer)+'/tx/'+esc2(hash)+'" target="_blank" rel="noopener noreferrer"><span class="tz-row-label">Explorer</span><span class="tz-row-value">View on the explorer</span></a>');
    }
    var mark=tone==="ok"?'<div class="tz-sw-mark tz-sw-mark--ok" aria-hidden="true">'+tzIcon("check",40)+'</div>':"";
    sheet(tzSheetHTML({title:title,note:text,body:(mark?[mark]:[]).concat(rows),actions:[tzButtonHTML(btn,{variant:"primary",id:"tzSwapDone"})]}));
    var d=document.getElementById("tzSwapDone");if(d)d.onclick=onBtn;
  }
  /* Signs and sends one transaction after the PIN. Success is shown only when the chain reports a successful receipt. */
  function sendOne(tx,kind){
    pinPad(kind==="approve"?"Approve":"Swap",async function(){
      if(busy)return;busy=true;
      try{
        if(S.mode!=="inapp"||!CPW||typeof CPW.approveTransaction!=="function")throw Object.assign(new Error("Transaction approval is unavailable. Nothing was sent."),{appSide:true});
        syncChain();await requireChain();
        var fee=await gasFor(tx);
        sheet('<div class="grab"></div><div class="pinw"><div class="pt">Sending…</div></div>',true);
        CPW.approveTransaction(tx,fee);
        var hash=await window.tazveraProvider.request({method:"eth_sendTransaction",params:[tx]});
        resultSheet("Pending","Waiting for the chain to confirm. Keep this screen open or check the explorer later.","Close",function(){closeSheet()},hash,"warn");
        var st2=await waitReceipt(hash);
        if(kind==="approve"){
          if(st2==="ok")resultSheet("Approved","Now tap Review again to confirm the swap.","Review again",function(){review()},hash,"ok");
          else resultSheet(st2==="fail"?"Approval failed":"Still pending","Nothing was swapped. Check the transaction on the explorer.","Close",function(){closeSheet()},hash,st2==="fail"?"bad":"warn");
        }else{
          if(st2==="ok")resultSheet("Swap successful","Your balance updates after the next refresh.","Done",function(){closeSheet();quote();loadBal()},hash,"ok");
          else resultSheet(st2==="fail"?"Swap failed":"Still pending","Check the transaction on the explorer before trying again.","Close",function(){closeSheet();quote()},hash,st2==="fail"?"bad":"warn");
        }
      }catch(e){
        var m=(e&&(e.shortMessage||e.message))||String(e);
        if(/user (rejected|denied)/i.test(m))m="Cancelled. Nothing was sent.";
        resultSheet("Not sent",m.slice(0,180),"Close",function(){closeSheet()},"","bad");
      }finally{busy=false}
    });
  }
  /* Opens the summary sheet. If an approval is missing, the first button approves; otherwise it confirms the swap. */
  /* LI.FI's review: the approval goes to LI.FI's approval address; the swap is re-quoted right before it is sent */
  async function reviewLifi(p){
    var q=st.lifiQuote;
    if(!q||!q.approvalAddress&&p.a.id!==NATIVE){st.err="No quote for this pair. Try again.";return draw()}
    var need=false,needTxt="No approval needed for "+p.a.symbol;
    try{
      if(p.a.id!==NATIVE){var alw=await allowanceOf(p.a,q.approvalAddress);need=alw<p.base;needTxt=need?"Approval needed first":"Already approved for LI.FI"}
    }catch(e){needTxt="Could not check approval. Try again.";need=null}
    var action=need===null?"":(need
      ?tzButtonHTML("Approve "+p.a.symbol,{variant:"primary",id:"tzSwapApprove"})
      :tzButtonHTML("Confirm swap",{variant:"primary",id:"tzSwapConfirm"}));
    sheet(tzSheetHTML({
      title:"Review swap",
      note:"Input is estimated. You will receive at least "+tokenText(BigInt(q.toAmountMin||"0"),p.b.decimals)+" "+p.b.symbol+", or the transaction will revert.",
      body:[
        tzInfoRowHTML("You pay",tokenText(p.base,p.a.decimals)+" "+p.a.symbol),
        tzInfoRowHTML("You receive (estimated)",tokenText(st.out,p.b.decimals)+" "+p.b.symbol),
        tzInfoRowHTML("Minimum received",tokenText(BigInt(q.toAmountMin||"0"),p.b.decimals)+" "+p.b.symbol),
        tzInfoRowHTML("Route",q.tool||"LI.FI"),
        tzInfoRowHTML("Approval",needTxt),
        tzInfoRowHTML("Network fee","Shown when you confirm")
      ],
      actions:action?[action]:[]
    }));
  }
  /* sends the swap: a fresh quote first. If the minimum received fell below the one shown, nothing is sent. */
  async function confirmLifi(p){
    var old=st.lifiQuote;if(!old)return;
    var fresh;
    try{fresh=await LiFi.quote(lifiParams(p.a,p.b,p.base),function(u,o){return fetch(u,o)})}
    catch(e){resultSheet("Not sent","Could not refresh the quote. Nothing was sent.","Close",function(){closeSheet()},"","bad");return}
    if(BigInt(fresh.toAmountMin||"0")<BigInt(old.toAmountMin||"0")){
      resultSheet("Price moved","The minimum you would receive went down. Nothing was sent. Review again.","Review again",function(){review()},"","warn");return;
    }
    var tx;
    try{tx=LiFi.checkTx(fresh.transactionRequest,N().dec,S.addr)}
    catch(e){resultSheet("Not sent",e.message+". Nothing was sent.","Close",function(){closeSheet()},"","bad");return}
    sendOne(tx,"swap");
  }
  async function review(){
    var p=plan();
    if(lifiMode()&&canReview()&&p.a&&p.b&&typeof sheet==="function"&&!busy)return reviewLifi(p);
    if(!canReview()||!p.a||!p.b||typeof sheet!=="function"||busy)return;
    var need=false,needTxt="No approval needed for "+p.a.symbol;
    try{
      var alw=await allowanceOf(p.a);
      if(alw!==null){need=alw<p.base;needTxt=need?"Approval needed first":"Already approved for "+PancakeRouter.info().name}
    }catch(e){needTxt="Could not check approval. Try again.";need=null}
    var action=need===null?"":(need
      ?tzButtonHTML("Approve "+p.a.symbol,{variant:"primary",id:"tzSwapApprove"})
      :tzButtonHTML("Confirm swap",{variant:"primary",id:"tzSwapConfirm"}));
    var price=p.base>0n?tokenText(st.out*(10n**BigInt(p.a.decimals))/p.base,p.b.decimals):"—";
    var rows=[
      tzInfoRowHTML("You pay",tokenText(p.base,p.a.decimals)+" "+p.a.symbol),
      tzInfoRowHTML("You receive (estimated)",tokenText(st.out,p.b.decimals)+" "+p.b.symbol),
      tzInfoRowHTML("Minimum received",tokenText(p.min,p.b.decimals)+" "+p.b.symbol+" ("+slipText()+" slippage)"),
      tzInfoRowHTML("Price","1 "+p.a.symbol+" = "+price+" "+p.b.symbol),
      impactRow(),
      tzInfoRowHTML("Liquidity provider fee",PancakeRouter.info().fee),
      tzInfoRowHTML("Network fee","Shown when you confirm"),
      tzInfoRowHTML("Router",PancakeRouter.router),
      tzInfoRowHTML("Approval",needTxt)
    ];
    sheet(tzSheetHTML({
      title:"Review swap",
      note:"Input is estimated. You will receive at least "+tokenText(p.min,p.b.decimals)+" "+p.b.symbol+", or the transaction will revert.",
      body:rows,
      actions:action?[action]:[]
    }));
  }
  document.addEventListener("click",function(e){
    var t=e.target&&e.target.closest?e.target.closest("#tzSwapReview,#tzSwapApprove,#tzSwapConfirm"):null;
    if(!t)return;
    if(t.id==="tzSwapReview"){review();return}
    var p=plan();
    if(t.id==="tzSwapApprove")sendOne(approveTx(p,lifiMode()&&st.lifiQuote?st.lifiQuote.approvalAddress:null),"approve");
    if(t.id==="tzSwapConfirm"){if(lifiMode())confirmLifi(p);else sendOne(swapTx(p),"swap")}
  });
  var timer=null;
  /* a short pause after typing, so one quote request covers a burst of keys */
  document.addEventListener("input",function(e){
    if(!e.target||e.target.id!=="tzSwapAmt")return;
    st.amt=e.target.value.trim();clearTimeout(timer);timer=setTimeout(quote,300);
  });
  /* token pickers, slippage settings and the flip button */
  document.addEventListener("click",function(e){
    if(!e.target||!e.target.closest)return;
    var pick=e.target.closest("#tzPickfrom,#tzPickto");
    if(pick){pickSheet(pick.id==="tzPickfrom"?"from":"to");return}
    var row=e.target.closest("[data-pick-side]");
    if(row){
      var side=row.getAttribute("data-pick-side"),id=row.getAttribute("data-pick-id");
      if(side==="from")st.from=id;else st.to=id;
      closeSheet();rerender();return;
    }
    if(e.target.closest("#tzSwapSettings")){var gear=e.target.closest("#tzSwapSettings");if(document.getElementById("tzSwapPop"))closeSettingsPop();else settingsPop(gear);return}
    if(e.target.closest("#tzSlipApply")){
      /* the custom slippage box is optional: empty keeps the current value. The deadline must be a whole number of minutes. */
      var raw=(document.getElementById("tzSlipInput")||{}).value||"";
      var dlRaw=((document.getElementById("tzDlInput")||{}).value||"").trim();
      var dl=Number(dlRaw);
      if(!Number.isInteger(dl)||dl<DL_MIN_MIN||dl>DL_MAX_MIN){toast("Enter a deadline from 1 to 60 minutes.");return}
      if(raw.trim()){
        var pct=Number(String(raw).trim().replace(",","."));
        var bp=Math.round(pct*100);
        if(!Number.isFinite(pct)||bp<SLIP_MIN_BPS||bp>SLIP_MAX_BPS){toast("Enter a slippage from 0.01 % to 5 %.");return}
        SLIP_BPS=BigInt(bp);try{localStorage.setItem("cp3_swap_slip",String(bp))}catch(e){}
      }
      DL_MIN=dl;try{localStorage.setItem("cp3_swap_deadline",String(dl))}catch(e){}
      closeSettingsPop();rerender();return;
    }
    var slip=e.target.closest("[data-slip]");
    if(slip){SLIP_BPS=BigInt(slip.getAttribute("data-slip"));try{localStorage.setItem("cp3_swap_slip",String(Number(SLIP_BPS)))}catch(e){}closeSettingsPop();rerender();return}
    var pctBtn=e.target.closest("[data-pct]");
    if(pctBtn){
      var ma=byId(st.from),mb=st.bal[st.from];
      if(!ma||mb===undefined){toast("Balance is still loading.");return}
      var max=ma.id===NATIVE?(mb>GAS_RESERVE?mb-GAS_RESERVE:0n):mb;
      if(max<=0n){toast("Not enough balance to swap.");return}
      var pct=BigInt(pctBtn.getAttribute("data-pct"));
      st.amt=tokenText(max*pct/100n,ma.decimals);
      var inp=document.getElementById("tzSwapAmt");if(inp)inp.value=st.amt;
      quote();return;
    }
    if(e.target.closest("#tzSwapFlip")){
      var a=st.from;st.from=st.to;st.to=a;
      rerender();
    }
  });
  return {panelHTML:panelHTML,quote:quote,tokenText:tokenText,_state:st};
})();
