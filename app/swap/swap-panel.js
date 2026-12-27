/* Tazvera wallet · app/swap/swap-panel.js · MIT License · https://github.com/tazvera/tazvera-wallet
   Swap panel on the dApps screen, step 1: pick two tokens, type an amount, see the PancakeSwap quote and the minimum received.
   Review opens a summary sheet. Approve and Swap send transactions only after the PIN, only on BNB Smart Chain,
   and show success only when the chain reports a successful receipt. */
"use strict";
var SwapPanel=(function(){
  var NET="bsc";
  var NATIVE="native";
  var USDT="0x55d398326f99059fF775485246999027B3197955";
  var st={from:NATIVE,to:USDT,amt:"",out:null,busy:false,err:"",req:0};
  var SLIP_BPS=50n; /* 0.5 % default slippage, shown to the user */
  function tokens(){
    var list=[{id:NATIVE,symbol:"BNB",name:"BNB",decimals:18,addr:PancakeRouter.wbnb}];
    ((typeof TOKEN_LIST!=="undefined"&&TOKEN_LIST["0x38"])||[]).forEach(function(t){
      if(String(t.address).toLowerCase()===PancakeRouter.wbnb.toLowerCase())return;
      list.push({id:t.address,symbol:t.symbol,name:t.name,decimals:t.decimals,addr:t.address});
    });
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
    var my=++st.req;st.out=null;st.err="";
    var a=byId(st.from),b=byId(st.to);
    if(!a||!b||a.id===b.id){st.err="Choose two different tokens.";return draw()}
    var base=EvmAdapter.amountToBase(st.amt,a.decimals);
    if(!base||base<=0n){st.busy=false;st.err=st.amt?"Enter a valid amount.":"";return draw()}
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
      if(!out||out===0n)st.err="No quote: this pair has no liquidity on PancakeSwap.";
    }catch(e){if(my!==st.req)return;st.busy=false;st.err="Could not get a quote. Check your connection and try again."}
    draw();
  }
  function outLine(){
    var b=byId(st.to);if(!b)return "";
    if(st.busy)return "<span class=\"tz-swap-muted\">Getting quote…</span>";
    if(st.err)return "<span class=\"tz-swap-err\">"+esc2(st.err)+"</span>";
    if(st.out==null)return "<span class=\"tz-swap-muted\">Enter an amount to see the price</span>";
    var min=st.out*(10000n-SLIP_BPS)/10000n;
    return "<b class=\"tz-swap-out\">"+esc2(tokenText(st.out,b.decimals))+" "+esc2(b.symbol)+"</b><small>Minimum received (0.5% slippage): "+esc2(tokenText(min,b.decimals))+" "+esc2(b.symbol)+"</small>";
  }
  function opts(sel){return tokens().map(function(t){return "<option value=\""+esc2(t.id)+"\""+(t.id===sel?" selected":"")+">"+esc2(t.symbol)+"</option>"}).join("")}
  function panelHTML(){
    return "<section class=\"tz-swap-card\" id=\"tzSwapPanel\" aria-label=\"Swap\">"+
      "<div class=\"tz-swap-top\"><div class=\"tz-swap-copy\"><b>Swap</b><small>PancakeSwap · BNB Smart Chain</small></div></div>"+
      "<label class=\"tz-swap-row\"><span>From</span><div class=\"tz-swap-field\"><select id=\"tzSwapFrom\" aria-label=\"From token\">"+opts(st.from)+"</select><input id=\"tzSwapAmt\" type=\"text\" inputmode=\"decimal\" autocomplete=\"off\" placeholder=\"0.0\" value=\""+esc2(st.amt)+"\" aria-label=\"Amount\"></div></label>"+
      "<label class=\"tz-swap-row\"><span>To</span><div class=\"tz-swap-field\"><select id=\"tzSwapTo\" aria-label=\"To token\">"+opts(st.to)+"</select></div></label>"+
      "<div class=\"tz-swap-quote\" id=\"tzSwapOut\" aria-live=\"polite\">"+outLine()+"</div>"+
      "<button type=\"button\" class=\"tz-swap-go\" id=\"tzSwapReview\""+(canReview()?"":" disabled aria-disabled=\"true\"")+">Review swap</button>"+
    "</section>";
  }
  function canReview(){return !st.busy&&!st.err&&st.out!=null&&st.out>0n}
  function draw(){
    var el=document.getElementById("tzSwapPanel");
    if(!el)return;
    var out=document.getElementById("tzSwapOut");if(out)out.innerHTML=outLine();
    var go=document.getElementById("tzSwapReview");
    if(go){go.disabled=!canReview();go.setAttribute("aria-disabled",canReview()?"false":"true")}
  }
  /* Read-only: asks the token contract how much the router may already spend from this wallet. */
  async function allowanceOf(a){
    if(a.id===NATIVE)return null;
    var c=PancakeRouter.allowanceCall(S.addr,PancakeRouter.router,a.addr);
    var net=NetworkRegistry.resolve(NET);
    var res=await rpc(net.rpc,"eth_call",[{to:c.to,data:c.data},"latest"]);
    return BigInt(res||"0x0");
  }
  var DEADLINE_S=1200; /* 20 minutes: the router refuses the swap after this */
  var TX_WAIT_MS=180000;
  var busy=false;
  function plan(){
    var a=byId(st.from),b=byId(st.to);
    var base=EvmAdapter.amountToBase(st.amt,a.decimals);
    return {a:a,b:b,base:base,min:st.out*(10000n-SLIP_BPS)/10000n};
  }
  function kindOf(a,b){return a.id===NATIVE?"ethForTokens":(b.id===NATIVE?"tokensForEth":"tokensForTokens")}
  function swapTx(p){
    var path=PancakeRouter.path(p.a.addr,p.b.addr);
    var data=PancakeRouter.swapData(kindOf(p.a,p.b),p.base,p.min,path,S.addr,Math.floor(Date.now()/1000)+DEADLINE_S);
    if(!data)throw Object.assign(new Error("No route for this pair. Nothing was sent."),{appSide:true});
    return {from:S.addr,to:PancakeRouter.router,value:p.a.id===NATIVE?"0x"+p.base.toString(16):"0x0",data:data};
  }
  function approveTx(p){
    return {from:S.addr,to:p.a.addr,value:"0x0",data:PancakeRouter.approveData(PancakeRouter.router,p.base)};
  }
  /* The wallet must be on BNB Smart Chain (chain id 56); otherwise nothing is sent. */
  async function requireBsc(){
    var id=await window.tazveraProvider.request({method:"eth_chainId",params:[]});
    if(String(id).toLowerCase()!=="0x38")throw Object.assign(new Error("Switch the wallet to BNB Smart Chain. Nothing was sent."),{appSide:true});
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
  function resultSheet(title,text,btn,onBtn){
    sheet('<div class="grab"></div><div class="sht">'+esc2(title)+'</div><div class="snote">'+esc2(text)+'</div>'+
      '<button type="button" class="tz-swap-go" id="tzSwapDone">'+esc2(btn)+'</button>');
    var d=document.getElementById("tzSwapDone");if(d)d.onclick=onBtn;
  }
  /* Signs and sends one transaction after the PIN. Success is shown only when the chain reports a successful receipt. */
  function sendOne(tx,kind){
    pinPad(kind==="approve"?"Approve":"Swap",async function(){
      if(busy)return;busy=true;
      try{
        if(S.mode!=="inapp"||!CPW||typeof CPW.approveTransaction!=="function")throw Object.assign(new Error("Transaction approval is unavailable. Nothing was sent."),{appSide:true});
        await requireBsc();
        var fee=await gasFor(tx);
        sheet('<div class="grab"></div><div class="pinw"><div class="pt">Sending…</div></div>',true);
        CPW.approveTransaction(tx,fee);
        var hash=await window.tazveraProvider.request({method:"eth_sendTransaction",params:[tx]});
        sheet('<div class="grab"></div><div class="pinw"><div class="pt">Waiting for the chain…</div><small>'+esc2(hash||"")+'</small></div>',true);
        var st2=await waitReceipt(hash);
        if(kind==="approve"){
          if(st2==="ok")resultSheet("Approved","Now tap Review again to confirm the swap.","Review again",function(){review()});
          else resultSheet(st2==="fail"?"Approval failed":"Still pending","Nothing was swapped. Check the transaction on the explorer.","Close",function(){closeSheet()});
        }else{
          if(st2==="ok")resultSheet("Swap successful","Your balance updates after the next refresh.","Done",function(){closeSheet();quote()});
          else resultSheet(st2==="fail"?"Swap failed":"Still pending","Check the transaction on the explorer before trying again.","Close",function(){closeSheet();quote()});
        }
      }catch(e){
        var m=(e&&(e.shortMessage||e.message))||String(e);
        if(/user (rejected|denied)/i.test(m))m="Cancelled. Nothing was sent.";
        resultSheet("Not sent",m.slice(0,180),"Close",function(){closeSheet()});
      }finally{busy=false}
    });
  }
  /* Opens the summary sheet. If an approval is missing, the first button approves; otherwise it confirms the swap. */
  async function review(){
    var p=plan();
    if(!canReview()||!p.a||!p.b||typeof sheet!=="function"||busy)return;
    var need=false,needTxt="No approval needed for BNB";
    try{
      var alw=await allowanceOf(p.a);
      if(alw!==null){need=alw<p.base;needTxt=need?"Approval needed first":"Already approved for PancakeSwap"}
    }catch(e){needTxt="Could not check approval. Try again.";need=null}
    var action=need===null?"":(need?"<button type=\"button\" class=\"tz-swap-go\" id=\"tzSwapApprove\">Approve "+esc2(p.a.symbol)+"</button>":"<button type=\"button\" class=\"tz-swap-go\" id=\"tzSwapConfirm\">Confirm swap</button>");
    sheet("<div class=\"grab\"></div><div class=\"sht\">Review swap</div>"+
      "<div class=\"snote\">PancakeSwap · BNB Smart Chain</div>"+
      "<div class=\"snote\">Pay: "+esc2(tokenText(p.base,p.a.decimals))+" "+esc2(p.a.symbol)+"</div>"+
      "<div class=\"snote\">Receive about: "+esc2(tokenText(st.out,p.b.decimals))+" "+esc2(p.b.symbol)+"</div>"+
      "<div class=\"snote\">Minimum received (0.5% slippage): "+esc2(tokenText(p.min,p.b.decimals))+" "+esc2(p.b.symbol)+"</div>"+
      "<div class=\"snote\">Router: "+esc2(PancakeRouter.router)+"</div>"+
      "<div class=\"snote\">"+esc2(needTxt)+"</div>"+action);
  }
  document.addEventListener("click",function(e){
    var t=e.target&&e.target.closest?e.target.closest("#tzSwapReview,#tzSwapApprove,#tzSwapConfirm"):null;
    if(!t)return;
    if(t.id==="tzSwapReview"){review();return}
    var p=plan();
    if(t.id==="tzSwapApprove")sendOne(approveTx(p),"approve");
    if(t.id==="tzSwapConfirm")sendOne(swapTx(p),"swap");
  });
  var timer=null;
  /* a short pause after typing, so one quote request covers a burst of keys */
  document.addEventListener("input",function(e){
    if(!e.target||e.target.id!=="tzSwapAmt")return;
    st.amt=e.target.value.trim();clearTimeout(timer);timer=setTimeout(quote,300);
  });
  document.addEventListener("change",function(e){
    if(!e.target)return;
    if(e.target.id==="tzSwapFrom"){st.from=e.target.value;quote()}
    if(e.target.id==="tzSwapTo"){st.to=e.target.value;quote()}
  });
  return {panelHTML:panelHTML,quote:quote,tokenText:tokenText,_state:st};
})();
