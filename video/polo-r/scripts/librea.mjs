// Librea de presentación del Polo R WRC redibujada en vectorial sobre las cotas del plano. Un lienzo por cara, en milímetros.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url';
const { chromium } = createRequire(import.meta.url)('playwright-core'); const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const f64 = (f) => fs.readFileSync(path.join(R, 'assets/fonts', f)).toString('base64');
const css = `@font-face{font-family:J;src:url(data:font/woff2;base64,${f64('jost.woff2')});font-weight:100 900}@font-face{font-family:A;src:url(data:font/woff2;base64,${f64('archivo.woff2')});font-weight:100 900;font-stretch:62% 125%}@font-face{font-family:AI;src:url(data:font/woff2;base64,${f64('archivo-italic.woff2')});font-weight:100 900;font-stretch:62% 125%}`;
const X0 = -950, LX = 4200, Z1 = 1500, HW = 1000; const BL = '#e6e9eb', AZ = '#0a78c2', GR = '#b4b8bb', NG = '#0b0c0e';
const pol = (p, c, ex = '') => `<polygon points="${p.map((q) => q.map((v) => v.toFixed(1)).join(',')).join(' ')}" fill="${c}" ${ex}/>`;
// Logotipo R trazado del plano (unidades de 1 mm aprox., caja 85..965 × 82..485)
const LR = `<g stroke-linejoin="miter"><path d="M85,385 L240,82 L855,82 L700,385 Z" fill="#f4f6f7" stroke="${NG}" stroke-width="7"/><path d="M112,369 L250,98 L829,98 L690,369 Z" fill="${NG}"/><path d="M147,481 L305,165 L868,165 C930,165 966,205 962,254 C957,314 912,352 802,362 L873,481 L680,481 L582,302 L698,302 C728,300 742,270 738,240 C735,216 718,205 698,205 L470,205 L338,481 Z" fill="#f4f6f7" stroke="${NG}" stroke-width="7"/></g>`;
const castrol = (h) => `<g transform="scale(${h / 40})"><circle cx="20" cy="-15" r="20" fill="#fff"/><path d="M20,-35 a20,20 0 0 0 -20,20 h12 a8,8 0 0 1 8,-8 z" fill="#0a8a43"/><path d="M0,-12 a20,20 0 0 0 38,7 h-12 a8,8 0 0 1 -14,-7 z" fill="#d5131c"/><path d="M14,-15 h26 v7 h-26 z" fill="#d5131c"/><text x="46" y="0" font-family="A" font-weight="700" font-size="46" style="font-stretch:78%" fill="#d5131c">Castrol</text><g transform="translate(196 0) skewX(-12)"><text font-family="A" font-weight="800" font-size="50" style="font-stretch:125%" letter-spacing="1.5" fill="#8b9094" stroke="#3c4043" stroke-width="1.6">EDGE</text></g></g>`;
const zf = (s) => `<g><rect x="${-s / 2}" y="${-s / 2}" width="${s}" height="${s}" rx="${s * 0.05}" fill="#0b57a8"/><circle r="${s * 0.40}" fill="none" stroke="#fff" stroke-width="${s * 0.05}"/><text text-anchor="middle" y="${s * 0.19}" font-family="A" font-weight="800" font-size="${s * 0.54}" fill="#fff" stroke="#0b57a8" stroke-width="${s * 0.025}" paint-order="stroke">ZF</text></g>`;
const DLO = [[392, 886], [430, 877], [502, 871], [1032, 908], [1400, 940], [1805, 972], [2200, 1002], [2530, 1024], [2553, 1034], [2546, 1050], [2379, 1238], [2340, 1262], [2280, 1276], [1916, 1302], [1540, 1302], [1253, 1282], [1032, 1229], [860, 1152], [690, 1060]];
const bl = (x, z0, x0) => x0 + 0.535 * (x - z0);
function lateral(der) {
  const P = (x, z) => [x - X0, Z1 - z]; const franja = (a, b, zt, zb) => [P(a + 0.535 * (zt - 903), zt), P(b + 0.535 * (zt - 903), zt), P(b + 0.535 * (zb - 903), zb), P(a + 0.535 * (zb - 903), zb)];
  const en = (x, z, k, s) => `<g transform="translate(${x - X0} ${Z1 - z}) scale(${der ? -k : k} ${k})">${s}</g>`; // los rótulos no se espejan en el lado derecho
  const cx = 1656; let s = `<rect width="${LX}" height="${Z1}" fill="${BL}"/>`;
  s += pol(franja(1205, 1393, 1040, 0), GR) + pol(franja(1393, 2088, 1040, 0), AZ) + pol(franja(2088, 2292, 1040, 0), GR);
  s += pol([P(1290, 1285), P(1310, 1420), P(1484, 1420), P(1470, 1285)], GR) + pol([P(1470, 1285), P(1484, 1420), P(2275, 1420), P(2245, 1255)], AZ) + pol([P(2245, 1255), P(2275, 1420), P(2520, 1420), P(2450, 1215)], GR);
  s += pol(DLO.map((q) => P(...q)), NG, `stroke="${NG}" stroke-width="7" stroke-linejoin="round"`);
  s += en(cx - 16, 636, 0.995, `<g transform="translate(-525 -283.5)">${LR}</g>`);
  s += en(cx - 226, 306, 1, `<text text-anchor="middle" font-family="A" font-weight="800" style="font-stretch:125%" font-size="146" textLength="548" lengthAdjust="spacingAndGlyphs" fill="#f4f6f7" stroke="${NG}" stroke-width="16" paint-order="stroke" stroke-linejoin="round">POLO</text>`);
  s += en(der ? 2690 : 2262, 868, 1, castrol(45)); return s;
}
function superior() {
  const P = (x, y) => [x - X0, y + HW]; let s = `<rect width="${LX}" height="${2 * HW}" fill="${BL}"/>`; const xy = (x, y, d, u, g) => `<g transform="matrix(${d[0]} ${d[1]} ${-u[0]} ${-u[1]} ${x - X0} ${y + HW})">${g}</g>`;
  for (const k of [-1, 1]) {
    s += pol([P(-760, k * 692), P(-734, k * 405), P(-531, k * 449), P(173, k * 594), P(300, k * 622), P(300, k * 716), P(-120, k * 706), P(-400, k * 692), P(-760, k * 692)], AZ) + pol([P(-760, k * 398), P(-734, k * 405), P(173, k * 594), P(230, k * 604), P(110, k * 416), P(-710, k * 289), P(-760, k * 282)], GR);
    s += pol([[829 + 1.882 * 25, k * 482], [933, k * 481], [1525, k * 318], [2250, k * 301], [2306, k * 424], [2259, k * 558], [2440, k * 620], [2504, k * 415], [2372, k * 261], [890, k * 284]].map((q) => P(...q)), GR) + pol([P(1300, k * 640), P(1300, k * 482), P(1500, k * 482), P(1480, k * 640)], GR);
    s += pol([P(933, k * 481), P(1497, k * 471), P(1478, k * 640), P(2259, k * 640), P(2306, k * 424), P(2250, k * 301), P(1525, k * 318)], AZ);
  }
  for (const k of [-1, 1]) s += pol([[400, 745], [560, 712], [700, 684], [1030, 622], [1250, 592], [1900, 588], [2350, 600], [2550, 690], [2540, 765], [400, 765]].map(([x, y]) => P(x, k * y)), NG);
  s += xy(-430, 0, [0, -1], [1, 0], `<g transform="scale(0.70 0.84) translate(-525 -283)">${LR}</g>`);
  // Roel de techo y lema
  s += `<g transform="matrix(0 1 1 0 ${1939 - X0} ${HW})"><circle r="230" fill="${BL}"/>${vw(228, '#12128c')}</g>`;
  s += xy(2352, 0, [0, 1], [-1, 0], `<text text-anchor="middle" font-family="J" font-weight="600" font-size="108" fill="${NG}">Das Auto.</text>`);
  s += xy(700, 0, [0, -1], [1, 0], ''); s += pol([P(560, -700), P(560, 700), P(905, 700), P(905, -700)], NG);
  s += xy(716, 0, [0, -1], [1, 0], `<text text-anchor="middle" font-family="J" font-weight="600" font-size="76" transform="scale(1 1.65)" fill="#f2f4f5" letter-spacing="1.5">Volkswagen Motorsport</text>`); return s;
}
export function vw(r, c) { // roel: aro, V y W
  const q = (a, b, w) => { const d = [b[0] - a[0], b[1] - a[1]], l = Math.hypot(...d), n = [-d[1] / l * w, d[0] / l * w]; return [[a[0] + n[0], a[1] + n[1]], [b[0] + n[0], b[1] + n[1]], [b[0] - n[0], b[1] - n[1]], [a[0] - n[0], a[1] - n[1]]].map((p) => [p[0] * r, -p[1] * r]); }; let s = ''; const id = 'k' + Math.round(r);
  s += `<clipPath id="${id}v"><path d="M${-r},${-r} H${r} V${-0.05 * r} H${-r} Z"/></clipPath><clipPath id="${id}w"><path d="M${-r},${0.05 * r} H${r} V${r} H${-r} Z"/></clipPath><clipPath id="${id}c"><circle r="${0.94 * r}"/></clipPath>`;
  s += `<circle r="${0.925 * r}" fill="none" stroke="${c}" stroke-width="${0.15 * r}"/><g clip-path="url(#${id}c)" fill="${c}">`;
  for (const k of [-1, 1]) { const m = (p) => [p[0] * k, p[1]]; s += `<g clip-path="url(#${id}v)">${pol(q(m([0.42, 0.95]), m([-0.3, -0.66]), 0.095), c)}</g><g clip-path="url(#${id}w)">${pol(q(m([-0.3, 0.6]), m([0.42, -1]), 0.095), c)}</g>${pol(q(m([0.355, -1.05]), m([0.9, 0.42]), 0.095), c)}`; } return s + '</g>';
}
function frontal() { const P = (y, z) => [y + HW, Z1 - z]; const en = (y, z, k, g) => `<g transform="translate(${y + HW} ${Z1 - z}) scale(${-k} ${k})">${g}</g>`; let s = `<rect width="2000" height="1500" fill="${BL}"/>`;
  for (const k of [-1, 1]) s += pol([P(k * 400, 684), P(k * 412, 800), P(k * 760, 900), P(k * 760, 684)], AZ) + pol([P(k * 286, 684), P(k * 296, 800), P(k * 412, 800), P(k * 400, 684)], GR);
  s += en(634, 524, 1, castrol(23)) + en(-424, 524, 1, castrol(23)) + en(566, 372, 1, zf(60)) + en(-566, 372, 1, zf(60)); return s; }
function trasera() { const P = (y, z) => [y + HW, Z1 - z]; const en = (y, z, k, g) => `<g transform="translate(${y + HW} ${Z1 - z}) scale(${k})">${g}</g>`; let s = `<rect width="2000" height="1500" fill="${BL}"/>`;
  for (const k of [-1, 1]) s += pol([P(k * 640, 1075), P(k * 512, 1075), P(k * 372, 645), P(k * 436, 645), P(k * 486, 700), P(k * 604, 934)], AZ) + pol([P(k * 512, 1075), P(k * 470, 1075), P(k * 325, 645), P(k * 372, 645)], GR);
  s += en(-236, 868, 1, `<text text-anchor="middle" font-family="A" font-weight="800" style="font-stretch:125%" font-size="66" textLength="238" lengthAdjust="spacingAndGlyphs" fill="${NG}">POLO</text>`);
  s += en(246, 850, 0.30, `<g transform="translate(-525 -283)">${LR}</g>`) + en(-226, 676, 1, castrol(35)); return s; }
const mat = () => `<rect width="520" height="110" rx="10" fill="#f3f4f2"/><rect x="4" y="4" width="512" height="102" rx="7" fill="none" stroke="#15171a" stroke-width="3"/><rect x="6" y="6" width="44" height="98" rx="5" fill="#0b3a9b"/><text x="28" y="94" text-anchor="middle" font-family="A" font-weight="700" font-size="30" fill="#fff">D</text>${[...Array(12)].map((_, i) => `<circle cx="${28 + 13 * Math.cos(i * Math.PI / 6)}" cy="${34 + 13 * Math.sin(i * Math.PI / 6)}" r="2.4" fill="#f5c400"/>`).join('')}<text x="284" y="86" text-anchor="middle" font-family="A" font-weight="600" style="font-stretch:88%" font-size="92" textLength="430" lengthAdjust="spacingAndGlyphs" fill="#15171a">WOB VW 351</text>`;
// Rótulo del flanco del neumático: tira que se enrolla media vuelta
const flanco = () => { let g = ''; for (const x of [500, 1500]) g += `<text x="${x}" y="170" text-anchor="middle" font-family="AI" font-weight="800" style="font-stretch:112%" font-size="196" letter-spacing="30" fill="#c3c6c8">MICHELIN</text>`; return g; };
const placa = () => `<rect width="760" height="128" fill="#0b57a8"/><rect y="0" width="760" height="10" fill="#f3f5f6" opacity=".9"/><g transform="translate(84 68)">${vw(44, '#ffffff')}</g><text x="150" y="92" font-family="J" font-weight="600" font-size="72" fill="#ffffff" textLength="560" lengthAdjust="spacing">Motorsport</text>`;
const caras = { placa: [760, 128, placa(), 1.5], flanco: [2000, 200, flanco(), 1.6], librea_izq: [LX, 1500, lateral(false), 1.6], librea_der: [LX, 1500, lateral(true), 1.6], librea_sup: [LX, 2000, superior(), 1.6], librea_ft: [2000, 3000, `<svg width="2000" height="1500">${frontal()}</svg><svg y="1500" width="2000" height="1500">${trasera()}</svg>`, 1.6], matricula: [520, 110, mat(), 2] };
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); fs.mkdirSync(path.join(R, 'assets/tex'), { recursive: true });
await Promise.all(Object.entries(caras).map(async ([n, [w, h, s, k]]) => { const p = await b.newPage({ viewport: { width: Math.round(w * k), height: Math.round(h * k) } }); await p.setContent(`<style>${css}body{margin:0;background:transparent}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}">${s}</svg>`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: path.join(R, 'assets/tex', n + '.png'), omitBackground: true }); await p.close(); }));
await b.close(); console.log('librea lista');
