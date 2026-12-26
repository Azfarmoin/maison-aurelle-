// Stylised product illustrations (NOT photographs). Each draw(c) returns SVG in a 1000x1000 local space, floor at y=880.
const clamp = (v) => Math.max(0, Math.min(255, v));
const rgb = (h) => { h = h.replace("#", ""); return [0, 2, 4].map((i) => parseInt(h.substr(i, 2), 16)); };
const mix = (h, t, k) => "#" + rgb(h).map((v) => Math.round(clamp(v + (t - v) * k)).toString(16).padStart(2, "0")).join("");
const L = (h, k) => mix(h, 255, k), D = (h, k) => mix(h, 0, k);
let uid = 0; const id = (p) => `${p}${++uid}`;
const grad = (c, dir = "h") => { const g = id("g"); const [x2, y2] = dir === "h" ? [1, 0] : [0, 1]; return { id: g, def: `<linearGradient id="${g}" x1="0" y1="0" x2="${x2}" y2="${y2}"><stop offset="0" stop-color="${L(c, .16)}"/><stop offset=".55" stop-color="${c}"/><stop offset="1" stop-color="${D(c, .26)}"/></linearGradient>` }; };
const fill = (c, dir) => { const g = grad(c, dir); return { f: `fill="url(#${g.id})"`, d: g.def }; };
const stitch = (c) => `stroke="${D(c, .3)}" stroke-width="2.4" stroke-dasharray="9 7" fill="none" opacity=".7"`;
const gloss = `<linearGradient id="gl" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".0"/><stop offset=".25" stop-color="#fff" stop-opacity=".35"/><stop offset=".45" stop-color="#fff" stop-opacity="0"/></linearGradient>`;

function coat(c, o = {}) { const { hem = 860, hood, fur, belt = true, flare = 0 } = o; const a = fill(c); const dk = D(c, .3);
  return { d: a.d + gloss, w: 560, body: `
  <path ${a.f} d="M380 150 L440 128 Q500 160 560 128 L620 150 L705 195 L765 520 L712 540 L690 330 L ${700 + flare} ${hem} L ${300 - flare} ${hem} L310 330 L288 540 L235 520 L295 195 Z"/>
  <path d="M440 128 L500 ${belt ? 430 : 400} L560 128 Q500 175 440 128" fill="${dk}" opacity=".55"/>
  ${hood ? `<path d="M380 150 Q500 40 620 150 Q500 120 380 150" fill="${D(c, .22)}"/>` : ""}${fur ? `<path d="M380 150 Q500 90 620 150 Q560 190 500 175 Q440 190 380 150" fill="${L(c, .5)}"/>` : ""}
  ${belt ? `<rect x="304" y="470" width="392" height="34" fill="${D(c, .18)}"/><rect x="470" y="462" width="60" height="50" rx="6" fill="${D(c, .32)}"/><path d="M488 512 L470 640 L500 640 L508 512 Z M512 512 L532 630 L560 626 L530 512Z" fill="${D(c, .22)}"/>` : ""}
  ${[300, 360, 420].map((y) => `<circle cx="${y === 300 ? 520 : 515}" cy="${y + 40}" r="9" fill="${D(c, .45)}"/>`).join("")}
  <path d="M312 520 L312 ${hem - 20}" stroke="${L(c, .25)}" stroke-width="3" opacity=".5" fill="none"/>
  <path d="M440 330 L330 520 M560 330 L670 520" stroke="${D(c, .2)}" stroke-width="2" opacity=".5" fill="none"/>
  <rect x="236" y="190" width="120" height="${hem - 190}" fill="url(#gl)" opacity=".7"/>`, detail: [500, 280] }; }

function knit(c, o = {}) { const { neck = "round", cardigan, vest, len = 700, skirt } = o; const a = fill(c); const rib = D(c, .16);
  const nk = { round: `<path d="M420 150 Q500 215 580 150 L580 165 Q500 235 420 165Z" fill="${rib}"/>`, turtle: `<rect x="420" y="95" width="160" height="80" rx="30" fill="${rib}"/><path d="M430 120h140M430 140h140" stroke="${D(c, .3)}" opacity=".5" stroke-width="2"/>`, v: `<path d="M420 150 L500 270 L580 150 L570 150 L500 250 L430 150Z" fill="${rib}"/>`, hood: `<path d="M400 150 Q500 40 600 150 Q500 200 400 150Z" fill="${D(c, .2)}"/>` }[neck];
  return { d: a.d + gloss, w: 540, body: `
  <path ${a.f} d="${vest || skirt ? `M380 160 L420 148 Q500 190 580 148 L620 160 ${vest ? "L640 200 L640" : "L735 210 L790 560 L728 576 L690 330 L690"} ${len} ${skirt ? "L760 860 L240 860 L" : "L"}310 ${len} ${vest ? "L360 200Z" : "L272 576 L210 560 L265 210Z"}` : `M380 160 L420 148 Q500 190 580 148 L620 160 Q690 175 735 215 L792 560 Q762 586 728 578 L692 345 Q696 520 690 ${len} Q500 ${len + 16} 310 ${len} Q304 520 308 345 L272 578 Q238 586 208 560 L265 215 Q310 175 380 160Z`}"/>
  ${nk}${cardigan ? `<path d="M500 235 V${len}" stroke="${D(c, .35)}" stroke-width="3"/>${[300, 400, 500, 600].filter((y) => y < len - 40).map((y) => `<circle cx="512" cy="${y}" r="8" fill="${D(c, .5)}"/>`).join("")}` : ""}
  <path d="M310 ${len - 34} Q500 ${len - 18} 690 ${len - 34} L690 ${len} Q500 ${len + 16} 310 ${len}Z" fill="${skirt ? "none" : rib}"/>${Array.from({ length: skirt ? 0 : 26 }, (_, i) => `<path d="M${322 + i * 14.5} ${len - 28} V${len - 2}" stroke="${D(c, .35)}" stroke-width="1.6" opacity=".45"/>`).join("")}${!vest ? `<rect x="214" y="540" width="62" height="30" fill="${rib}" transform="rotate(-9 245 555)"/><rect x="724" y="540" width="62" height="30" fill="${rib}" transform="rotate(9 755 555)"/>` : ""}
  ${Array.from({ length: 14 }, (_, i) => `<path d="M${330 + i * 28} 230 V${len - 40}" stroke="${D(c, .12)}" stroke-width="1.5" opacity=".35"/>`).join("")}
  <rect x="268" y="205" width="110" height="${len - 200}" fill="url(#gl)" opacity=".6"/>`, detail: [500, 190] }; }

function scarf(c) { const a = fill(c, "v"); return { d: a.d, w: 520, body: `
  <path ${a.f} d="M340 160 Q500 120 660 160 L700 700 Q500 740 300 700Z"/><path d="M300 700 q-8 70 0 90 M330 705 v85 M360 710 v85 M390 714 v85 M420 718 v85 M450 720 v85 M480 722 v85 M510 722 v85 M540 720 v85 M570 718 v85 M600 714 v85 M630 710 v85 M660 705 v85 M690 700 v85" stroke="${c}" stroke-width="6" stroke-linecap="round"/>
  <path d="M340 160 Q500 230 660 160 L650 250 Q500 320 350 250Z" fill="${D(c, .18)}" opacity=".7"/>${Array.from({ length: 10 }, (_, i) => `<path d="M${350 + i * 30} 280 V700" stroke="${D(c, .15)}" stroke-width="2" opacity=".4"/>`).join("")}`, detail: [500, 400] }; }

function handbag(c) { const a = fill(c); return { d: a.d + gloss, w: 480, body: `
  <path d="M390 430 Q390 250 500 250 Q610 250 610 430" fill="none" stroke="${D(c, .3)}" stroke-width="22" stroke-linecap="round"/>
  <path ${a.f} d="M290 430 H710 L740 800 Q740 830 710 830 H290 Q260 830 260 800Z"/><path d="M290 430 H710 L704 520 H296Z" fill="${D(c, .14)}" opacity=".55"/>
  <rect x="470" y="490" width="60" height="64" rx="8" fill="#c9a96a"/><rect x="488" y="506" width="24" height="32" rx="5" fill="#8a6f3a"/>
  <path d="M286 450 L268 800 M714 450 L732 800" ${stitch(c)}/><rect x="262" y="430" width="120" height="400" fill="url(#gl)" opacity=".6"/>`, detail: [500, 520] }; }
function bucket(c) { const a = fill(c); return { d: a.d + gloss, w: 460, body: `
  <path d="M330 330 Q500 60 670 330" fill="none" stroke="${D(c, .3)}" stroke-width="18" stroke-linecap="round"/>
  <path ${a.f} d="M300 360 Q500 300 700 360 L670 800 Q500 850 330 800Z"/><ellipse cx="500" cy="352" rx="200" ry="40" fill="${D(c, .35)}"/>
  <path d="M310 400 Q500 450 690 400" stroke="${D(c, .4)}" stroke-width="10" fill="none"/><circle cx="500" cy="440" r="12" fill="#c9a96a"/>
  <rect x="300" y="360" width="100" height="440" fill="url(#gl)" opacity=".6"/>`, detail: [500, 440] }; }
function hobo(c) { const a = fill(c); return { d: a.d + gloss, w: 520, body: `
  <path d="M330 480 Q300 140 500 140 Q700 140 670 480" fill="none" stroke="${D(c, .3)}" stroke-width="26" stroke-linecap="round"/>
  <path ${a.f} d="M230 520 Q260 410 500 420 Q740 410 770 520 Q790 720 640 800 Q500 850 360 800 Q210 720 230 520Z"/><path d="M260 480 Q500 560 740 480" stroke="${D(c, .35)}" stroke-width="5" fill="none"/>
  <rect x="470" y="540" width="60" height="22" rx="6" fill="#c9a96a"/>`, detail: [500, 500] }; }
function duffle(c) { const a = fill(c); return { d: a.d + gloss, w: 640, body: `
  <path d="M340 440 Q340 300 500 300 Q660 300 660 440" fill="none" stroke="${D(c, .3)}" stroke-width="20"/>
  <path ${a.f} d="M180 440 Q180 400 220 400 H780 Q820 400 820 440 V740 Q820 800 770 800 H230 Q180 800 180 740Z"/><path d="M200 470 H800" stroke="${D(c, .4)}" stroke-width="5"/><rect x="470" y="460" width="60" height="34" rx="6" fill="#c9a96a"/>
  <path d="M200 440 V780 M800 440 V780" ${stitch(c)}/><rect x="180" y="400" width="150" height="400" fill="url(#gl)" opacity=".5"/>`, detail: [500, 470] }; }
function clutch(c) { const a = fill(c); return { d: a.d + gloss, w: 560, body: `
  <path ${a.f} d="M220 450 H780 Q800 450 800 470 V760 Q800 780 780 780 H220 Q200 780 200 760 V470 Q200 450 220 450Z"/><path d="M200 470 L500 640 L800 470 Z" fill="${D(c, .14)}"/><path d="M200 470 L500 640 L800 470" fill="none" ${stitch(c)}/><circle cx="500" cy="632" r="16" fill="#c9a96a"/>
  <rect x="200" y="450" width="140" height="330" fill="url(#gl)" opacity=".55"/>`, detail: [500, 600] }; }
function slg(c, o = {}) { const { w = 540, h = 340, zip, snap, fold } = o; const a = fill(c); const x = 500 - w / 2, y = 620 - h / 2; return { d: a.d + gloss, w: w / 2 + 60, body: `
  <rect ${a.f} x="${x}" y="${y}" width="${w}" height="${h}" rx="26"/>${fold ? `<path d="M500 ${y} V${y + h}" stroke="${D(c, .35)}" stroke-width="4"/>` : ""}
  <rect x="${x + 16}" y="${y + 16}" width="${w - 32}" height="${h - 32}" rx="18" ${stitch(c)}/>
  ${zip ? `<path d="M${x + 30} ${y + 70} H${x + w - 30}" stroke="${D(c, .5)}" stroke-width="8"/><rect x="${x + w - 110}" y="${y + 54}" width="48" height="34" rx="8" fill="#c9a96a"/>` : ""}${snap ? `<circle cx="500" cy="${y + h / 2}" r="16" fill="#c9a96a"/>` : ""}
  <rect x="${x}" y="${y}" width="${w * .25}" height="${h}" fill="url(#gl)" opacity=".6"/>`, detail: [500, 620] }; }

function wood(c) { const a = fill(c); return a; }
function chair(c) { const a = fill(c); const wd = "#a47b50"; return { d: a.d + gloss, w: 520, body: `
  <path d="M300 430 L270 860 M700 430 L730 860 M330 650 L310 860 M670 650 L690 860" stroke="${wd}" stroke-width="22" stroke-linecap="round"/>
  <path ${a.f} d="M290 240 Q290 200 340 200 H660 Q710 200 710 240 V470 H290Z"/><rect ${a.f} x="250" y="470" width="500" height="170" rx="46"/><path d="M290 470 H710" stroke="${D(c, .3)}" stroke-width="4"/><rect x="250" y="470" width="130" height="170" rx="46" fill="url(#gl)"/>`, detail: [500, 480] }; }
function table(c, o = {}) { const { drawer = true, h = 560, w = 700 } = o; const wd = c; const a = fill(wd, "v"); const top = 880 - h; return { d: a.d + gloss, w: w / 2 + 40, body: `
  <rect ${a.f} x="${500 - w / 2}" y="${top}" width="${w}" height="34" rx="6"/>${[0, 1].map((s) => `<rect x="${s ? 500 + w / 2 - 70 : 500 - w / 2 + 40}" y="${top + 34}" width="30" height="${h - 34}" fill="${D(wd, .18)}"/>`).join("")}
  ${drawer ? `<rect x="${500 - w / 2 + 80}" y="${top + 34}" width="${w - 160}" height="70" fill="${D(wd, .1)}"/><rect x="470" y="${top + 62}" width="60" height="10" rx="5" fill="#c9a96a"/>` : ""}<rect x="${500 - w / 2}" y="${top}" width="${w * .3}" height="34" fill="url(#gl)" opacity=".6"/>`, detail: [500, top + 20] }; }
function sideboard(c) { const a = fill(c); const dk = D(c, .15); return { d: a.d + gloss, w: 640, body: `
  <rect ${a.f} x="180" y="560" width="640" height="260" rx="10"/>${[0, 1, 2].map((i) => `<rect x="${200 + i * 207}" y="580" width="193" height="220" fill="${dk}"/><circle cx="${i === 1 ? 500 : 200 + i * 207 + 170}" cy="690" r="8" fill="#c9a96a"/>`).join("")}
  <path d="M230 820 L220 880 M770 820 L780 880" stroke="${D(c, .35)}" stroke-width="16" stroke-linecap="round"/><rect x="180" y="560" width="160" height="260" fill="url(#gl)"/>`, detail: [500, 640] }; }
function sofa(c) { const a = fill(c); const dk = D(c, .12); return { d: a.d + gloss, w: 680, body: `
  <rect ${a.f} x="170" y="420" width="660" height="240" rx="50"/><rect x="130" y="500" width="110" height="260" rx="40" fill="${dk}"/><rect x="760" y="500" width="110" height="260" rx="40" fill="${dk}"/>
  <rect ${a.f} x="230" y="560" width="540" height="200" rx="30"/><path d="M410 570 V760 M590 570 V760" stroke="${D(c, .35)}" stroke-width="4"/>
  <path d="M200 760 L196 830 M800 760 L804 830" stroke="${D(c, .5)}" stroke-width="16"/><rect x="170" y="420" width="190" height="240" rx="50" fill="url(#gl)"/>`, detail: [500, 560] }; }
function bookcase(c) { const a = fill(c); const cols = ["#8a8f86", "#c4452b", "#d9d4c4", "#3a4a42", "#a47b50"]; return { d: a.d, w: 400, body: `
  <rect ${a.f} x="300" y="130" width="400" height="750" rx="6"/><rect x="322" y="150" width="356" height="710" fill="${D(c, .35)}"/>
  ${[150, 330, 510, 690].map((y, r) => `<rect x="322" y="${y + 174}" width="356" height="14" fill="${c}"/>${Array.from({ length: 7 }, (_, i) => `<rect x="${334 + i * 46}" y="${y + 40 + ((i * 13 + r * 7) % 40)}" width="${28 + (i % 3) * 6}" height="${134 - ((i * 13 + r * 7) % 40)}" fill="${cols[(i + r) % 5]}" opacity=".9"/>`).join("")}`).join("")}`, detail: [500, 300] }; }
function stool(c) { const a = fill(c); return { d: a.d + gloss, w: 360, body: `
  <path d="M390 580 L350 870 M610 580 L650 870 M500 600 L500 870" stroke="${D(c, .25)}" stroke-width="22" stroke-linecap="round"/><ellipse cx="500" cy="560" rx="200" ry="44" ${a.f}/><rect x="300" y="556" width="400" height="44" ${a.f}/><ellipse cx="500" cy="556" rx="200" ry="40" fill="${L(c, .14)}"/>`, detail: [500, 560] }; }

function vase(c) { const a = fill(c); return { d: a.d + gloss, w: 340, body: `
  <path ${a.f} d="M440 230 Q440 190 460 190 H540 Q560 190 560 230 Q560 300 640 420 Q720 560 640 720 Q600 860 500 860 Q400 860 360 720 Q280 560 360 420 Q440 300 440 230Z"/>
  <ellipse cx="500" cy="190" rx="60" ry="14" fill="${D(c, .45)}"/><path d="M360 560 Q500 600 640 560" stroke="${D(c, .2)}" stroke-width="3" fill="none" opacity=".6"/><path d="M360 640 Q500 680 640 640" stroke="${D(c, .2)}" stroke-width="3" fill="none" opacity=".6"/><rect x="340" y="260" width="110" height="600" fill="url(#gl)" opacity=".7"/>`, detail: [500, 560] }; }
function throwBlanket(c) { const a = fill(c, "v"); const st = D(c, .25); return { d: a.d, w: 560, body: `
  <rect ${a.f} x="220" y="600" width="560" height="110" rx="10"/><rect ${a.f} x="240" y="690" width="520" height="110" rx="10"/><rect ${a.f} x="260" y="780" width="480" height="100" rx="10"/>
  ${[220, 240, 260].map((x, i) => `<path d="M${x} ${[655, 745, 830][i]} H${1000 - x}" stroke="${st}" stroke-width="10" opacity=".5"/>`).join("")}${Array.from({ length: 28 }, (_, i) => `<path d="M${220 + i * 20} 710 v28" stroke="${c}" stroke-width="4" opacity=".8"/>`).join("")}`, detail: [500, 700] }; }
function candles(c) { const a = fill(c, "v"); return { d: a.d, w: 440, body: [[340, 520], [500, 400], [660, 580]].map(([x, y]) => `<rect ${a.f} x="${x - 46}" y="${y}" width="92" height="${880 - y}" rx="10"/><path d="M${x} ${y - 6} v-22" stroke="#3a2a1a" stroke-width="4"/><path d="M${x} ${y - 70} Q${x + 26} ${y - 40} ${x} ${y - 24} Q${x - 26} ${y - 40} ${x} ${y - 70}Z" fill="#f2b14a"/><circle cx="${x}" cy="${y - 44}" r="34" fill="#f7d58a" opacity=".25"/>`).join(""), detail: [500, 420] }; }
function bedding(c) { const a = fill(c, "v"); return { d: a.d, w: 560, body: `
  <rect ${a.f} x="220" y="600" width="560" height="130" rx="22"/><rect ${a.f} x="240" y="710" width="520" height="130" rx="22"/><rect x="300" y="440" width="400" height="180" rx="50" fill="${L(c, .12)}"/><path d="M300 530 Q500 570 700 530" stroke="${D(c, .2)}" stroke-width="3" fill="none"/>
  ${[0, 1, 2, 3].map((i) => `<path d="M240 ${640 + i * 30} H760" stroke="${D(c, .15)}" stroke-width="2" opacity=".5"/>`).join("")}`, detail: [500, 520] }; }
function tray(c) { const a = fill(c, "v"); return { d: a.d, w: 560, body: `
  <ellipse cx="500" cy="760" rx="340" ry="90" fill="${D(c, .3)}"/><ellipse cx="500" cy="742" rx="340" ry="90" fill="${L(c, .08)}"/><ellipse cx="500" cy="746" rx="300" ry="72" ${a.f}/>
  ${[0, 1, 2, 3].map((i) => `<path d="M${260 + i * 130} ${700 + (i % 2) * 20} Q${340 + i * 110} 750 ${300 + i * 140} 790" stroke="${D(c, .35)}" stroke-width="2" fill="none" opacity=".5"/>`).join("")}<ellipse cx="400" cy="720" rx="90" ry="16" fill="#fff" opacity=".25"/>`, detail: [500, 740] }; }
function carafe(c) { const g = c; return { d: "", w: 460, body: `
  <path d="M440 260 H560 L580 380 Q680 480 660 720 Q650 860 500 860 Q350 860 340 720 Q320 480 420 380Z" fill="${L(g, .55)}" opacity=".5" stroke="${D(g, .15)}" stroke-width="3"/><path d="M360 640 Q500 600 640 640 Q650 840 500 850 Q350 840 360 640Z" fill="${g}" opacity=".35"/><rect x="450" y="230" width="100" height="34" rx="6" fill="${D(g, .2)}" opacity=".7"/>
  <path d="M740 700 L730 860 H820 L810 700Z" fill="${L(g, .55)}" opacity=".5" stroke="${D(g, .15)}" stroke-width="3"/><path d="M200 700 L190 860 H280 L270 700Z" fill="${L(g, .55)}" opacity=".5" stroke="${D(g, .15)}" stroke-width="3"/>`, detail: [500, 560] }; }

function dropper(c) { const a = fill(c); return { d: a.d + gloss, w: 240, body: `
  <rect x="470" y="190" width="60" height="110" rx="26" fill="#2b2b28"/><rect x="455" y="290" width="90" height="46" rx="6" fill="#8a8a82"/><path ${a.f} d="M380 440 Q380 340 455 336 H545 Q620 340 620 440 V820 Q620 860 580 860 H420 Q380 860 380 820Z"/>
  <rect x="410" y="520" width="180" height="230" rx="6" fill="#f2f1ea"/><path d="M430 570 H570 M430 600 H540 M430 700 H520" stroke="#8a8a82" stroke-width="5"/><rect x="390" y="350" width="60" height="500" fill="url(#gl)" opacity=".9"/>`, detail: [500, 600] }; }
function jar(c, wide) { const a = fill(c); const w = wide ? 460 : 380; return { d: a.d + gloss, w: w / 2 + 40, body: `
  <rect ${a.f} x="${500 - w / 2}" y="600" width="${w}" height="260" rx="40"/><rect x="${500 - w / 2 - 6}" y="500" width="${w + 12}" height="120" rx="22" fill="#d8d3c6"/><path d="M${500 - w / 2} 560 H${500 + w / 2}" stroke="#a89f88" stroke-width="3"/>
  <rect x="${500 - w / 2 + 40}" y="690" width="${w - 80}" height="110" rx="6" fill="#f2f1ea"/><path d="M${500 - w / 2 + 60} 735 H${500 + w / 2 - 60} M${500 - w / 2 + 60} 765 H${500 + 40}" stroke="#8a8a82" stroke-width="5"/><rect x="${500 - w / 2}" y="600" width="70" height="260" fill="url(#gl)" opacity=".8"/>`, detail: [500, 700] }; }
function pump(c) { const a = fill(c); return { d: a.d + gloss, w: 240, body: `
  <rect x="478" y="150" width="44" height="90" rx="10" fill="#d8d3c6"/><path d="M440 160 H540 Q580 160 580 190 H440Z" fill="#d8d3c6"/><rect x="470" y="240" width="60" height="70" fill="#a89f88"/><path ${a.f} d="M370 380 Q370 310 440 310 H560 Q630 310 630 380 V820 Q630 860 590 860 H410 Q370 860 370 820Z"/>
  <rect x="400" y="500" width="200" height="260" rx="6" fill="#f2f1ea"/><path d="M425 560 H575 M425 595 H540 M425 700 H500" stroke="#8a8a82" stroke-width="5"/><rect x="380" y="320" width="60" height="530" fill="url(#gl)" opacity=".8"/>`, detail: [500, 600] }; }
function tube(c) { const a = fill(c); return { d: a.d + gloss, w: 180, body: `
  <rect ${a.f} x="440" y="380" width="120" height="480" rx="22"/><rect x="448" y="290" width="104" height="100" rx="14" fill="#2b2b28"/><rect x="460" y="500" width="80" height="170" rx="4" fill="#f2f1ea"/><path d="M470 540 H530 M470 570 H520" stroke="#8a8a82" stroke-width="4"/><rect x="440" y="380" width="30" height="480" fill="url(#gl)"/>`, detail: [500, 560] }; }
function spray(c) { const a = fill(c); return { d: a.d + gloss, w: 240, body: `
  <rect x="455" y="170" width="90" height="74" rx="10" fill="#d8d3c6"/><rect x="440" y="130" width="120" height="48" rx="10" fill="#a89f88"/><path ${a.f} d="M390 300 Q390 244 440 244 H560 Q610 244 610 300 V820 Q610 860 570 860 H430 Q390 860 390 820Z"/>
  <rect x="415" y="480" width="170" height="240" rx="6" fill="#f2f1ea"/><path d="M435 540 H565 M435 575 H530" stroke="#8a8a82" stroke-width="5"/><rect x="396" y="300" width="50" height="550" fill="url(#gl)" opacity=".8"/>`, detail: [500, 560] }; }
function balm(c) { const a = fill(c); return { d: a.d + gloss, w: 170, body: `
  <rect ${a.f} x="445" y="460" width="110" height="400" rx="14"/><path d="M455 460 V380 Q455 330 500 330 Q545 330 545 380 V460Z" fill="${L(c, .35)}"/><path d="M455 460 H545" stroke="${D(c, .4)}" stroke-width="4"/><rect x="445" y="460" width="34" height="400" fill="url(#gl)"/>`, detail: [500, 460] }; }

function headphones(c) { const a = fill(c); return { d: a.d + gloss, w: 480, body: `
  <path d="M290 600 Q280 220 500 220 Q720 220 710 600" fill="none" stroke="${D(c, .25)}" stroke-width="40" stroke-linecap="round"/><path d="M320 560 Q320 260 500 260 Q680 260 680 560" fill="none" stroke="${L(c, .15)}" stroke-width="10" opacity=".6"/>
  <ellipse ${a.f} cx="290" cy="650" rx="110" ry="150"/><ellipse ${a.f} cx="710" cy="650" rx="110" ry="150"/><ellipse cx="290" cy="650" rx="70" ry="110" fill="${D(c, .3)}"/><ellipse cx="710" cy="650" rx="70" ry="110" fill="${D(c, .3)}"/><ellipse cx="270" cy="610" rx="30" ry="50" fill="#fff" opacity=".15"/>`, detail: [290, 650] }; }
function speaker(c) { const a = fill(c); return { d: a.d + gloss, w: 380, body: `
  <rect ${a.f} x="310" y="200" width="380" height="680" rx="34"/><rect x="334" y="224" width="332" height="632" rx="22" fill="${D(c, .22)}"/>
  <circle cx="500" cy="380" r="64" fill="#1a1a18"/><circle cx="500" cy="380" r="26" fill="#3a3a36"/><circle cx="500" cy="640" r="130" fill="#1a1a18"/><circle cx="500" cy="640" r="96" fill="#2b2b28"/><circle cx="500" cy="640" r="40" fill="#3a3a36"/><rect x="310" y="200" width="70" height="680" fill="url(#gl)" opacity=".5"/>`, detail: [500, 640] }; }
function turntable(c) { const a = fill(c, "v"); return { d: a.d, w: 620, body: `
  <rect ${a.f} x="170" y="560" width="660" height="260" rx="14"/><rect x="170" y="560" width="660" height="40" rx="10" fill="${L(c, .15)}"/><ellipse cx="450" cy="640" rx="230" ry="64" fill="#1a1a18"/><ellipse cx="450" cy="640" rx="190" ry="48" fill="#26261f"/><ellipse cx="450" cy="640" rx="60" ry="18" fill="${D(c, .1)}"/><ellipse cx="450" cy="640" rx="14" ry="5" fill="#c9a96a"/>
  <path d="M740 600 L560 650" stroke="#8a8a82" stroke-width="10" stroke-linecap="round"/><circle cx="740" cy="600" r="24" fill="#8a8a82"/><rect x="190" y="800" width="30" height="40" fill="#2b2b28"/><rect x="780" y="800" width="30" height="40" fill="#2b2b28"/>`, detail: [450, 640] }; }
function lamp(c) { const a = fill(c); return { d: a.d + gloss, w: 380, body: `
  <ellipse cx="430" cy="850" rx="130" ry="26" fill="${D(c, .3)}"/><path d="M430 840 L430 560 L620 300" stroke="${D(c, .15)}" stroke-width="18" fill="none" stroke-linecap="round"/><circle cx="430" cy="560" r="14" fill="#c9a96a"/>
  <path ${a.f} d="M560 270 L700 330 L650 440 Q600 400 560 270Z" transform="rotate(8 620 340)"/><ellipse cx="660" cy="470" rx="200" ry="150" fill="#f7d58a" opacity=".18"/>`, detail: [630, 360] }; }
function pspeaker(c) { const a = fill(c, "v"); return { d: a.d + gloss, w: 440, body: `
  <rect ${a.f} x="260" y="520" width="480" height="300" rx="120"/><path d="M270 560 H730 M270 600 H730 M270 640 H730 M270 680 H730 M270 720 H730 M270 760 H730" stroke="${D(c, .35)}" stroke-width="6" opacity=".7"/><circle cx="500" cy="820" r="0" fill="none"/>
  <path d="M380 520 Q500 400 620 520" stroke="${D(c, .3)}" stroke-width="16" fill="none"/><circle cx="650" cy="800" r="10" fill="#c9a96a"/>`, detail: [500, 640] }; }
function earbuds(c) { const a = fill(c); return { d: a.d + gloss, w: 380, body: `
  <rect ${a.f} x="320" y="560" width="360" height="280" rx="120"/><path d="M320 700 H680" stroke="${D(c, .35)}" stroke-width="4"/><circle cx="500" cy="770" r="9" fill="#c9a96a"/>
  <g transform="translate(400 380) rotate(-12)"><ellipse ${a.f} cx="0" cy="0" rx="58" ry="52"/><rect ${a.f} x="-14" y="30" width="28" height="110" rx="14"/></g><g transform="translate(600 380) rotate(12)"><ellipse ${a.f} cx="0" cy="0" rx="58" ry="52"/><rect ${a.f} x="-14" y="30" width="28" height="110" rx="14"/></g>`, detail: [500, 400] }; }
function bundle(c) { const k = knit(c, { neck: "turtle", len: 650 }); const s = scarf(D(c, .2)); return { d: k.d + s.d, w: 560, body: `<g transform="translate(-60 40) scale(.9)">${k.body}</g><g transform="translate(300 330) scale(.6)">${s.body}</g>`, detail: [500, 400] }; }

const KINDS = {
  coat: (c) => coat(c), parka: (c) => coat(c, { hood: true, hem: 740, belt: false, flare: -10 }), jacket: (c) => coat(c, { fur: true, hem: 640, belt: false, flare: -30 }), overcoat: (c) => coat(c, { belt: false, hem: 830 }),
  sweater: (c) => knit(c), cardigan: (c) => knit(c, { cardigan: true, neck: "v" }), turtle: (c) => knit(c, { neck: "turtle" }), vest: (c) => knit(c, { vest: true, neck: "v", len: 650 }), hoodie: (c) => knit(c, { neck: "hood", len: 740 }), dress: (c) => knit(c, { skirt: true, len: 860, neck: "round" }), scarf,
  handbag, bucket, hobo, duffle, clutch,
  wallet: (c) => slg(c, { fold: true }), cardholder: (c) => slg(c, { w: 440, h: 300, snap: false }), passport: (c) => slg(c, { w: 380, h: 520, snap: true }), pouch: (c) => slg(c, { w: 460, h: 380, zip: true }), coin: (c) => slg(c, { w: 420, h: 300, zip: true }), organizer: (c) => slg(c, { w: 640, h: 380, zip: true }),
  chair, desk: (c) => table(c, { h: 520, w: 720 }), sideboard, sofa, bedside: (c) => table(c, { h: 420, w: 420 }), bookcase, stool,
  vase, throw: throwBlanket, candles, bedding, tray, carafe,
  dropper, jar: (c) => jar(c, false), mask: (c) => jar(c, true), pump, tube, spray, balm,
  headphones, speaker, turntable, lamp, pspeaker, earbuds, bundle,
};
module.exports = { KINDS, L, D, mix };
