// Rótulos en relieve (vinilos de las lunas, emblemas, neumáticos): se dibujan en vectorial y se guardan como campo de distancias en mm.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'module'; import * as M from './marcas.mjs';
const { chromium } = createRequire(import.meta.url)('playwright-core'); const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); const f64 = (f) => fs.readFileSync(path.join(R, 'assets/fonts', f)).toString('base64');
const W = '#fff', K = '#000';
// nombre: [ancho mm, alto mm, x0, y0 (origen dentro del lienzo, desde abajo), píxeles por mm, dibujo]
export const L = {
  subaru: [620, 80, 8, 6, 5, M.subaru(68, W)],
  nombres: [330, 230, 20, 70, 5, `<g transform="translate(20 -92)">${M.texto('Burns', 54, W, { w: 800, incl: 12, st: 92 })}</g><g transform="translate(20 -26)">${M.texto('Reid', 54, W, { w: 800, incl: 12, st: 92 })}</g>`],
  sti: [240, 150, 10, 8, 6, M.sti(128, W)],
  pirelli: [470, 110, 4, 5, 6, M.pirelli(100, W)],
  apracing: [112, 30, 6, 9, 14, M.texto('AP RACING', 12.5, W, { w: 800, incl: 12, st: 96 })],
  ...Object.fromEntries([1, 2, 3, 4].map((k) => ['n' + k, [28, 24, 14, 4, 20, M.texto(String(k), 18, W, { w: 800, st: 100, an: 'middle' })]])),
  ihi: [150, 30, 6, 6, 12, M.texto('IHI TURBO', 18, W, { w: 700, st: 110, ls: 1 })],
  front: [70, 24, 35, 5, 16, M.texto('FRONT', 14, W, { w: 600, st: 100, an: 'middle', ls: 1 })],
  sparcoV: [46, 22, 4, 7, 40, `${M.texto('sparco', 8.4, W, { w: 520, st: 104, ls: 0.25 })}<rect x="1.2" y="2.3" width="34" height="0.9" fill="#fff"/>`],
  ptt: [14, 8, 1.5, 2, 60, M.texto('PTT', 4.6, W, { w: 700, st: 118, ls: 0.4 })],
  ...Object.fromEntries(['COMMS', 'PAGE', 'BRIGHT', 'DRIVER'].map((t) => ['c' + t, [26, 8, 13, 2, 40, M.texto(t, 5.0, W, { w: 640, st: 100, an: 'middle', ls: 0.25 })]])), // rótulos de la consola, leídos en la foto del habitáculo
  prodrive: [430, 70, 6, 18, 5, M.texto('prodrive', 40, W, { w: 600, st: 125, ls: 10 })],
};
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium', args: ['--no-sandbox'] });
const edt = (px, w, h, dentro) => { const INF = 1e12, g = new Float64Array(w * h); for (let i = 0; i < w * h; i++) g[i] = (px[i] > 127) === dentro ? 0 : INF; const f = (a, n) => { const d = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1); let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < n; q++) { let s; do { const r = v[k]; s = (a[q] + q * q - a[r] - r * r) / (2 * q - 2 * r); } while (s <= z[k] && --k > -1); k++; v[k] = q; z[k] = s; z[k + 1] = INF; } k = 0; for (let q = 0; q < n; q++) { while (z[k + 1] < q) k++; d[q] = (q - v[k]) ** 2 + a[v[k]]; } return d; };
  for (let x = 0; x < w; x++) { const a = new Float64Array(h); for (let y = 0; y < h; y++) a[y] = g[y * w + x]; const d = f(a, h); for (let y = 0; y < h; y++) g[y * w + x] = d[y]; } for (let y = 0; y < h; y++) { const d = f(g.subarray(y * w, y * w + w).slice(), w); g.set(d, y * w); } return g; };
const cuales = process.argv.slice(2);
for (const [n, [mw, mh, x0, y0, E, s]] of Object.entries(L)) { if (cuales.length && !cuales.includes(n)) continue; const P = 2, w = mw * E * P, h = mh * E * P; const p = await b.newPage({ viewport: { width: w, height: h } });
  await p.setContent(`<style>${M.css(f64)}body{margin:0;background:#000}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${-x0} ${-(mh - y0)} ${mw} ${mh}">${s}</svg>`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(120); const png = await p.screenshot({ path: path.join('/tmp/claude-0/s/669353113337/scratchpad/subaru/hoja', 'sdf_' + n + '.png') });
  const px = Buffer.from(await p.evaluate(async (u) => { const im = new Image(); im.src = u; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d'); g.drawImage(im, 0, 0); const d = g.getImageData(0, 0, c.width, c.height).data; let r = ''; const o = new Uint8Array(d.length / 4); for (let i = 0; i < o.length; i++) o[i] = d[i * 4]; const B = 32768; for (let i = 0; i < o.length; i += B) r += String.fromCharCode(...o.subarray(i, i + B)); return btoa(r); }, 'data:image/png;base64,' + png.toString('base64')), 'base64');
  const a = edt(px, w, h, true), c = edt(px, w, h, false), nw = w / P, nh = h / P, o = new Float32Array(6 + nw * nh); o.set([nw, nh, E, x0, y0, 0]);
  for (let y = 0; y < nh; y++) for (let x = 0; x < nw; x++) { let q = 0; for (let j = 0; j < P; j++) for (let i = 0; i < P; i++) { const k = (y * P + j) * w + x * P + i; q += Math.sqrt(a[k]) - Math.sqrt(c[k]); } o[6 + (nh - 1 - y) * nw + x] = q / (P * P) / (E * P); }
  fs.writeFileSync(path.join(R, 'assets/tex', n + '.sdf'), Buffer.from(o.buffer)); console.log(n, nw, nh); await p.close(); }
await b.close();
