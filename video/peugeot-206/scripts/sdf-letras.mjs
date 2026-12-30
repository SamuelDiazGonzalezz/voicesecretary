// Rótulos en relieve (vinilos de las lunas, emblemas, neumáticos): se dibujan en vectorial y se guardan como campo de distancias en mm.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'module'; import * as M from './marcas.mjs';
const { chromium } = createRequire(import.meta.url)('playwright-core'); const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); const f64 = (f) => fs.readFileSync(path.join(R, 'assets/fonts', f)).toString('base64');
const W = '#fff', K = '#000';
// nombre: [ancho mm, alto mm, x0, y0 (origen dentro del lienzo, desde abajo), píxeles por mm, dibujo]
export const L = {
  leon: [86, 88, 6, 5, 12, M.leon()],
  n206: [312, 106, 8, 10, 6, M.g('rotate(5) scale(0.2095) translate(-45 -487)', M.n206(W))],
  n206wrc: [720, 118, 8, 12, 5, M.g('rotate(4.6) scale(0.247) translate(-45 -487)', M.n206(W)) + M.g('translate(368 -1) skewX(-9)', `<text font-family="AI" font-weight="880" font-size="121" textLength="326" lengthAdjust="spacingAndGlyphs" style="font-stretch:125%" fill="#fff">WRC</text>`)],
  michelin: [262, 50, 6, 8, 10, `<text font-family="AI" font-weight="900" font-size="46" textLength="248" lengthAdjust="spacingAndGlyphs" style="font-stretch:112%" fill="#fff" stroke="#fff" stroke-width="1.2">MICHELIN</text>`],
  nokia: [120, 38, 6, 6, 12, M.nokia(106, W)],
  nombres: [310, 150, 6, 12, 6, `<g font-family="A" font-weight="780" fill="#fff" style="font-stretch:70%" font-size="66"><text y="-77" textLength="258" lengthAdjust="spacingAndGlyphs">GRONHOLM</text><text y="0" textLength="288" lengthAdjust="spacingAndGlyphs">RAUTIAINEN</text></g>`],
  dos: [80, 126, 40, 14, 8, M.texto('2', 98, W, { an: 'middle', w: 800, st: 92 })],
  pfs: [860, 60, 10, 12, 5, M.pfs(836, W)],
  pfsM: [600, 40, 6, 8, 9, `<rect x="0" y="-23" width="23" height="23" rx="2" fill="#fff"/><path d="M6,-4 V-18.5 H18 V-11.5 H11 V-4" fill="none" stroke="#000" stroke-width="2.6"/><text x="31" font-family="A" font-weight="640" font-size="32.5" textLength="550" lengthAdjust="spacingAndGlyphs" style="font-stretch:112%" fill="#fff">PEUGEOT FINANCIAL SERVICES</text>`],
  pfsA: [930, 96, 8, 14, 5, `<rect x="2" y="-60" width="56" height="60" rx="4" fill="#fff"/><path d="M14,-10 V-48 H46 V-30 H28 V-10" fill="none" stroke="#000" stroke-width="7"/><text x="72" font-family="A" font-weight="700" font-size="84" textLength="836" lengthAdjust="spacingAndGlyphs" style="font-stretch:70%" fill="#fff">PEUGEOT FINANCIAL SERVICES</text>`],
  pfin: [700, 96, 8, 14, 5, `<rect x="2" y="-60" width="56" height="60" rx="4" fill="#fff"/><path d="M14,-10 V-48 H46 V-30 H28 V-10" fill="none" stroke="#000" stroke-width="7"/><text x="72" font-family="A" font-weight="700" font-size="84" textLength="606" lengthAdjust="spacingAndGlyphs" style="font-stretch:74%" fill="#fff">PEUGEOT FINANCEMENT</text>`],
  sparcoB: [430, 130, 10, 24, 5, M.g('translate(0 -12) skewX(-10)', `<text font-family="A" font-weight="640" font-size="132" textLength="400" lengthAdjust="spacingAndGlyphs" style="font-stretch:125%" fill="#fff">sparco</text>`) + `<path d="M3,-2 H400 L398,10 H1 Z" fill="#fff"/>`],
  nikko: [120, 38, 6, 6, 12, `<text font-family="A" font-weight="620" font-size="33" textLength="104" lengthAdjust="spacingAndGlyphs" style="font-stretch:96%" fill="#fff">NIKKO</text>`],
  panizzi: [220, 130, 6, 12, 6, `<g font-family="A" font-weight="860" fill="#fff" style="font-stretch:70%" font-size="66"><text y="-55" textLength="198" lengthAdjust="spacingAndGlyphs">PANIZZI</text><text y="0" textLength="198" lengthAdjust="spacingAndGlyphs">PANIZZI</text></g>`],
  tres: [80, 126, 40, 14, 8, M.texto('3', 98, W, { an: 'middle', w: 800, st: 92 })],
  michT: [590, 76, 4, 6, 6, M.bib() + M.g('translate(66 -16)', `<text font-family="AI" font-weight="900" font-size="66" textLength="500" lengthAdjust="spacingAndGlyphs" style="font-stretch:125%" fill="#fff" stroke="#fff" stroke-width="1.4">MICHELIN</text>`) + `<rect x="58" y="-8" width="420" height="6" fill="#fff"/>`],
  peugeot: [340, 60, 8, 10, 6, `<text font-family="A" font-weight="760" font-size="54" textLength="320" lengthAdjust="spacingAndGlyphs" style="font-stretch:118%" fill="#fff">PEUGEOT</text>`],
  ozr: [70, 34, 4, 5, 20, M.oz(60, W)],
  garrett: [120, 26, 4, 5, 16, M.texto('Garrett', 15, W, { w: 800, incl: 10, st: 108 })],
  xtrac: [110, 34, 4, 7, 14, M.texto('Xtrac', 20, W, { w: 800, incl: 12, st: 112 })],
  sparcoV: [46, 22, 4, 7, 40, `${M.texto('sparco', 8.4, W, { w: 520, st: 104, ls: 0.25 })}<rect x="1.2" y="2.3" width="34" height="0.9" fill="#fff"/>`],
  ...Object.fromEntries([1, 2, 3, 4].map((k) => ['n' + k, [28, 24, 14, 4, 20, M.texto(String(k), 18, W, { w: 800, st: 100, an: 'middle' })]])),
};
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
const edt = (px, w, h, dentro) => { const INF = 1e12, g = new Float64Array(w * h); for (let i = 0; i < w * h; i++) g[i] = (px[i] > 127) === dentro ? 0 : INF; const f = (a, n) => { const d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (a[q] + q * q - a[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + a[v[k]]; } return d; };
  for (let x = 0; x < w; x++) { const a = new Float64Array(h); for (let y = 0; y < h; y++) a[y] = g[y * w + x]; const d = f(a, h); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; } for (let y = 0; y < h; y++) { const d = f(g.subarray(y * w, y * w + w).slice(), w); g.set(d, y * w); } return g; };
const cuales = process.argv.slice(2);
for (const [n, [mw, mh, x0, y0, E, s]] of Object.entries(L)) { if (cuales.length && !cuales.includes(n)) continue; const P = 2, w = mw * E * P, h = mh * E * P; const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<style>${M.css(f64)}body{margin:0;background:#000}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${-x0} ${-(mh - y0)} ${mw} ${mh}">${s}</svg>`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(120); const png = await p.screenshot(process.env.VER ? { path: path.join(process.env.VER, 'sdf_' + n + '.png') } : {});
  const px = Buffer.from(await p.evaluate(async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let r = ''; const o = new Uint8Array(d.length / 4); for (let i = 0; i < o.length; i++) o[i] = d[i * 4]; const B = 32768; for (let i = 0; i < o.length; i += B) r += String.fromCharCode(...o.subarray(i, i + B)); return btoa(r); }, 'data:image/png;base64,' + png.toString('base64')), 'base64');
  const a = edt(px, w, h, true), c = edt(px, w, h, false), nw = w / P, nh = h / P, o = new Float32Array(6 + nw * nh); o.set([nw, nh, E, x0, y0, 0]);
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) { let q = 0; for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) { const k = (y * P + j) * w + x * P + i; q += Math.sqrt(a[k]) - Math.sqrt(c[k]); } o[6 + (nh - 1 - y) * nw + x] = q / (P * P) / (E * P); }
  fs.writeFileSync(path.join(R, 'assets/tex', n + '.sdf'), Buffer.from(o.buffer)); console.log(n, nw, nh); await p.close(); }
await b.close();
