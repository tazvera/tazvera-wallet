/* Tazvera wallet · app/js/features/tazvera-devnet.js · MIT License
   The "Tazvera devnet" sheet (read only): type a Tazvera address, see its balance and the assets it owns now.
   Everything shown is read from the node at TZ_NODE_DEFAULT (this computer, port 8001). Nothing is stored, signed or sent,
   and no key is used. The wallet has no Tazvera key yet, so the address is typed in. Uses app/tazvera/*.js. */
(function(){
  "use strict";
  Object.assign(L.en,{
    tzdT:"Tazvera devnet",tzdWarn:"Experimental prototype. Not a public network. Coins here have no value.",
    tzdAddr:"Tazvera address (40 hex characters)",tzdGo:"Show",tzdNode:"Node",
    tzdBal:"Balance",tzdNonce:"nonce"
  });
  Object.assign(L.hi,{
    tzdT:"Tazvera devnet",tzdWarn:"प्रायोगिक प्रोटोटाइप. सार्वजनिक नेटवर्क नहीं. यहाँ के सिक्कों की कोई कीमत नहीं.",
    tzdAddr:"Tazvera पता (40 hex अक्षर)",tzdGo:"दिखाओ",tzdNode:"नोड",
    tzdBal:"बैलेंस",tzdNonce:"nonce"
  });
  function open(){
    sheet('<div class="grab"></div><div class="sht">'+esc(t("tzdT"))+'</div>'+
      '<div class="tz-warn">'+esc(t("tzdWarn"))+'</div>'+
      '<div class="tz-node">'+esc(t("tzdNode"))+': '+esc(TZ_NODE_DEFAULT)+'</div>'+
      fld("tzA",t("tzdAddr"),"0123…","")+
      '<div class="err" id="tzE" style="margin:8px 2px 0"></div>'+
      '<button class="btn" id="tzGo" style="margin-top:10px">'+esc(t("tzdGo"))+'</button>'+
      '<div class="tz-bal" id="tzBal"></div><div class="tz-out" id="tzOut"></div>',false);
    var busy=false;
    $("tzGo").onclick=function(){
      if(busy)return;
      var addr=$("tzA").value.trim();
      $("tzE").textContent="";$("tzBal").textContent="";$("tzOut").textContent="";
      if(!TZ_ADDR_RE.test(addr)){$("tzE").textContent=tzMessage("bad_address");return}
      busy=true;$("tzE").textContent=t("loading");
      /* first make sure this really is the Tazvera devnet node; then balance and assets. A failure only writes a message. */
      tzChain(TZ_NODE_DEFAULT).then(function(c){
        if(!c.ok)return c;
        return Promise.all([tzBalance(TZ_NODE_DEFAULT,addr),tzAssets(TZ_NODE_DEFAULT,addr)]).then(function(x){return {ok:true,bal:x[0],assets:x[1]}});
      }).then(function(r){
        busy=false;
        if(!r.ok){$("tzE").textContent=tzMessage(r.reason);return}
        $("tzE").textContent="";
        if(r.bal.ok)$("tzBal").textContent=t("tzdBal")+": "+tzFmt(r.bal.balance)+" TZV · "+t("tzdNonce")+" "+r.bal.nonce;
        else $("tzBal").textContent=tzMessage(r.bal.reason);
        tzRenderAssets(document,$("tzOut"),r.assets);
      }).catch(function(){busy=false;$("tzE").textContent=tzMessage("")});
    };
  }
  document.addEventListener("click",function(e){
    var trigger=e.target.closest&&e.target.closest("[data-tzdev]");
    if(!trigger)return;
    e.preventDefault();
    open();
  });
})();
