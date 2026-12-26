const fs = require("fs"); const { chromium } = require("playwright"); const { KINDS, L, D } = require("./shapes.cjs");
const OUT = process.env.OUTDIR || "/tmp/maison/public/images/products";
const prods = JSON.parse(fs.readFileSync("/tmp/gen/prods.json", "utf8"));
const names = {}; { let cur = null; for (const l of fs.readFileSync("/tmp/out/All image file names.txt", "utf8").split("\n")) { const m = /^\[([^\]]+)\]/.exec(l); if (m) { cur = m[1]; names[cur] = []; } else if (cur && l.trim().endsWith(".jpg")) names[cur].push(l.trim().replace(/\s+\[HAVE\]$/, "")); } }
// title -> [kind, material, small(on table) | "floor" | "hang"]
const MAP = {
  "Belted Wool Coat": ["coat", "woven", "hang"], "Longline Trench": ["overcoat", "woven", "hang"], "Double-Face Overcoat": ["overcoat", "woven", "hang"], "Cashmere Wrap Coat": ["coat", "woven", "hang"], "Technical Parka": ["parka", "woven", "hang"], "Shearling Aviator": ["jacket", "knit", "hang"],
  "Crewneck Sweater": ["sweater", "knit", "hang"], "Polo Cardigan": ["cardigan", "knit", "hang"], "Turtleneck": ["turtle", "knit", "hang"], "Ribbed Vest": ["vest", "knit", "hang"], "Oversized Hoodie": ["hoodie", "knit", "hang"], "Cable Jumper": ["sweater", "knit", "hang"],
  "Merino Dress": ["dress", "knit", "hang"], "Alpaca Scarf": ["scarf", "knit", "hang"], "Silk-Wool Cardigan": ["cardigan", "knit", "hang"], "Mohair Stole": ["scarf", "knit", "hang"],
  "Top Handle 24": ["handbag", "leather", "table"], "Bucket Bag": ["bucket", "leather", "table"], "Shoulder Hobo": ["hobo", "leather", "table"], "Weekender": ["duffle", "leather", "floor"], "Envelope Clutch": ["clutch", "leather", "table"],
  "Bifold Wallet": ["wallet", "leather", "table"], "Cardholder": ["cardholder", "leather", "table"], "Passport Cover": ["passport", "leather", "table"], "Key Pouch": ["pouch", "leather", "table"], "Zip Coin Purse": ["coin", "leather", "table"], "Travel Organizer": ["organizer", "leather", "table"],
  "Lounge Chair": ["chair", "woven", "floor"], "Writing Desk": ["desk", "wood", "floor"], "Sideboard": ["sideboard", "wood", "floor"], "Three-Seat Sofa": ["sofa", "linen", "floor"], "Bedside Table": ["bedside", "wood", "floor"], "Bookcase": ["bookcase", "wood", "floor"], "Stool": ["stool", "wood", "floor"],
  "Stoneware Vase": ["vase", "ceramic", "table"], "Wool Throw": ["throw", "knit", "floor"], "Beeswax Candle Set": ["candles", "wax", "table"], "Linen Bedding Set": ["bedding", "linen", "floor"], "Marble Tray": ["tray", "marble", "table"], "Carafe Set": ["carafe", "glass", "table"],
  "Night Serum": ["dropper", "glass", "table"], "Rich Cream": ["jar", "glass", "table"], "Cleansing Oil": ["pump", "glass", "table"], "Eye Concentrate": ["tube", "glass", "table"], "Facial Mist": ["spray", "glass", "table"], "Renewal Mask": ["mask", "glass", "table"], "Lip Balm": ["balm", "glass", "table"],
  "Wireless Headphones": ["headphones", "plastic", "table"], "Bookshelf Speaker": ["speaker", "wood", "table"], "Turntable": ["turntable", "wood", "table"], "Smart Lamp": ["lamp", "metal", "table"], "Portable Speaker": ["pspeaker", "plastic", "table"], "Earbuds Pro": ["earbuds", "plastic", "table"],
  "The Winter Edit": ["bundle", "knit", "hang"],
};
const DEFAULT = { glass: "#d9d2bd", wood: "#b08a5c", wax: "#e8d9a8", ceramic: "#cfc6b4", marble: "#e4e1da" };
const W = 1000, H = 1250;

function texture(mat, c, uid) {
  const n = (f, o = 2, a = .5, s = 3, ex = "") => `<filter id="n${uid}" x="0" y="0" width="100%" height="100%"><feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="${o}" seed="${s}"/><feColorMatrix type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 ${a} 0"/></filter>`;
  const base = `<rect width="${W}" height="${H}" fill="${c}"/>`; const light = `<linearGradient id="lt${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".28"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".3"/></linearGradient>`;
  const ov = `<rect width="${W}" height="${H}" fill="url(#lt${uid})"/>`;
  switch (mat) {
    case "knit": return `<defs>${n(".35", 2, .35)}${light}<pattern id="p${uid}" width="34" height="46" patternUnits="userSpaceOnUse"><rect width="34" height="46" fill="${c}"/><path d="M17 0 Q5 12 17 23 Q29 34 17 46" stroke="${D(c, .22)}" stroke-width="11" fill="none"/><path d="M17 0 Q5 12 17 23 Q29 34 17 46" stroke="${L(c, .22)}" stroke-width="3" fill="none" transform="translate(-4 0)"/></pattern></defs><rect width="${W}" height="${H}" fill="url(#p${uid})"/><rect width="${W}" height="${H}" filter="url(#n${uid})"/>${ov}`;
    case "woven": case "linen": return `<defs>${n(mat === "linen" ? ".08 .5" : ".6", 2, .3)}${light}<pattern id="p${uid}" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(${mat === "linen" ? 0 : 45})"><rect width="14" height="14" fill="${c}"/><path d="M0 3.5H14M0 10.5H14" stroke="${D(c, .14)}" stroke-width="3"/><path d="M3.5 0V14M10.5 0V14" stroke="${L(c, .12)}" stroke-width="3"/></pattern></defs><rect width="${W}" height="${H}" fill="url(#p${uid})"/><rect width="${W}" height="${H}" filter="url(#n${uid})"/>${ov}`;
    case "leather": return `<defs>${n(".75", 3, .5)}${light}</defs>${base}<rect width="${W}" height="${H}" filter="url(#n${uid})"/><path d="M-20 820 Q500 700 1020 860" stroke="${D(c, .35)}" stroke-width="3" stroke-dasharray="14 10" fill="none"/>${ov}`;
    case "wood": return `<defs>${n(".004 .22", 4, .55, 7)}${light}</defs>${base}<rect width="${W}" height="${H}" filter="url(#n${uid})"/><rect width="${W}" height="${H}" filter="url(#n${uid})" opacity=".6" transform="translate(0 40)"/>${ov}`;
    case "ceramic": return `<defs>${n(".9", 1, 1.6, 5)}${light}</defs>${base}<rect width="${W}" height="${H}" filter="url(#n${uid})" opacity=".35"/><ellipse cx="300" cy="280" rx="420" ry="300" fill="#fff" opacity=".12"/>${ov}`;
    case "marble": return `<defs>${n(".006 .012", 5, 1.4, 11)}${light}</defs>${base}<rect width="${W}" height="${H}" filter="url(#n${uid})" opacity=".55"/>${ov}`;
    case "wax": return `<defs>${n(".02", 2, .25)}${light}</defs>${base}<rect width="${W}" height="${H}" filter="url(#n${uid})"/>${ov}`;
    case "glass": return `<defs>${light}</defs><rect width="${W}" height="${H}" fill="#efede6"/><path d="M-40 980 Q320 680 560 800 T1040 520 L1040 640 Q780 900 560 960 T-40 1120Z" fill="${c}" opacity=".9"/><ellipse cx="560" cy="720" rx="220" ry="40" fill="#fff" opacity=".25" transform="rotate(-18 560 720)"/>${ov}`;
    case "metal": return `<defs><linearGradient id="m${uid}" x1="0" y1="0" x2="1" y2="0">${[0, .2, .35, .5, .7, .85, 1].map((o, i) => `<stop offset="${o}" stop-color="${i % 2 ? L(c, .35) : D(c, .15)}"/>`).join("")}</linearGradient>${n(".002 .9", 2, .25)}</defs><rect width="${W}" height="${H}" fill="url(#m${uid})"/><rect width="${W}" height="${H}" filter="url(#n${uid})"/>`;
    default: return `<defs>${n(".5", 2, .18)}${light}</defs>${base}<rect width="${W}" height="${H}" filter="url(#n${uid})"/>${ov}`; // plastic
  }
}


const CLOTH = new Set(["knit", "woven", "linen"]);
const PBR = { knit: [.42, 2, 1.8, 0, 1], woven: [.7, 2, 2, 0, 1], linen: [".05 .7", 3, 4, 0, 1], leather: [.28, 4, 3.2, 28, .55], wood: [".008 .28", 4, 3, 14, .25], ceramic: [.6, 1, .6, 42, .7], marble: [".01", 4, 1.2, 30, .6], wax: [.05, 2, 1, 16, .3], glass: [.8, 1, .2, 70, 1.1], metal: [".004 .6", 3, 1.2, 60, 1.0], plastic: [.7, 1, .5, 34, .55] };
function matGroup(body, mat, uid, c) {
  body = body.replace(/<rect[^>]*fill="url\(#gl\)"[^>]*\/>/g, "");
  const [f, oct, bump, spec, sk] = PBR[mat] || PBR.plastic; const id = "pb" + uid;
  const f1 = `<filter id="${id}" x="-6%" y="-6%" width="112%" height="112%" color-interpolation-filters="sRGB">
 <feGaussianBlur in="SourceAlpha" stdDeviation="16" result="vol"/>
 <feTurbulence type="fractalNoise" baseFrequency="${f}" numOctaves="${oct}" seed="4" result="nz"/>
 <feColorMatrix in="nz" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="nza"/>
 <feComposite in="vol" in2="nza" operator="arithmetic" k1="0" k2="1" k3="${(bump / 14).toFixed(3)}" k4="${(-bump / 28).toFixed(3)}" result="hm0"/>
 ${CLOTH.has(mat) ? `<feTurbulence type="fractalNoise" baseFrequency="0.006 0.022" numOctaves="3" seed="${3 + (uid.length * 7) % 40}" result="fz"/><feColorMatrix in="fz" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  1 0 0 0 0" result="fzr"/><feGaussianBlur in="fzr" stdDeviation="5" result="fza"/><feTurbulence type="fractalNoise" baseFrequency="0.02 0.004" numOctaves="2" seed="21" result="fz2"/><feColorMatrix in="fz2" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  .8 0 0 0 0" result="fz2r"/><feGaussianBlur in="fz2r" stdDeviation="4" result="fz2a"/><feComposite in="hm0" in2="fza" operator="arithmetic" k1="0" k2="1" k3=".22" k4="-.1" result="hm1"/><feComposite in="hm1" in2="fz2a" operator="arithmetic" k1="0" k2="1" k3=".1" k4="-.04" result="hm"/>` : `<feOffset in="hm0" result="hm"/>`}
 <feDiffuseLighting in="hm" surfaceScale="${(5 + bump + (CLOTH.has(mat) ? 6 : 0)).toFixed(1)}" diffuseConstant="1.25" lighting-color="#fff" result="dif"><feDistantLight azimuth="235" elevation="52"/></feDiffuseLighting>
 <feBlend in="SourceGraphic" in2="dif" mode="multiply" result="litb"/><feComposite in="litb" in2="SourceAlpha" operator="in" result="lit"/>
 ${spec ? `<feSpecularLighting in="hm" surfaceScale="${(4 + bump).toFixed(1)}" specularConstant="${sk}" specularExponent="${spec}" lighting-color="#fffaf0" result="sp"><feDistantLight azimuth="235" elevation="46"/></feSpecularLighting><feComposite in="sp" in2="SourceAlpha" operator="in" result="spa"/><feBlend in="lit" in2="spa" mode="screen" result="lit2"/>` : `<feOffset in="lit" result="lit2"/>`}
 <feGaussianBlur in="SourceAlpha" stdDeviation="7" result="ao0"/><feComponentTransfer in="ao0" result="ao1"><feFuncA type="linear" slope="-1" intercept="1"/></feComponentTransfer>
 <feFlood flood-color="#000" flood-opacity=".42"/><feComposite in2="ao1" operator="in" result="aoc"/><feComposite in="aoc" in2="SourceAlpha" operator="in" result="aoe"/>
 <feMerge><feMergeNode in="lit2"/><feMergeNode in="aoe"/></feMerge></filter>`;
  return { def: f1, g: `<g filter="url(#${id})">${body}</g>` };
}

function scene(shot, kind, mat, place, c, uid) {
  const o = KINDS[kind](c); const PB = matGroup(o.body, mat, uid, c); const mb = PB.g; const defs = `<defs>${o.d}${PB.def}<filter id="sh${uid}"><feGaussianBlur stdDeviation="14"/></filter><filter id="sb${uid}"><feGaussianBlur stdDeviation="3.5"/></filter><radialGradient id="vg${uid}" cx=".5" cy=".5" r=".75"><stop offset=".6" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#000" stop-opacity=".22"/></radialGradient></defs>`;
  const cap = `<text x="30" y="${H - 28}" font-family="IBM Plex Mono, monospace" font-size="15" letter-spacing="2" fill="#000" opacity=".38">ILLUSTRATION · PROTOTYPE</text>`;
  const sweep = (a, b) => `<defs><linearGradient id="bg${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${a}"/><stop offset=".72" stop-color="${a}"/><stop offset=".84" stop-color="${b}"/><stop offset="1" stop-color="${D(b, .06)}"/></linearGradient></defs><rect width="${W}" height="${H}" fill="url(#bg${uid})"/>`;
  const vig = `<rect width="${W}" height="${H}" fill="url(#vg${uid})"/><filter id="gr${uid}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="9"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .045 0"/></filter><rect width="${W}" height="${H}" filter="url(#gr${uid})"/>`;
  if (shot === 0) return `${defs}${sweep("#ecede8", "#dcddd5")}<ellipse cx="500" cy="${hanging(place) ? 1060 : 1032}" rx="${Math.min(o.w, 420)}" ry="${hanging(place) ? 26 : 22}" fill="#000" opacity=".28" filter="url(#sh${uid})"/><ellipse cx="500" cy="${hanging(place) ? 1056 : 1030}" rx="${Math.min(o.w, 420) * .8}" ry="7" fill="#000" opacity=".4" filter="url(#sb${uid})"/><g transform="translate(-100 -26) scale(1.2)">${mb}</g>${vig}${cap}`;
  if (shot === 1) return `${defs}${sweep("#e6e2d8", "#d6d2c6")}<ellipse cx="500" cy="1032" rx="${Math.min(o.w, 420)}" ry="22" fill="#000" opacity=".28" filter="url(#sh${uid})"/><g transform="translate(1100 -26) scale(-1.17 1.17) rotate(-3 500 500)">${mb}</g>${vig}${cap}`;
  if (shot === 2) return `${texture(mat, c, uid)}${vig}${cap}`;
  if (shot === 3) { const [dx, dy] = o.detail; const s = 2.5; return `${defs}${sweep("#ecede8", "#e2e3dc")}<g transform="translate(${500 - s * dx} ${625 - s * dy}) scale(${s})">${mb}</g><rect width="${W}" height="${H}" fill="url(#vg${uid})"/>${cap}`; }
  // context
  const wall = `<defs><linearGradient id="w${uid}" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ebe7dc"/><stop offset="1" stop-color="#ddd8cb"/></linearGradient><linearGradient id="fl${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#cdbfa6"/><stop offset="1" stop-color="#b9a98c"/></linearGradient><linearGradient id="wl${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient></defs>
  <rect width="${W}" height="${H}" fill="url(#w${uid})"/><polygon points="560,0 1000,0 1000,780 380,1000" fill="url(#wl${uid})" opacity=".5"/><rect y="1000" width="${W}" height="${H - 1000}" fill="url(#fl${uid})"/><rect y="990" width="${W}" height="14" fill="#f3f1ea"/>`;
  let body;
  if (hanging(place)) { const s = .6; body = `<rect x="260" y="150" width="480" height="10" rx="4" fill="#8a7a62"/><path d="M500 160 L500 190 M500 190 L430 236 H570Z" stroke="#6a5a44" stroke-width="5" fill="none"/><g transform="translate(${500 - 500 * s} ${200 - 120 * s}) scale(${s})">${mb}</g>`; }
  else if (place === "table") { const s = Math.min(.8, 380 / Math.max(o.w, 200) * 1.0); body = `<rect x="150" y="860" width="700" height="26" rx="5" fill="#a98f6c"/><rect x="190" y="886" width="26" height="130" fill="#8f7757"/><rect x="784" y="886" width="26" height="130" fill="#8f7757"/><ellipse cx="500" cy="862" rx="${o.w * s}" ry="12" fill="#000" opacity=".25" filter="url(#sb${uid})"/><g transform="translate(${500 - 500 * s} ${862 - 880 * s}) scale(${s})">${mb}</g>`; }
  else { const s = Math.min(.92, 760 / Math.max(o.w * 2, 400)); body = `<ellipse cx="500" cy="1012" rx="${o.w * s}" ry="16" fill="#000" opacity=".3" filter="url(#sh${uid})"/><g transform="translate(${500 - 500 * s} ${1010 - 880 * s}) scale(${s})">${mb}</g>`; }
  return `${defs}${wall}${body}${vig}${cap}`;
}
const hanging = (p) => p === "hang";

(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: W, height: H } }); let n = 0; const t0 = Date.now();
  for (const pr of prods) {
    if (pr.real) continue; if (process.env.ONLY && !process.env.ONLY.split(",").includes(pr.title)) continue; if (process.env.OUTDIR) {} const base = pr.title.replace(/ II$/, ""); const m = MAP[base]; if (!m) { console.log("NO MAP", pr.title); continue; }
    const [kind, mat, place] = m; const col = (pr.colors[0] && pr.colors[0].hex) || DEFAULT[mat] || "#b9b5a6"; const files = names[pr.id]; if (!files || files.length < 5) { console.log("NO NAMES", pr.id); continue; }
    for (let i = 0; i < 5; i++) {
      const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${scene(i, kind, mat, place, col, `${pr.id.replace(/\W/g, "")}x${i}`)}</svg>`;
      await p.setContent(`<body style="margin:0;background:#e9eae5">${svg}</body>`); await p.screenshot({ path: `${OUT}/${files[i]}`, type: "jpeg", quality: 50 }); n++;
    }
  }
  console.log("rendered", n, "in", ((Date.now() - t0) / 1000).toFixed(0) + "s"); await b.close();
})();
