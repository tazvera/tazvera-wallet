Object.assign(L.en,{menuBack:"Back"});Object.assign(L.hi,{menuBack:"वापस"});
/* ☰ menu: a full-screen list from the wallet header. Each row reuses the action that already exists
   (tabs, scan, networks, about, lock), so nothing new runs. Nothing is stored or sent. */
var TM=(function(){
 var root=null;
 function row(icn,label,attr,extra){
  return '<button class="mrow" '+attr+'><span class="mi">'+ic(icn,20)+'</span><b>'+esc(label)+'</b>'+(extra||'')+'<span class="mch">'+ic("right",16)+'</span></button>';
 }
 function tile(icn,label,attr){
  return '<button class="mtile" '+attr+'>'+ic(icn,22)+'<span>'+esc(label)+'</span></button>';
 }
 function html(){
  return '<div class="mtb"><button class="ib" data-menu-close="1" aria-label="'+esc(t("menuBack"))+'">'+ic("back",20)+'</button><b>'+esc(t("menuT"))+'</b><span style="width:40px" aria-hidden="true"></span></div>'+
   '<div class="mtiles">'+tile("act",t("act"),'data-tab="act"')+tile("scan",t("menuScan"),'data-scan="1"')+'</div>'+
   '<div class="mday">'+esc(t("menuManage"))+'</div><div class="mcard">'+
     row("cog",t("set"),'data-tab="set"')+
     row("globe",t("network"),'data-net="1"','<em>'+esc(N().name)+'</em>')+
     row("sites",t("wcsT"),'data-wcsites="1"')+
     (window.TazveraApp?row("dapps",t("menuDapps"),'data-apps="1"'):'')+
   '</div>'+
   '<div class="mday">'+esc(t("menuRes"))+'</div><div class="mcard">'+
     row("bell",t("notif"),'data-bell="1"',annUnread()?'<span class="mdot"></span>':'')+
     row("info",t("aboutT"),'data-about="1"')+
     row("globe",t("ecoTitle"),'data-ecosystem="1"')+
     row("info",t("tzdT"),'data-tzdev="1"')+
     row("life",t("helpC"),'data-tab="helpc"')+
   '</div>';
 }
 function ensure(){
  if(root) return root;
  root=document.createElement("div");
  root.id="menuScr"; root.setAttribute("role","dialog"); root.setAttribute("aria-modal","true");
  document.body.appendChild(root);
  /* a tap on any row closes the menu; the row's own action still runs from the page's handler */
  root.addEventListener("click",function(e){
   /* the Android shell's verified-dApp list (a native dialog) */
   if(e.target.closest("[data-apps]")&&window.TazveraApp){try{TazveraApp.chooseDapp()}catch(x){}}
   if(e.target.closest("[data-menu-close]")||e.target.closest("button.mrow,button.mtile")) close();
  });
  return root;
 }
 function open(){
  var r=ensure(); r.innerHTML=html(); r.classList.add("on"); document.body.classList.add("noscroll"); tzSheetFlag(true);
 }
 function close(){
  if(root){ root.classList.remove("on"); document.body.classList.remove("noscroll"); tzSheetFlag(false) }
 }
 return {open:open,close:close,html:html};
})();
document.addEventListener("click",function(e){
 if(e.target.closest("[data-menu]")){ TM.open(); }
});
/* Used by the Android top bar when the page has no ☰ button in its header (Explore, dApps, Learn and the other pages). */
window.tzOpenMenu=function(){ TM.open() };
