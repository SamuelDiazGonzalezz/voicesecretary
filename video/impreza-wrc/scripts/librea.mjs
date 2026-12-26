// Librea del Impreza WRC de Portugal 2000 redibujada en vectorial sobre las cotas del plano. Un lienzo por cara, en milímetros.
import { createRequire } from 'module'; import fs from 'fs'; import path from 'path'; import { fileURLToPath } from 'url'; import * as M from './marcas.mjs';
const { chromium } = createRequire(import.meta.url)('playwright-core'); const R = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'); const { AM, AM2, CY, BL } = M;
const f64 = (f) => fs.readFileSync(path.join(R, 'assets/fonts', f)).toString('base64');
const X0 = -950, LX = 4500, Z1 = 1500, HW = 1000, AZ = '#0b50ae', NG = '#101216';
const pol = (p, c) => `<polygon points="${p.map((q) => q.join(',')).join(' ')}" fill="${c}"/>`;
function lateral(der) {
  const en = (x, z, s, k = 1) => `<g transform="translate(${x - X0} ${Z1 - z}) scale(${der ? -k : k} ${k})">${s}</g>`; // los rótulos no se espejan en el lado derecho
  const ini = (x0, x1) => (der ? x1 : x0); let s = `<rect width="${LX}" height="${Z1}" fill="${AZ}"/>`;
  s += `<g transform="translate(${-X0} ${Z1})">${M.cometa()}</g>`;
  s += en(ini(1718, 2094), 366, M.subaru(46, AM2)); s += en(ini(1420, 1742), 858, M.texto('www.swrt.com', 25, BL, { w: 700, incl: 14, st: 100, ls: 4 }));
  // Panel de salida del Rally de Portugal
  const pn = (d, c) => `<path transform="translate(${-X0} ${Z1})" d="${d}" fill="${c}"/>`; s += pn('M532,-834 H1080 V-392 H532 Z', '#f3f4f2') + pn('M532,-392 H1080 V-316 H532 Z', '#13703f');
  s += en(ini(546, 1066), 334, M.texto('SOLVERDE', 42, '#f3f4f2', { w: 800, st: 116, ls: 9 })); s += en(806, 424, M.texto('3', 262, NG, { an: 'middle', w: 800, st: 74 }));
  s += en(ini(560, 1050), 764, M.texto('AIR PORTUGAL', 40, '#c5202b', { w: 700, st: 100, ls: 5 }));
  s += en(ini(548, 1000), 842, M.texto('ENTREPOSTO COMERCIAL', 17, BL, { w: 700, st: 110, ls: 6 }));
  // Aleta delantera
  s += en(ini(236, 452), 762, M.pirelli(36, AM2)); s += en(ini(292, 440), 704, M.texto('BILSTEIN', 24, AM2, { w: 800, st: 104 })); s += en(ini(292, 440), 662, M.texto('SPARCO', 24, AM2, { w: 800, st: 112, incl: 10 })); s += en(ini(320, 440), 620, M.texto('STANDOX', 21, AM2, { w: 800, st: 100 }));
  // Paragolpes delantero
  s += en(ini(-582, -440), 502, M.alcon(26, AM2)); s += en(ini(-604, -430), 352, M.robin(172, AM2));
  // Derivas del alerón
  [['Hella', 3190, 3330, 1168], ['SPARCO', 3140, 3300, 1130], ['STANDOX', 3095, 3270, 1092], ['IHI TURBO', 3060, 3245, 1054], ['BILSTEIN', 3030, 3215, 1016]].forEach(([t, a, c, z], i) => { const w = c - a; s += en(ini(a, c), z, `<g>${M.texto(t, 24, BL, { w: 800, st: 104, incl: i % 2 ? 0 : 10 })}</g>`); });
  // Paragolpes trasero
  s += en(ini(2978, 3154), 356, M.robin(172, AM2));
  return s;
}
// Planta: x hacia la derecha = hacia atrás; y crece hacia abajo = lado derecho del coche
function superior() {
  let s = `<rect width="${LX}" height="2000" fill="${AZ}"/>`; const cap = (x, y, k, d) => `<g transform="translate(${x - X0} ${y + HW}) rotate(-90) scale(${k} ${-k})">${d}</g>`; // se lee desde delante: arriba = hacia la luna
    // Visto de frente, la bola del cometa cae a la izquierda de la imagen (lado derecho del coche)
  s += cap(-655, 318, 1, `<g transform="scale(0.455 0.62) translate(-1118 372)">${M.cometa()}</g>`); s += cap(-655, 318 - 274, 1, `<g>${M.subaru(33, AM)}</g>`);
  return s;
}
function frontal() { // y a la derecha de la imagen = lado izquierdo del coche → el lienzo va en y creciente, así que se espeja
  let s = `<rect width="2000" height="1500" fill="${AZ}"/>`; const en = (y, z, d) => `<g transform="translate(${y + HW} ${Z1 - z}) scale(-1 1)">${d}</g>`;
  s += en(622, 302, M.sti(84, BL)) + en(-474, 302, M.sti(84, BL)); s += en(134, 530, M.texto('W18 SRT', 25, BL, { w: 700, st: 116, ls: 8 })); s += en(186, 212, M.texto('prodrive', 26, BL, { w: 500, st: 125, ls: 14 }));
  return s;
}
function trasera() {
  let s = `<rect width="2000" height="1500" fill="${AZ}"/>`; const en = (y, z, d) => `<g transform="translate(${y + HW} ${Z1 - z})">${d}</g>`;
  s += en(-304, 612, `<g transform="scale(0.525 0.575) translate(-1118 372)">${M.cometa()}</g>`) + en(10, 612, M.subaru(34, AM));
  s += en(-622, 368, M.pirelli(62, AM2)) + en(320, 368, M.pirelli(62, AM2)); s += en(-230, 497, M.texto('ENTREPOSTO COMERCIAL', 19, BL, { w: 700, st: 112, ls: 8 })); return s;
}
const mat = () => `<rect width="524" height="112" rx="8" fill="#e0a53a"/><g transform="translate(262 92)">${M.texto('W18 SRT', 74, '#14110c', { an: 'middle', w: 700, st: 86, ls: 6 })}</g>`;
const caras = { librea_izq: [LX, 1500, lateral(false), 1.8], librea_der: [LX, 1500, lateral(true), 1.8], librea_sup: [LX, 2000, superior(), 1.6], librea_ft: [2000, 3000, `<svg width="2000" height="1500">${frontal()}</svg><svg y="1500" width="2000" height="1500">${trasera()}</svg>`, 1.6], matricula: [524, 112, mat(), 2] };
const b = await chromium.launch({ executablePath: '/opt/pw-browsers/chromium' }); fs.mkdirSync(path.join(R, 'assets/tex'), { recursive: true });
await Promise.all(Object.entries(caras).map(async ([n, [w, h, s, k]]) => { const p = await b.newPage({ viewport: { width: Math.round(w * k), height: Math.round(h * k) } }); await p.setContent(`<style>${M.css(f64)}body{margin:0;background:transparent}svg{display:block}</style><svg xmlns="http://www.w3.org/2000/svg" width="${w * k}" height="${h * k}" viewBox="0 0 ${w} ${h}">${s}</svg>`); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(150); await p.screenshot({ path: path.join(R, 'assets/tex', n + '.png'), omitBackground: true }); await p.close(); }));
await b.close(); console.log('librea lista');
