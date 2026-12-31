// Rótulos en relieve (neumáticos y chapas caladas): se dibujan en vectorial y se guardan como campo de distancias en mm.
import fs from 'node:fs'; import path from 'node:path'; import { fileURLToPath } from 'node:url'; import { createRequire } from 'module'; import * as M from './marcas.mjs';
const { chromium } = createRequire(import.meta.url)('playwright-core'); const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); const f64 = (f) => fs.readFileSync(path.join(R, 'assets/fonts', f)).toString('base64');
const W = '#fff', K = '#000';
// nombre: [ancho mm, alto mm, x0, y0 (origen dentro del lienzo, desde abajo), píxeles por mm, dibujo]
const bfTx = (a, b, ex = '') => `<text font-family="AI" font-weight="880" font-size="65" textLength="612" lengthAdjust="spacingAndGlyphs" style="font-stretch:118%" ${ex}><tspan fill="${a}" ${a === 'none' ? 'stroke="none"' : ''}>BF</tspan><tspan fill="${b}" ${b === 'none' ? 'stroke="none"' : ''}>Goodrich</tspan></text>`;
export const L = {
  bf: [640, 76, 12, 14, 5, bfTx(W, 'none')],
  goodB: [640, 76, 12, 14, 5, bfTx('none', W, 'stroke="#fff" stroke-width="5" stroke-linejoin="round"')],
  goodA: [640, 76, 12, 14, 5, bfTx('none', W)],
  raptorC: [400, 70, 200, 10, 6, `<g transform="translate(0 0) scale(0.415) translate(-671 135)">${['r1', 'ap', 'o', 'r2'].map((k) => M.p(M.RAP[k], W, 's', 'fill-rule="evenodd"')).join('')}</g>`],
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
