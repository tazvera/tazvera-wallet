/* Tazvera wallet · app/js/03-identicon.js · MIT License · https://github.com/tazvera/tazvera-wallet */
"use strict";
/* A small picture unique to each address: the colours, the pattern and the background shape all come from
   the address, so one address always gives the same picture. No library: a hash (FNV-1a) seeds a small
   generator (mulberry32).  */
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
/* Ten colour pairs: each pair is a light background and a family of three shades (dark, middle, light).
   The address picks one pair; each of the four cells picks one shade, so 10 x 3^4 = 810 looks in all.
   The picture is a rounded square with a 2 x 2 grid of rounded cells. */
var ID_HUES=[145,215,275,25,178,330,245,42,85,0];
/* the picture as SVG markup; "" when the address is not a valid 20-byte address */
function identicon(addr, size){
  /* a Solana address (base58, case matters) is drawn from its own text */
  var raw = String(addr || "");
  var sol = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/.test(raw);
  var a = sol ? raw : raw.toLowerCase().replace(/^0x/, "");
  if(!sol && !/^[0-9a-f]{40}$/.test(a)) return "";
  var rnd = idRand(idHash(a));
  var hue = ID_HUES[Math.floor(rnd() * ID_HUES.length)];
  var bg = "hsl(" + hue + ",70%,93%)";
  var shades = ["hsl(" + hue + ",60%,34%)", "hsl(" + hue + ",58%,52%)", "hsl(" + hue + ",55%,72%)"];
  var cells = [[8, 8], [54, 8], [8, 54], [54, 54]];
  var out = [];
  for(var i = 0; i < 4; i++){
    var k = Math.floor(rnd() * 3);
    out.push('<rect x="' + cells[i][0] + '" y="' + cells[i][1] + '" width="38" height="38" rx="10.6" fill="' + shades[k] + '"/>');
  }
  var px = String(size);
  return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" width="' + px + '" height="' + px + '" aria-hidden="true" focusable="false">' +
    '<rect width="100" height="100" rx="25" fill="' + bg + '"/>' + out.join("") + '</svg>';
}
/* the avatar inside a .av circle: the picture when the address is valid, otherwise the old first letter */
function avatarHTML(addr, letter){
  var svg = identicon(addr, "100%");
  return svg || esc(letter || "W");
}
