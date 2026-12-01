/* 12 word boxes for typing a recovery phrase. Suggestions come from the BIP-39 English list that ships in ethers.min.js
   (ethers.wordlists.en): no network, no storage, no logs. The phrase is never written anywhere by this file. */
var PB=(function(){
 var SET=null;
 function wl(){ return ethers.wordlists.en }
 function wordSet(){ if(SET) return SET; SET=Object.create(null); var l=wl(); for(var i=0;i<2048;i++) SET[l.getWord(i)]=1; return SET }
 function isWord(w){ return !!w && wordSet()[w]===1 }
 /* words that start with the typed letters: from 2 letters on, at most max */
 function suggest(prefix,max){
  var p=String(prefix||"").toLowerCase(), out=[]; if(p.length<2) return out;
  var l=wl(); for(var i=0;i<2048&&out.length<max;i++){ var w=l.getWord(i); if(w.indexOf(p)===0) out.push(w) }
  return out;
 }
 /* the phrase check: every word in the list, then the checksum. Returns {ok, bad:[indexes], msg:key|null} */
 function check(ws){
  var bad=[], i, empty=false;
  for(i=0;i<ws.length;i++){ if(!ws[i]) empty=true; else if(!isWord(ws[i])) bad.push(i) }
  if(bad.length) return {ok:false,bad:bad,msg:null};
  if(empty||ws.length!==12) return {ok:false,bad:[],msg:"pbEmpty"};
  try{ ethers.Wallet.fromPhrase(ws.join(" ")); return {ok:true,bad:[],msg:null} }
  catch(e){ return {ok:false,bad:[],msg:"pbChecksum"} }
 }
 function tr(k){ try{ return typeof t==="function"?t(k):k }catch(e){ return k } }
 function el(tag,cls,txt){ var e=document.createElement(tag); if(cls) e.className=cls; if(txt!=null) e.textContent=txt; return e }

 /* mounts 12 boxes into host; returns {words, check, clear} */
 function mount(host){
  var boxes=[], cells=[], errs=[], sug=el("div","pb-sug"), cur=0;
  sug.setAttribute("role","listbox");
  var grid=el("div","pb-grid");
  for(var i=0;i<12;i++){
   (function(i){
    var cell=el("div","pb-cell"), n=el("span","pb-n",String(i+1)), inp=el("input","pb-in");
    inp.type="text"; inp.setAttribute("autocomplete","off"); inp.setAttribute("autocapitalize","none");
    inp.setAttribute("autocorrect","off"); inp.setAttribute("spellcheck","false"); inp.setAttribute("aria-label",tr("pbBox")+" "+(i+1));
    var err=el("div","pb-err",""); err.hidden=true;
    cell.appendChild(n); cell.appendChild(inp); cell.appendChild(err); grid.appendChild(cell);
    boxes.push(inp); cells.push(cell); errs.push(err);
    inp.addEventListener("focus",function(){ cur=i; showSug() });
    inp.addEventListener("blur",function(){ mark(i,true) });
    inp.addEventListener("input",function(){ inp.value=inp.value.toLowerCase(); if(/\s/.test(inp.value)) spread(i,inp.value); else { mark(i,false); showSug() } });
    inp.addEventListener("keydown",function(e){
     if(e.key==="Enter"||e.key===" "){ e.preventDefault(); if(inp.value.trim()) go(i+1) }
     else if(e.key==="Backspace"&&inp.value===""&&i>0){ e.preventDefault(); go(i-1) }
    });
   })(i);
  }
  function go(j){ if(j<0||j>11) return; boxes[j].focus(); cur=j; showSug() }
  function showSug(){
   sug.innerHTML="";
   var list=suggest(boxes[cur].value.trim(),6);
   if(!list.length||isWord(boxes[cur].value.trim())&&list.length===1&&list[0]===boxes[cur].value.trim()){ sug.hidden=true; return }
   list.forEach(function(w){
    var b=el("button","pb-opt",w); b.type="button"; b.setAttribute("role","option");
    b.addEventListener("mousedown",function(e){ e.preventDefault() });
    b.addEventListener("click",function(){ var j=cur; boxes[j].value=w; mark(j,false); go(j+1) });
    sug.appendChild(b);
   });
   sug.hidden=false;
  }
  /* one box holds several words (a paste or a space): spread them over the boxes from here */
  function spread(i,text){
   var parts=text.trim().split(/\s+/).filter(Boolean), j=i;
   if(!parts.length){ boxes[i].value=""; return }
   parts.forEach(function(w){ if(j<12){ boxes[j].value=w; mark(j,false); j++ } });
   var nxt=j<12?j:11; go(nxt);
  }
  function mark(j,blur){
   var v=boxes[j].value.trim(), bad=!!v&&!isWord(v);
   cells[j].classList.toggle("bad",bad);
   errs[j].hidden=!bad; errs[j].textContent=bad?tr("pbNotWord"):"";
   if(blur) sug.hidden=true;
  }
  var msgEl=el("div","pb-msg",""); msgEl.setAttribute("role","alert");
  host.innerHTML=""; host.appendChild(grid); host.appendChild(sug); host.appendChild(msgEl);
  sug.hidden=true;
  return {
   words:function(){ return boxes.map(function(b){ return b.value.trim().toLowerCase() }) },
   check:function(){
    var ws=boxes.map(function(b){ return b.value.trim().toLowerCase() }), r=check(ws);
    boxes.forEach(function(_,j){ mark(j,false) });
    msgEl.textContent=r.msg?tr(r.msg):"";
    return r;
   },
   clear:function(){ boxes.forEach(function(b){ b.value=""; }); msgEl.textContent=""; cells.forEach(function(c){ c.classList.remove("bad") }) }
  };
 }
 return {mount:mount,suggest:suggest,check:check,isWord:isWord};
})();
