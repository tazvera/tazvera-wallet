/* Tazvera wallet · app/js/features/chart.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* Price chart: line or candles, 24H / 7D / 30D / 90D / 1Y. Axes, grid, high and low, and a touch readout. / भाव का ग्राफ़। */
Object.assign(L.en,{chT:"Price chart",ch1:"24H",ch7:"7D",ch30:"30D",ch90:"90D",ch365:"1Y",chHi:"High",chLo:"Low",chLine:"Line",chCandle:"Candles",chStart:"Start",chNow:"Now",chOpen:"Open",chClose:"Close",chNo:"Chart not available right now. Check the internet and try again.",chFail:"The chart could not be drawn right now.",chSrc:"Prices from public exchanges (KuCoin, Gate). Past prices do not tell the future."});
Object.assign(L.hi,{chT:"भाव का ग्राफ़",ch1:"24 घंटे",ch7:"7 दिन",ch30:"30 दिन",ch90:"90 दिन",ch365:"1 साल",chHi:"सबसे ऊँचा",chLo:"सबसे नीचा",chLine:"लाइन",chCandle:"कैंडल",chStart:"शुरू",chNow:"अभी",chOpen:"शुरू",chClose:"अंत",chNo:"ग्राफ़ अभी उपलब्ध नहीं। इंटरनेट देखकर फिर कोशिश कीजिए।",chFail:"अभी चार्ट नहीं बन सका।",chSrc:"भाव सार्वजनिक एक्सचेंज (KuCoin, Gate) से। पुराने भाव भविष्य नहीं बताते।"});
var CHID={SHM:1,BTC:1,ETH:1,BNB:1,USDT:1,USDC:1,XRP:1,SOL:1,TRX:1,HYPE:1,ZEC:1,LEO:1,DOGE:1,LINK:1,ADA:1,XLM:1,NEAR:1,BCH:1},CHC={};
var CHDAYS=[1,7,30,90,365];
/* price history comes from our own small server (exchange candles, cached 5 minutes), so many users never hit a rate limit */
async function chData(sym,days){if(!CHID[sym])return null;var key=sym+"|"+days+"|"+curC(),c=CHC[key];if(c&&Date.now()-c.t<300000)return c.d;
 var r=await tzFetch("/api/chart?sym="+encodeURIComponent(sym)+"&days="+days+"&cur="+curC());if(!r.ok)throw 0;var j=await r.json();
 var p=(j&&Array.isArray(j.prices)?j.prices:[]).filter(function(x){return Array.isArray(x)&&x[1]>0});if(p.length<2)throw 0;
 var k=(j&&Array.isArray(j.candles)?j.candles:[]).filter(function(x){return Array.isArray(x)&&x.length===5&&x[1]>0&&x[2]>0&&x[3]>0&&x[4]>0});
 var d={p:p,k:k.length>=2?k:null};CHC[key]={t:Date.now(),d:d};return d}
function chMode(){return raw("tz_chmode","line")==="candle"?"candle":"line"}

/* ----- drawing ----- */
var CW=340,CHH=210,PL=50,PR=8,PT=14,CHB=24;
/* the left margin grows with the longest price label, so no label is cut off */
function chSetPL(rg){var w=Math.max(axFmt(rg.lo).length,axFmt(rg.hi).length);PL=Math.min(92,Math.max(50,Math.ceil(w*6.6)+10))}
var CHM=null; /* the chart on screen: its points and positions, used by the touch readout */
function chLoc(){return S.lang==="hi"?"hi-IN":"en-IN"}
function axFmt(v){return isFinite(v)?money(v,"axis"):""}
/* Prices under one cent (small coins) keep their digits; everything else uses chMoney(). */
function chMoney(v){return isFinite(v)&&Math.abs(v)<0.01&&v!==0?(curC()==="usd"?"$":"₹ ")+money(v,"axis"):money(v)}
function chTime(ts,days,full){var d=new Date(ts),o=full?{day:"numeric",month:"short",hour:"2-digit",minute:"2-digit"}:days<=1?{hour:"2-digit",minute:"2-digit"}:{day:"numeric",month:"short"};return new Intl.DateTimeFormat(chLoc(),o).format(d)}
function chRange(vals){var lo=Math.min.apply(null,vals),hi=Math.max.apply(null,vals);if(!isFinite(lo)||!isFinite(hi))return null;var pad=(hi-lo)*0.06||hi*0.01||1;return {lo:lo-pad,hi:hi+pad}}
/* Builds the SVG. pts: [{x,y,val,ts,o,h,l,c}] already in viewBox units; extra: the axis and marker markup. */
function chFrame(days,rg,xs,ts){var g='',n=xs.length;
 for(var k=0;k<=4;k++){var v=rg.lo+(rg.hi-rg.lo)*k/4,y=CHY(v,rg);
  g+='<line x1="'+PL+'" x2="'+(CW-PR)+'" y1="'+y.toFixed(1)+'" y2="'+y.toFixed(1)+'" style="stroke:var(--line)" stroke-width="1"/>';
  g+='<text x="'+(PL-6)+'" y="'+(y+3.5).toFixed(1)+'" text-anchor="end" font-size="11" style="fill:var(--mu)">'+esc(axFmt(v))+'</text>'}
 var ticks=[0,1,2,3];ticks.forEach(function(t){var i=Math.round(t*(n-1)/3),x=xs[i],anc=t===0?"start":t===3?"end":"middle";
  g+='<line x1="'+x.toFixed(1)+'" x2="'+x.toFixed(1)+'" y1="'+PT+'" y2="'+(CHH-CHB)+'" style="stroke:var(--line)" stroke-width="1" stroke-dasharray="2 4"/>';
  g+='<text x="'+x.toFixed(1)+'" y="'+(CHH-7)+'" text-anchor="'+anc+'" font-size="11" style="fill:var(--mu)">'+esc(chTime(ts[i],days,false))+'</text>'});
 return g}
function CHY(v,rg){return PT+(1-(v-rg.lo)/((rg.hi-rg.lo)||1))*(CHH-PT-CHB)}
/* label for a high or low point; placed above (high) or below (low) and kept inside the chart */
function chMark(x,y,v,isHigh){var up=isHigh?y-7:y+13,anc="middle",xx=x;if(xx<PL+22){anc="start";xx=PL}else if(xx>CW-PR-22){anc="end";xx=CW-PR}
 if(isHigh&&up<PT+8)up=y+13;if(!isHigh&&up>CHH-CHB-2)up=y-7;
 return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="2.8" style="fill:var(--tx)"/><text x="'+xx.toFixed(1)+'" y="'+up.toFixed(1)+'" text-anchor="'+anc+'" font-size="11" font-weight="600" style="fill:var(--tx)">'+esc(axFmt(v))+'</text>'}
function chCross(){return '<g id="chx" style="display:none"><line id="chxl" x1="0" x2="0" y1="'+PT+'" y2="'+(CHH-CHB)+'" style="stroke:var(--mu)" stroke-width="1"/><circle id="chxd" cx="0" cy="0" r="4" style="fill:var(--card);stroke:var(--tx)" stroke-width="2"/></g>'}
function chLineSVG(p,days,label,startV){
 var ts=p.map(function(q){return q[0]}),ys=p.map(function(q){return q[1]}),x0=ts[0],x1=ts[ts.length-1];
 var rg=chRange(ys);if(!rg)return null;chSetPL(rg);
 var xs=ts.map(function(t){return PL+(t-x0)/((x1-x0)||1)*(CW-PL-PR)}),yy=ys.map(function(v){return CHY(v,rg)});
 var up=ys[ys.length-1]>=(isFinite(startV)?startV:ys[0]),col=up?"var(--chUp)":"var(--chDn)";
 var line=xs.map(function(x,i){return (i?"L":"M")+x.toFixed(1)+" "+yy[i].toFixed(1)}).join(" "),base=CHH-CHB;
 var area=line+" L"+xs[xs.length-1].toFixed(1)+" "+base+" L"+xs[0].toFixed(1)+" "+base+" Z";
 var hi=0,lo=0;ys.forEach(function(v,i){if(v>ys[hi])hi=i;if(v<ys[lo])lo=i});
 var last=xs.length-1;
 CHM={kind:"line",days:days,xs:xs,yy:yy,ts:ts,vals:ys,rg:rg};
 return '<svg viewBox="0 0 '+CW+' '+CHH+'" class="chsvg" role="img" aria-label="'+esc(label)+'" style="touch-action:pan-y">'+
  '<defs><linearGradient id="chg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" style="stop-color:'+col+'" stop-opacity=".22"/><stop offset="1" style="stop-color:'+col+'" stop-opacity="0"/></linearGradient></defs>'+
  chFrame(days,rg,xs,ts)+'<path d="'+area+'" fill="url(#chg)"/><path d="'+line+'" fill="none" style="stroke:'+col+'" stroke-width="2" stroke-linejoin="round" stroke-linecap="round"/>'+
  chMark(xs[hi],yy[hi],ys[hi],true)+chMark(xs[lo],yy[lo],ys[lo],false)+
  '<circle cx="'+xs[last].toFixed(1)+'" cy="'+yy[last].toFixed(1)+'" r="4" style="fill:'+col+';stroke:var(--card)" stroke-width="2"/>'+chCross()+'</svg>'}
function chCandleSVG(k,days,label){
 var ts=k.map(function(c){return c[0]}),n=k.length;
 var rg=chRange(k.map(function(c){return c[2]}).concat(k.map(function(c){return c[3]})));if(!rg)return null;chSetPL(rg);
 var slot=(CW-PL-PR)/n,bw=Math.max(2,Math.min(12,slot*0.62));
 var xs=k.map(function(c,i){return PL+slot*(i+.5)}),yc=k.map(function(c){return CHY(c[4],rg)});
 var hi=0,lo=0;k.forEach(function(c,i){if(c[2]>k[hi][2])hi=i;if(c[3]<k[lo][3])lo=i});
 CHM={kind:"candle",days:days,xs:xs,yy:yc,ts:ts,k:k,rg:rg};
 var g='';k.forEach(function(c,i){var up=c[4]>=c[1],col=up?"var(--chUp)":"var(--chDn)",cx=xs[i],yo=CHY(c[1],rg),cc=CHY(c[4],rg),top=Math.min(yo,cc),h=Math.max(1.2,Math.abs(cc-yo));
  g+='<line x1="'+cx.toFixed(1)+'" y1="'+CHY(c[2],rg).toFixed(1)+'" x2="'+cx.toFixed(1)+'" y2="'+CHY(c[3],rg).toFixed(1)+'" style="stroke:'+col+'" stroke-width="1.3"/><rect x="'+(cx-bw/2).toFixed(1)+'" y="'+top.toFixed(1)+'" width="'+bw.toFixed(1)+'" height="'+h.toFixed(1)+'" rx="1" style="fill:'+col+'"/>'});
 return '<svg viewBox="0 0 '+CW+' '+CHH+'" class="chsvg" role="img" aria-label="'+esc(label)+'" style="touch-action:pan-y">'+chFrame(days,rg,xs,ts)+g+
  chMark(xs[hi],CHY(k[hi][2],rg),k[hi][2],true)+chMark(xs[lo],CHY(k[lo][3],rg),k[lo][3],false)+chCross()+'</svg>'}

/* Touch or mouse over the chart: a crosshair, and the time and price under the finger. */
function chReadout(i){var m=CHM;if(!m)return;var svg=document.querySelector(".chsvg");if(!svg)return;
 var x=m.xs[i],y=m.yy[i],cx=svg.querySelector("#chx"),l=svg.querySelector("#chxl"),d=svg.querySelector("#chxd");
 if(cx){cx.style.display="";l.setAttribute("x1",x.toFixed(1));l.setAttribute("x2",x.toFixed(1));d.setAttribute("cx",x.toFixed(1));d.setAttribute("cy",y.toFixed(1))}
 var txt=m.kind==="line"?chTime(m.ts[i],m.days,true)+"  ·  "+chMoney(m.vals[i]):chTime(m.ts[i],m.days,true)+"\nO "+chMoney(m.k[i][1])+"   H "+chMoney(m.k[i][2])+"\nL "+chMoney(m.k[i][3])+"   C "+chMoney(m.k[i][4]);
 var r=$("chread");if(r){r.textContent=txt;r.style.visibility="visible"}}
function chReset(){if(CHM){var svg=document.querySelector(".chsvg");var cx=svg&&svg.querySelector("#chx");if(cx)cx.style.display="none"}var r=$("chread");if(r){r.textContent="";r.style.visibility="hidden"}}
function chIndexAt(svg,clientX){var m=CHM;if(!m)return -1;var rc=svg.getBoundingClientRect(),vx=(clientX-rc.left)*CW/(rc.width||CW),best=0,bd=1e9;
 m.xs.forEach(function(x,i){var dd=Math.abs(x-vx);if(dd<bd){bd=dd;best=i}});return best}
document.addEventListener("pointermove",function(e){var svg=e.target&&e.target.closest?e.target.closest(".chsvg"):null;if(!svg)return;var i=chIndexAt(svg,e.clientX);if(i>=0)chReadout(i)});
document.addEventListener("pointerdown",function(e){var svg=e.target&&e.target.closest?e.target.closest(".chsvg"):null;if(!svg)return;var i=chIndexAt(svg,e.clientX);if(i>=0)chReadout(i)});
document.addEventListener("pointerup",function(e){if(e.target&&e.target.closest&&e.target.closest(".chsvg"))chReset()});
document.addEventListener("pointercancel",chReset);
document.addEventListener("pointerout",function(e){var svg=e.target&&e.target.closest?e.target.closest(".chsvg"):null;if(svg&&(!e.relatedTarget||!e.relatedTarget.closest||!e.relatedTarget.closest(".chsvg")))chReset()});

async function chartSheet(sym,days){days=days||1;var name={SHM:"Shardeum",BTC:"Bitcoin",ETH:"Ethereum",BNB:"BNB",USDT:"Tether"}[sym]||((typeof TOP20!=="undefined"&&TOP20.filter(function(x){return x[2]===sym})[0])||[])[1]||sym;
 var CH_LINE_ICO='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="3 16 8.5 10.5 12.5 14.5 21 6"/></svg>';
 var CH_CANDLE_ICO='<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><line x1="7" y1="3" x2="7" y2="7"/><rect x="5" y="7" width="4" height="9" rx="1"/><line x1="7" y1="16" x2="7" y2="21"/><line x1="16" y1="5" x2="16" y2="9"/><rect x="14" y="9" width="4" height="8" rx="1"/><line x1="16" y1="17" x2="16" y2="20"/></svg>';
 function head(body,canCandle){var m=chMode();sheet('<div class="grab"></div><div class="chsh"><div class="sht">'+esc(name)+' · '+esc(t("chT"))+'</div>'+(canCandle?'<div class="chmode"><button class="'+(m==="line"?"on":"")+'" data-chm="line" data-chs="'+esc(sym)+'" data-chdd="'+days+'" aria-label="'+esc(t("chLine"))+'" title="'+esc(t("chLine"))+'">'+CH_LINE_ICO+'</button><button class="'+(m==="candle"?"on":"")+'" data-chm="candle" data-chs="'+esc(sym)+'" data-chdd="'+days+'" aria-label="'+esc(t("chCandle"))+'" title="'+esc(t("chCandle"))+'">'+CH_CANDLE_ICO+'</button></div>':'')+'</div><div class="chtabs">'+CHDAYS.map(function(d){return '<button class="f1'+(d===days?" on":"")+'" data-chd="'+d+'" data-chs="'+esc(sym)+'">'+esc(t("ch"+d))+'</button>'}).join("")+'</div>'+body+'<div class="note2" style="margin-top:10px">'+esc(t("chSrc"))+'</div>')}
 head('<div class="chbox"><div class="empty">'+esc(t("loading"))+'</div></div>',sym!=="USDT");
 try{var d=await chData(sym,days);if(!$("sheet").classList.contains("on")||!document.querySelector('[data-chs="'+sym+'"]'))return;
  var p=d.p,ys=p.map(function(x){return x[1]}),cand=chMode()==="candle"&&!!d.k,
   f=d.k?d.k[0][1]:ys[0],l=ys[ys.length-1],ch=(l-f)/f*100,up=ch>=0,
   hiV=cand?Math.max.apply(null,d.k.map(function(x){return x[2]})):Math.max.apply(null,ys),loV=cand?Math.min.apply(null,d.k.map(function(x){return x[3]})):Math.min.apply(null,ys);
  var svg=cand?chCandleSVG(d.k,days,name+" · "+t("chT")):chLineSVG(p,days,name+" · "+t("chT"),f);
  if(!svg||!isFinite(f)||!isFinite(l)||!(f>0)||!isFinite(hiV)||!isFinite(loV))throw 1;
  head('<div class="chnow"><div><small>'+esc(t("chStart"))+'</small><b>'+esc(chMoney(f))+'</b></div><div><small>'+esc(t("chNow"))+'</small><b>'+esc(chMoney(l))+'</b></div><span class="'+(up?"up2":"dn2")+'">'+(up?"+":"")+money(ch,"%")+'</span></div><div class="chread" id="chread"></div><div class="chbox">'+svg+'</div><div class="chhl"><span>'+esc(t("chHi"))+' <b>'+esc(chMoney(hiV))+'</b></span><span>'+esc(t("chLo"))+' <b>'+esc(chMoney(loV))+'</b></span></div>',!!d.k)}
 catch(e){if(document.querySelector('[data-chs="'+sym+'"]'))head('<div class="chbox"><div class="empty">'+esc(e===1?t("chFail"):t("chNo"))+'</div></div>',false)}}
document.addEventListener("click",function(e){var el=e.target.closest("[data-mkc],[data-chd],[data-chm]");if(!el)return;
 if(el.dataset.chm){rawSet("tz_chmode",el.dataset.chm==="candle"?"candle":null);chartSheet(el.dataset.chs,+el.dataset.chdd);return}
 if(el.dataset.chd){chartSheet(el.dataset.chs,+el.dataset.chd);return}var s=el.dataset.mkc;if(CHID[s]){var open=$("sheet").classList.contains("on");if(open)closeSheet();setTimeout(function(){chartSheet(s,1)},open?250:0)}});
