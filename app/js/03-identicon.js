/* Tazvera wallet · app/js/03-identicon.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* A small picture unique to each address: the colours, the pattern and the background shape all come from
   the address, so one address always gives the same picture. No library: a hash (FNV-1a) seeds a small
   generator (mulberry32). A 5 x 5 pattern is mirrored so it looks like a face of a coin. */
function idHash(s){
  var h = 0x811c9dc5;
  for(var i = 0; i < s.length; i++){ h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return h >>> 0;
}
function idRand(seed){
  var a = seed | 0;
  return function(){
    a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* the picture as SVG markup; "" when the address is not a valid 20-byte address */
function identicon(addr, size){
  var a = String(addr || "").toLowerCase().replace(/^0x/, "");
  if(!/^[0-9a-f]{40}$/.test(a)) return "";
  var rnd = idRand(idHash(a));
  var hue = Math.floor(rnd() * 360);
  var hue2 = (hue + 120 + Math.floor(rnd() * 120)) % 360;
  var round = rnd() < 0.5 ? 0 : 1.2;
  var on = [];
  for(var y = 0; y < 5; y++){
    for(var x = 0; x < 3; x++){
      if(rnd() < 0.5){
        on.push('<rect x="' + x + '" y="' + y + '" width="1" height="1"/>');
        if(x !== 2) on.push('<rect x="' + (4 - x) + '" y="' + y + '" width="1" height="1"/>');
      }
    }
  }
  var px = String(size);
  return '<svg viewBox="0 0 5 5" width="' + px + '" height="' + px + '" aria-hidden="true" focusable="false">' +
    '<rect width="5" height="5" rx="' + round + '" fill="hsl(' + hue + ',45%,88%)"/>' +
    '<g fill="hsl(' + hue2 + ',62%,40%)">' + on.join("") + '</g></svg>';
}
/* the avatar inside a .av circle: the picture when the address is valid, otherwise the old first letter */
function avatarHTML(addr, letter){
  var svg = identicon(addr, "100%");
  return svg || esc(letter || "W");
}
