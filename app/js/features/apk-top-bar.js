/* Android shell only (the page has the bridge `TazveraApp`). The native top bar shows the wallet name
   and the scan, bell and ☰ buttons, so the web header row is hidden there. The native buttons press the
   same web buttons. In a browser this file does nothing. Nothing is stored or sent. */
(function(){
 if(!window.TazveraApp) return;
 document.documentElement.classList.add("tz-app");
 /* the wallet picture as a small PNG (the shell cannot draw SVG); sent once per address */
 var lastAv=null;
 function avatarPng(addr,cb){
  var svg=identicon(addr,72); if(!svg){ cb(""); return }
  var img=new Image();
  img.onload=function(){ try{ var c=document.createElement("canvas"); c.width=72; c.height=72; c.getContext("2d").drawImage(img,0,0,72,72); cb((c.toDataURL("image/png").split(",")[1])||"") }catch(e){ cb("") } };
  img.onerror=function(){ if(window.tzLog)tzLog("avatar: picture failed"); cb("") };
  img.src="data:image/svg+xml;base64,"+btoa(unescape(encodeURIComponent(svg)));
 }
 function lockShowing(){ return !!document.querySelector("#app [data-pk]") }
 function push(){
  /* the native bar hides only while the real PIN keypad is on screen (data-pk exists only there),
     not from the unlock flag: a stale flag used to hide the bar while the wallet was open */
  try{ TazveraApp.setBarShown(!lockShowing() && !!S.addr) }catch(e){}
  try{ TazveraApp.setTitle(String(wName())); TazveraApp.setBadge(!!annUnread()) }catch(e){}
  /* the bar follows the page colour: dark when the page background is dark */
  try{ var m=getComputedStyle(document.body).backgroundColor.match(/\d+/g); TazveraApp.setDark(!!m && (+m[0]+ +m[1]+ +m[2])<300) }catch(e){}
  if(S.addr!==lastAv){ lastAv=S.addr; avatarPng(S.addr,function(b){ try{ TazveraApp.setAvatar(b) }catch(e){} }) }
 }
 /* render() is defined later (30-render-boot.js), so it is not wrapped here: that file wraps it after
    render exists and calls this after every render. Title and picture follow every change of wallet or name. */
 window.tzTopBarPush=push;
 push();
 /* the page changes without always calling render (sheets open and close, the PIN screen appears, unlock):
    after any change in the body the bar state is sent again, once per frame at most */
 var queued=false;
 try{ new MutationObserver(function(){ if(queued)return; queued=true; requestAnimationFrame(function(){ queued=false; push() }) })
   .observe(document.body,{childList:true,subtree:true}) }catch(e){}
})();
