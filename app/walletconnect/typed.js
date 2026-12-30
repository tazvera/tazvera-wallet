/* Tazvera wallet · app/walletconnect/typed.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* EIP-712 typed data, turned into rows a person can read. Nothing here signs.
   Every field is shown. A field that cannot be read is shown with a warning, never hidden.
   Permit-style requests get their spender and amount on their own rows. / EIP-712 डेटा, पढ़ने लायक पंक्तियों में। */
Object.assign(L.en, {
  wcTypedT: "Sign typed data",
  tdSpender: "Spender (can use your tokens)", tdAmount: "Amount",
  tdNoChain: "This request does not name a chain. Check the network before you sign.",
  tdUnknownType: "A type in this request is not known to Tazvera. Do NOT sign unless you understand every field.",
  tdUnknownPrimary: "The main type of this request is not defined in it. Do NOT sign.",
  tdUnlimited: "UNLIMITED: an amount in this request is the maximum. Sign only if you fully trust the spender.",
  tdBadArray: "A list in this request is not a list. Do NOT sign.",
  tdDeep: "This request is nested too deeply to show. Do NOT sign.",
  tdBadChain: "The chain ID is malformed or outside the supported range. Do NOT sign."
});
Object.assign(L.hi, {
  wcTypedT: "टाइप्ड डेटा पर दस्तख़त",
  tdSpender: "खर्च करने वाला पता (आपके टोकन इस्तेमाल कर सकता है)", tdAmount: "रकम",
  tdNoChain: "इस अनुरोध में चेन नहीं लिखी है। दस्तख़त से पहले नेटवर्क जाँचें।",
  tdUnknownType: "इस अनुरोध का एक प्रकार Tazvera को नहीं पता। हर फ़ील्ड समझ आए तभी दस्तख़त करें।",
  tdUnknownPrimary: "इस अनुरोध का मुख्य प्रकार इसमें परिभाषित नहीं है। दस्तख़त न करें।",
  tdUnlimited: "असीमित: इस अनुरोध की एक रकम अधिकतम है। तभी दस्तख़त करें जब खर्च करने वाले पर पूरा भरोसा हो।",
  tdBadArray: "इस अनुरोध की एक सूची सूची नहीं है। दस्तख़त न करें।",
  tdDeep: "यह अनुरोध बहुत गहराई तक है, दिखाया नहीं जा सकता। दस्तख़त न करें।",
  tdBadChain: "चेन ID गलत है या सीमा से बाहर है। दस्तख़त न करें।"
});

var TZ_ATOMIC = /^(address|bool|string|bytes([1-9]|[12][0-9]|3[0-2])?|u?int(8|16|24|32|40|48|56|64|72|80|88|96|104|112|120|128|136|144|152|160|168|176|184|192|200|208|216|224|232|240|248|256)?)$/;
var TZ_PERMIT = ["Permit", "PermitSingle", "PermitBatch", "PermitTransferFrom", "PermitBatchTransferFrom", "PermitWitnessTransferFrom"];
var TZ_HALF = BigInt("0x8000000000000000000000000000000000000000000000000000000000000000");

/* parses the request (a JSON string or an object) and checks its outer shape */
function typedPlainObject(v){ if(!v || typeof v !== "object" || Array.isArray(v) || Object.prototype.toString.call(v) !== "[object Object]") return false; var p = Object.getPrototypeOf(v); return p === null || (!!p && Object.prototype.hasOwnProperty.call(p, "constructor") && p.constructor && p.constructor.name === "Object"); }
function typedChainId(v){
  try {
    var n;
    if(typeof v === "bigint") n = v;
    else if(typeof v === "number"){ if(!Number.isSafeInteger(v) || v < 0) return null; n = BigInt(v); }
    else if(typeof v === "string" && /^(0x[0-9a-fA-F]+|[0-9]+)$/.test(v)) n = BigInt(v);
    else return null;
    return n >= 0n && n <= ((1n << 256n) - 1n) ? n : null;
  } catch(e){ return null; }
}
/* Names that would land on Object.prototype when used as a key: never a real EIP-712 type or field name. */
function typedUnsafeName(n){ return n === "__proto__" || n === "constructor" || n === "prototype"; }
/* Reject ambiguous outer structures before the request is displayed or signed. */
function typedParse(input){
  var d = typeof input === "string" ? JSON.parse(input) : input;
  if(!typedPlainObject(d) || !typedPlainObject(d.types) || typeof d.primaryType !== "string" || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(d.primaryType) || typedUnsafeName(d.primaryType) || !typedPlainObject(d.message)) throw new Error("bad typed data");
  var domain = d.domain === undefined ? {} : d.domain;
  if(!typedPlainObject(domain)) throw new Error("bad typed domain");
  Object.keys(d.types).forEach(function(k){
    if(!/^[A-Za-z_][A-Za-z0-9_]*$/.test(k) || typedUnsafeName(k) || !Array.isArray(d.types[k])) throw new Error("bad typed fields");
    d.types[k].forEach(function(f){
      if(!typedPlainObject(f) || typeof f.name !== "string" || !/^[A-Za-z_][A-Za-z0-9_]*$/.test(f.name) || typedUnsafeName(f.name) || typeof f.type !== "string" || !/^[A-Za-z_][A-Za-z0-9_]*(\[[0-9]*\])?$/.test(f.type)) throw new Error("bad typed field");
    });
  });
  if(domain.chainId !== undefined && domain.chainId !== null && domain.chainId !== "" && typedChainId(domain.chainId) === null) throw new Error("bad typed chain id");
  return { domain: domain, types: d.types, primaryType: d.primaryType, message: d.message };
}
/* the signing call takes the types without EIP712Domain: ethers builds the domain itself */
function typedClean(types){
  var c = Object.create(null);
  Object.keys(types).forEach(function(k){ if(k !== "EIP712Domain") c[k] = types[k] });
  return c;
}
function typedShow(v){
  if(v === null || v === undefined) return "";
  if(typeof v === "object") return JSON.stringify(v);
  return String(v);
}

/* the rows for the sheet, and the warnings (translation keys) that go with them */
function typedRows(d){
  var rows = [], warn = [], spender = null, amounts = [], budget = 0;
  /* a total cap on how many values are walked: a request whose types refer to themselves in lists could otherwise take minutes */
  var TZ_MAX_VALUES = 2000;
  var dom = d.domain || {};
  ["name", "version", "chainId", "verifyingContract", "salt"].forEach(function(k){
    if(dom[k] !== undefined) rows.push(["domain." + k, typedShow(dom[k])]);
  });
  if(dom.chainId === undefined) warn.push("tdNoChain");
  rows.push(["primaryType", d.primaryType]);
  if(!Object.prototype.hasOwnProperty.call(d.types, d.primaryType) || !Array.isArray(d.types[d.primaryType])) warn.push("tdUnknownPrimary");
  if(dom.chainId !== undefined && dom.chainId !== null && dom.chainId !== "" && typedChainId(dom.chainId) === null) warn.push("tdBadChain");

  function leaf(path, type, v){
    rows.push([path + " (" + type + ")", typedShow(v)]);
    var last = path.split(".").pop().replace(/\[\d+\]$/, "");
    if(/^(spender|operator)$/i.test(last)) spender = spender || typedShow(v);
    if(/^(amount|value|allowance|amountIn|amountOut)$/i.test(last) && /^u?int/.test(type)){
      amounts.push(typedShow(v));
      try { if(BigInt(v) >= TZ_HALF) warn.push("tdUnlimited") } catch(e){}
    }
  }
  function value(path, type, v, depth){
    if(++budget > TZ_MAX_VALUES || depth > 8){ warn.push("tdDeep"); return }
    if(Object.prototype.hasOwnProperty.call(d.types, type) && Array.isArray(d.types[type])){ fields(v, type, path, depth + 1); return }
    if(TZ_ATOMIC.test(type)){ leaf(path, type, v); return }
    warn.push("tdUnknownType");
    rows.push([path + " (" + type + ")", typedShow(v)]);
  }
  function fields(obj, type, path, depth){
    (d.types[type] || []).forEach(function(f){
      if(!f || typeof f !== "object"){ warn.push("tdUnknownType"); rows.push([path || "field", typedShow(f)]); return }
      var name = String(f.name), ftype = String(f.type);
      var v = obj ? obj[name] : undefined;
      var p = path ? path + "." + name : name;
      if(/\[\d*\]$/.test(ftype)){
        var inner = ftype.replace(/\[\d*\]$/, "");
        if(!Array.isArray(v)){ warn.push("tdBadArray"); rows.push([p, typedShow(v)]); return }
        v.forEach(function(item, i){ value(p + "[" + i + "]", inner, item, depth) });
        return;
      }
      value(p, ftype, v, depth);
    });
  }
  if(Object.prototype.hasOwnProperty.call(d.types, d.primaryType) && Array.isArray(d.types[d.primaryType])) fields(d.message, d.primaryType, "", 0);
  else rows.push(["message", typedShow(d.message)]);

  var head = [];
  if(spender) head.push([t("tdSpender"), spender]);
  if(amounts.length) head.push([t("tdAmount"), amounts[0]]);
  rows = head.concat(rows);
  var seen = {};
  warn = warn.filter(function(w){ if(seen[w]) return false; seen[w] = 1; return true });
  return { rows: rows, warn: warn };
}
