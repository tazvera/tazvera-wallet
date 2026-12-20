/* Tazvera wallet · app/tazvera/tazvera-assets.js · MIT License
   Read-only view of the assets an address owns on the Tazvera devnet: GET /assets/<addr>.
   Uses tzGet and TZ_ADDR_RE from tazvera-chain.js (load that file first). Not loaded by the app yet.
   Everything shown comes from the node's answer. No sample data, no keys, nothing is signed or sent,
   no new transaction kind. Only the document HASH is on the chain; the papers themselves are not. */
var TZ_ASSET_ID_RE=/^[0-9a-f]{64}$/;
/* the asset kinds the chain knows (1..4); anything else is shown as Unknown, never guessed */
function tzAssetKindName(kind){
  if(kind===1)return "Land";
  if(kind===2)return "Vehicle";
  if(kind===3)return "Invoice";
  if(kind===4)return "Other";
  return "Unknown";
}
/* one asset from the node: all three fields must have the exact shape the chain writes, or the whole answer is refused */
function tzAssetRow(owner,a){
  if(!a||typeof a!=="object")return null;
  if(typeof a.asset_id!=="string"||!TZ_ASSET_ID_RE.test(a.asset_id))return null;
  if(typeof a.doc_hash!=="string"||!TZ_ASSET_ID_RE.test(a.doc_hash))return null;
  if(typeof a.asset_kind!=="number"||a.asset_kind%1!==0)return null;
  if(typeof a.created_at!=="string"||!/^[0-9]+$/.test(a.created_at))return null;
  return {id:a.asset_id,owner:owner,kind:a.asset_kind,kindName:tzAssetKindName(a.asset_kind),docHash:a.doc_hash,createdAt:a.created_at};
}
/* GET /assets/<addr>: which assets this address owns right now (after transfers and recoveries) */
function tzAssets(node,addr){
  if(typeof addr!=="string"||!TZ_ADDR_RE.test(addr))return Promise.resolve({ok:false,reason:"bad_address"});
  var owner=addr.toLowerCase();
  return tzGet(node||TZ_NODE_DEFAULT,"/assets/"+owner).then(function(r){
    if(!r.ok)return r;
    if(!Array.isArray(r.body))return {ok:false,reason:"bad_response"};
    var rows=[];
    for(var i=0;i<r.body.length;i++){
      var row=tzAssetRow(owner,r.body[i]);
      if(!row)return {ok:false,reason:"bad_response"};
      rows.push(row);
    }
    return {ok:true,owner:owner,assets:rows};
  });
}
/* draw the rows into a container with textContent only (the values come from outside, so never innerHTML) */
function tzRenderAssets(doc,box,result){
  while(box.firstChild)box.removeChild(box.firstChild);
  function line(cls,text){var d=doc.createElement("div");d.className=cls;d.textContent=text;box.appendChild(d);return d}
  if(!result||!result.ok){line("tz-asset-note",tzMessage(result&&result.reason));return}
  if(result.assets.length===0){line("tz-asset-note","इस पते के पास अभी कोई एसेट नहीं है।");return}
  for(var i=0;i<result.assets.length;i++){
    var a=result.assets[i];
    var item=doc.createElement("div");item.className="tz-asset";
    var k=doc.createElement("div");k.className="tz-asset-kind";k.textContent=a.kindName;item.appendChild(k);
    var rows=[["ID",a.id],["Owner",a.owner],["Hash",a.docHash]];
    for(var j=0;j<rows.length;j++){
      var r=doc.createElement("div");r.className="tz-asset-row";
      var l=doc.createElement("span");l.className="tz-l";l.textContent=rows[j][0];
      var v=doc.createElement("span");v.className="tz-v";v.textContent=rows[j][1];
      r.appendChild(l);r.appendChild(v);item.appendChild(r);
    }
    box.appendChild(item);
  }
}
