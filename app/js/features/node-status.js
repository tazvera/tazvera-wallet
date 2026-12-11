/* Node status (read only): one sheet that lists the RPC endpoints of the current network,
   with a live colour dot and the latest block number. It changes nothing: no endpoint is
   chosen, stored or used for a send. Opened from the top of the network picker. */

/* the endpoints of one network: the main one, its listed alternates and the fallbacks in RPCB, without repeats */
function nodeList(n){var out=[];if(!n||!n.rpc)return out;
  [n.rpc].concat(n.alt||[],(typeof RPCB!=="undefined"&&RPCB[n.rpc])||[]).forEach(function(u){if(u&&out.indexOf(u)<0)out.push(u)});
  return out}

/* a JSON-RPC hex number ("0x8a1f") to a plain number; anything else gives null */
function nodeHex(h){if(typeof h!=="string"||!/^0x[0-9a-fA-F]+$/.test(h))return null;var v=parseInt(h,16);return isFinite(v)?v:null}

/* the host name only, for the row (the full URL can be long) */
function nodeHost(u){try{return new URL(u).host}catch(e){return String(u)}}

/* the colour class for one answer: fast, medium (slow answer) or not answering */
function nodeClass(ms,ok){return !ok?"down":ms<2500?"ok":"slow"}

function nodeSheet(){var n=N();var list=nodeList(n);
  var rows=list.map(function(u,i){return '<div class="opt" style="cursor:default"><span class="ci"><i id="ndDot'+i+'" class="ndd pend"></i></span><div class="m"><b>'+esc(nodeHost(u))+'</b><small id="ndTx'+i+'">'+esc(t("nodeWait"))+'</small></div></div>'}).join("");
  sheet('<div class="grab"></div><div class="sht">'+esc(t("nodesT"))+'</div><div class="lb" style="margin:0 0 10px">'+esc(n.name)+'</div><div style="max-height:58vh;overflow-y:auto">'+rows+'</div><div class="lb" style="margin-top:12px">'+esc(t("nodeNote"))+'</div><div class="lb" id="nodeBuild" style="margin-top:6px">'+esc(t("buildL"))+': …</div>');try{if(window.caches&&caches.keys)caches.keys().then(function(ks){var el=$("nodeBuild");if(el)el.textContent=t("buildL")+": "+(ks.filter(function(k){return /^tazvera-/.test(k)}).join(", ")||"—")}).catch(function(){})}catch(e){}
  list.forEach(function(u,i){var t0=Date.now();
    rpc1(u,"eth_blockNumber",[],4000).then(function(h){var ms=Date.now()-t0,c=nodeClass(ms,true),b=nodeHex(h);
      var d=document.getElementById("ndDot"+i),x=document.getElementById("ndTx"+i);if(d)d.className="ndd "+c;
      if(x)x.textContent=(c==="ok"?t("nodeOk"):t("nodeSlow"))+(b!==null?" · "+t("nodeBlock")+" "+b:"")}).catch(function(){
      var d=document.getElementById("ndDot"+i),x=document.getElementById("ndTx"+i);if(d)d.className="ndd down";if(x)x.textContent=t("nodeDown")})})}

Object.assign(L.en,{buildL:"Build",nodesT:"Node status",nodesRow:"Node status",nodeWait:"Checking…",nodeOk:"Fast",nodeSlow:"Medium",nodeDown:"Not answering",nodeBlock:"Block",nodeNote:"Only for viewing. Nothing is changed here."});
Object.assign(L.hi,{buildL:"बिल्ड",nodesT:"नोड की स्थिति",nodesRow:"नोड की स्थिति",nodeWait:"जाँच हो रही है…",nodeOk:"तेज़",nodeSlow:"मध्यम",nodeDown:"जवाब नहीं",nodeBlock:"ब्लॉक",nodeNote:"सिर्फ़ देखने के लिए। यहाँ कुछ नहीं बदलता।"});

document.addEventListener("click",function(e){var el=e.target.closest("[data-nodes]");if(!el)return;e.preventDefault();e.stopPropagation();nodeSheet()},true);
