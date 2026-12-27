/* Tazvera wallet · app/swap/swap-panel.js · MIT License · https://github.com/tazvera/tazvera-wallet
   Swap panel on the dApps screen, step 1: pick two tokens, type an amount, see the PancakeSwap quote and the minimum received.
   Read-only. Review opens a summary sheet with the allowance check. Nothing is sent from here: the approve and swap
   transaction is added in a later step, after the calldata is verified on a small test. */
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
  /* Opens the summary sheet. The action button stays disabled: nothing is sent in this step. */
  async function review(){
    var a=byId(st.from),b=byId(st.to);
    if(!canReview()||!a||!b||typeof sheet!=="function")return;
    var base=EvmAdapter.amountToBase(st.amt,a.decimals);
    var min=st.out*(10000n-SLIP_BPS)/10000n;
    var need="No approval needed for BNB";
    try{
      var alw=await allowanceOf(a);
      if(alw!==null)need=alw>=base?"Already approved for PancakeSwap":"Approval needed first";
    }catch(e){need="Could not check approval. Try again."}
    sheet("<div class=\"grab\"></div><div class=\"sht\">Review swap</div>"+
      "<div class=\"snote\">PancakeSwap · BNB Smart Chain</div>"+
      "<div class=\"snote\">Pay: "+esc2(tokenText(base,a.decimals))+" "+esc2(a.symbol)+"</div>"+
      "<div class=\"snote\">Receive about: "+esc2(tokenText(st.out,b.decimals))+" "+esc2(b.symbol)+"</div>"+
      "<div class=\"snote\">Minimum received (0.5% slippage): "+esc2(tokenText(min,b.decimals))+" "+esc2(b.symbol)+"</div>"+
      "<div class=\"snote\">Router: "+esc2(PancakeRouter.router)+"</div>"+
      "<div class=\"snote\">"+esc2(need)+"</div>"+
      "<button type=\"button\" class=\"tz-swap-go\" disabled aria-disabled=\"true\">Swap (not active yet, nothing is sent)</button>");
  }
  document.addEventListener("click",function(e){
    if(e.target&&e.target.closest&&e.target.closest("#tzSwapReview"))review();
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
