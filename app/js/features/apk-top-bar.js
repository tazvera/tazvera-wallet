/* Android shell only (the page has the bridge `TazveraApp`). The native top bar shows the wallet name
   and the scan, bell and ☰ buttons, so the web header row is hidden there. The native buttons press the
   same web buttons. In a browser this file does nothing. Nothing is stored or sent. */
(function(){
 if(!window.TazveraApp) return;
 document.documentElement.classList.add("tz-app");
 function push(){ try{ TazveraApp.setTitle(String(wName())); TazveraApp.setBadge(!!annUnread()) }catch(e){} }
 var orig=window.render;
 if(typeof orig==="function"){ window.render=function(){ var r=orig.apply(this,arguments); push(); return r }; }
 push();
})();
