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

 /* One line for the twelve words: the words already typed sit in a row with a green tick, the word being typed
   is the last item in the same row, and the row moves along as words are added. A word is checked when it is
   finished (a space, Enter, or a tap on a suggestion), so a half-typed word is never shown as wrong. */
 function mount(host){
  var words=[], cur=0, track, input, errEl, sug, msgEl, counter;
  function build(){
   host.innerHTML="";
   track=el("div","pb-track");
   counter=el("div","pb-count","");
   errEl=el("div","pb-err",""); errEl.hidden=true; errEl.setAttribute("role","alert");
   sug=el("div","pb-sug"); sug.setAttribute("role","listbox"); sug.hidden=true;
   msgEl=el("div","pb-msg",""); msgEl.setAttribute("role","alert");
   input=el("input","pb-in");
   input.type="text"; input.setAttribute("autocomplete","off"); input.setAttribute("autocapitalize","none");
   input.setAttribute("autocorrect","off"); input.setAttribute("spellcheck","false"); input.setAttribute("aria-label",tr("pbBox"));
   input.addEventListener("input",onInput);
   input.addEventListener("keydown",onKey);
   input.addEventListener("focus",function(){ showSug(); fit() });
   host.appendChild(track); host.appendChild(errEl); host.appendChild(sug); host.appendChild(counter); host.appendChild(msgEl);
  }
  function render(){
   track.innerHTML="";
   for(var j=0;j<cur;j++){
    (function(j){
     var c=el("button","pb-chip ok"); c.type="button";
     c.appendChild(el("span","pb-cn",String(j+1))); c.appendChild(el("span","pb-cw",words[j]));
     c.addEventListener("click",function(){ editAt(j) });
     track.appendChild(c);
    })(j);
   }
   if(cur<12){
    var act=el("div","pb-chip act");
    act.appendChild(el("span","pb-cn",String(cur+1)));
    act.appendChild(input);
    track.appendChild(act);
   }
   /* one green tick only when all twelve words are in and the phrase is valid (the checksum), nothing before */
   if(cur===12){ var fin=check(words.slice(0,12)); if(fin.ok){ var ok=el("span","pb-final","✓"); track.appendChild(ok) } }
   counter.textContent=(cur)+" / 12";
   errEl.hidden=true; errEl.textContent="";
   fit();
  }
  /* keep the active word in view: the row scrolls to its end */
  function fit(){ try{ track.scrollLeft=track.scrollWidth }catch(e){} }
  function showSug(){
   sug.innerHTML="";
   var v=input.value.trim();
   var list=suggest(v,6);
   if(!list.length||(isWord(v)&&list.length===1&&list[0]===v)){ sug.hidden=true; return }
   list.forEach(function(w){
    var b=el("button","pb-opt",w); b.type="button"; b.setAttribute("role","option");
    b.addEventListener("mousedown",function(e){ e.preventDefault() });
    b.addEventListener("click",function(){ input.value=w; commit(w) });
    sug.appendChild(b);
   });
   sug.hidden=false;
  }
  function onInput(){
   input.value=input.value.toLowerCase();
   errEl.hidden=true;
   if(/\s/.test(input.value)){ spread(input.value); return }
   showSug();
  }
  function onKey(e){
   if(e.key==="Enter"||e.key===" "){ e.preventDefault(); var v=input.value.trim(); if(v) commit(v) }
   else if(e.key==="Backspace"&&input.value===""&&cur>0){ e.preventDefault(); editAt(cur-1) }
  }
  /* a finished word: right -> it joins the row with a tick; wrong -> the red note appears, the word stays for editing */
  function commit(w){
   w=String(w||"").trim().toLowerCase();
   if(!w||cur>=12) return;
   if(!isWord(w)){ errEl.textContent=tr("pbNotWord"); errEl.hidden=false; input.value=w; return }
   words[cur]=w; cur++;
   input.value="";
   sug.hidden=true;
   render();
   if(cur<12) input.focus();
  }
  /* a paste or a space in the middle: each word is committed in order; stops at the first wrong one */
  function spread(text){
   var parts=text.trim().split(/\s+/).filter(Boolean);
   input.value="";
   for(var i=0;i<parts.length;i++){
    if(cur>=12) break;
    if(!isWord(parts[i])){ input.value=parts.slice(i).join(" "); errEl.textContent=tr("pbNotWord"); errEl.hidden=false; break }
    words[cur]=parts[i]; cur++;
   }
   render();
   if(cur<12) input.focus();
  }
  /* go back to word j to change it */
  function editAt(j){
   var keep=input?input.value:"";
   words.length=j; cur=j;
   render();
   input.value=words[j]||keep||"";
   input.focus();
   showSug();
  }
  function current(){
   var ws=words.slice(0,cur);
   for(var j=cur;j<12;j++) ws.push("");
   var v=input?input.value.trim().toLowerCase():"";
   if(cur<12&&v) ws[cur]=v;
   return ws;
  }
  build(); render();
  return {
   words:function(){ return current() },
   check:function(){
    var ws=current(), r=check(ws);
    errEl.hidden=true;
    msgEl.textContent=r.msg?tr(r.msg):"";
    return r;
   },
   clear:function(){ words=[]; cur=0; msgEl.textContent=""; build(); render() }
  };
 }
 return {mount:mount,suggest:suggest,check:check,isWord:isWord};
})();
