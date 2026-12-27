/* Tazvera icon set. Drawn in-house on a 24 px grid with one stroke width (2) and round ends, so every icon
   matches. No outside icon packs, logos or brand marks. Use: tzIcon("back", 22) returns an inline SVG string. */
"use strict";
var TZ_ICONS=(function(){
  var P={
    back:'<path d="M15 5l-7 7 7 7"/>',
    close:'<path d="M6 6l12 12M18 6L6 18"/>',
    search:'<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>',
    swap:'<path d="M7 19V6M7 6L4 9M7 6l3 3"/><path d="M17 5v13M17 18l-3-3M17 18l3-3"/>',
    chevron:'<path d="M6 9l6 6 6-6"/>',
    info:'<circle cx="12" cy="12" r="9"/><path d="M12 11v5.5"/><path d="M12 7.5v.01"/>',
    check:'<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    alert:'<path d="M12 4l9 16H3z"/><path d="M12 10v4.5"/><path d="M12 17.5v.01"/>',
    lp:'<circle cx="9" cy="12" r="5"/><circle cx="15" cy="12" r="5"/>',
    farm:'<path d="M12 20v-7"/><path d="M12 13c0-3.5 2.5-5.5 6-5.5 0 3.5-2.5 5.5-6 5.5z"/><path d="M12 15c0-3.5-2.5-5.5-6-5.5 0 3.5 2.5 5.5 6 5.5z"/>',
    stake:'<path d="M12 4l8 4-8 4-8-4z"/><path d="M4 12l8 4 8-4"/><path d="M4 16l8 4 8-4"/>',
    settings:'<path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/>',
    history:'<path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3"/><path d="M4 5v4h4"/><path d="M12 8v4.5l3 2"/>',
    wallet:'<rect x="3" y="6" width="18" height="13" rx="3"/><path d="M16 12.5h2"/>',
    plus:'<path d="M12 5v14M5 12h14"/>'
  };
  return P;
})();
function tzIcon(name,size){
  var body=TZ_ICONS[name];
  if(!body)return "";
  var s=size||22;
  return '<svg xmlns="http://www.w3.org/2000/svg" width="'+s+'" height="'+s+'" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">'+body+'</svg>';
}
