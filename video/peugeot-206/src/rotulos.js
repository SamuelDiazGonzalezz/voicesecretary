// Rótulos de cada plano. Un mensaje por plano, con las palabras que dice la voz y en el momento en que las dice.
import { W, H, P } from './linea.js'; import { sat, mez, pr, cur, pe, ida } from './curvas.js'; import { T, mm, ap, V as Ve } from './motor3.js';
import { texto, ancho, ex, re, se, no, RO, ROC, TONO, MG } from './dib.js';
import { DD, DC, DT } from './conjunto.js'; import { INTER, RADI } from './vano.js'; import { yCil } from './propulsor.js'; import { LUG } from './interior.js';
import * as A1 from './planos/p1.js'; import * as A2 from './planos/p2.js'; import * as A3 from './planos/p3.js'; import * as A4 from './planos/p4.js'; import * as A5 from './planos/p5.js'; import * as A6 from './planos/p6.js'; import * as A7 from './planos/p7.js';
export const ROT = {}; const rot = (id, tono, dib) => { ROT[id] = { tono, dib }; };
const Y1 = 968, YA = 196; // línea base de los titulares: al pie o, si abajo está la pieza, arriba
// Titular al pie o arriba, con el velo del estudio por detrás
const tit = (h, s, t0, o = {}) => { const ar = o.arriba; if (o.v !== 0) h.velo(ar ? 'arriba' : 'abajo', o.v ?? 0.88, o.l ?? (ar ? 360 : 400), o.tv ?? t0, o.tv1); h.rotulo(s, o.x ?? MG, o.y ?? (ar ? YA : o.sub ? 922 : Y1), { t0, tam: 88, tamSub: 44, ...o }); };
// Titulares que se relevan en el mismo sitio: [texto, cuándo entra, apoyo]
const releva = (h, L, o = {}) => { const ar = o.arriba; if (o.v !== 0) h.velo(ar ? 'arriba' : 'abajo', o.v ?? 0.88, o.l ?? (ar ? 360 : 400), L[0][1], o.t1); L.forEach(([s, t0, sub], i) => h.rotulo(s, o.x ?? MG, o.y ?? (ar ? YA : Y1), { t0: i ? t0 + 0.04 : t0, t1: L[i + 1]?.[1] ?? o.t1 ?? null, tam: o.tam ?? 88, sub, tamSub: 44 })); };
// Titulares partidos en líneas cortas, para una columna estrecha: [[líneas], cuándo entra]
const columna = (h, L, o = {}) => { const tam = o.tam ?? 72; L.forEach(([ls, t0], i) => ls.forEach((s, j) => h.rotulo(s, o.x ?? MG, (o.y ?? 300) + j * tam * 1.14, { t0: (i ? t0 + 0.04 : t0) + j * 0.08, t1: L[i + 1]?.[1] ?? null, tam }))); };
// Palabras que se suman en la misma línea, cada una cuando la voz la dice; las anteriores bajan de intensidad
const fila = (h, L, o = {}) => { const tam = o.tam ?? 88, g = o.g ?? tam * 0.62, F = ex(tam, 660), w = L.map(([s]) => ancho(h.c, s, F, -tam * 0.006)); let x = o.x ?? MG; L.forEach(([s, t0], i) => { const sig = L[i + 1]?.[1]; h.rotulo(s, x, o.y ?? Y1, { t0, t1: o.t1, tam, d: 0.62, op: sig == null ? 1 : mez(1, o.baja ?? 0.5, pe(h.u, sig - 0.05, sig + 0.4)) }); x += w[i] + g; }); };
// Lista que se va sumando, una línea debajo de otra; cada línea entra con la voz, se queda y cede intensidad a la siguiente. La última línea queda en y
const lista = (h, L, o = {}) => { const tam = o.tam ?? 72, ar = o.arriba, y1 = o.y ?? (ar ? YA + (L.length - 1) * tam * 1.16 : Y1); if (o.v !== 0) h.velo(ar ? 'arriba' : 'abajo', o.v ?? 0.88, o.l ?? 330 + L.length * tam, L[0][1]); L.forEach(([s, t0], i) => { const sig = L[i + 1]?.[1]; h.rotulo(s, o.x ?? MG, y1 - (L.length - 1 - i) * tam * 1.16, { t0, t1: o.t1, tam, op: sig == null ? 1 : mez(1, o.baja ?? 0.62, pe(h.u, sig - 0.05, sig + 0.4)) }); }); };
// Flecha de pantalla de A a B
const flecha2 = (h, A, B, col, g = 6, a = 1) => { const n = [B[0] - A[0], B[1] - A[1]], l = Math.hypot(...n); if (l < 6 || a <= 0) return; const t = Math.min(32, l * 0.55), e = [B[0] - (n[0] / l) * t * 0.7, B[1] - (n[1] / l) * t * 0.7]; h.linea([A, e], col, g, a); h.punta(B, n, col, t, a); };
// Centro de gravedad, como en los planos: un círculo en cuartos
const cdg = (h, p, r, a = 1, col = h.k.ac) => { if (a <= 0) return; const c = h.c; c.save(); c.globalAlpha *= a; c.translate(p[0], p[1]); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = col; for (const q of [0, 2]) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, (q * Math.PI) / 2, ((q + 1) * Math.PI) / 2); c.fill(); } c.strokeStyle = col; c.lineWidth = Math.max(3, r * 0.13); c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.restore(); };

// ═════ presentación
rot('transversal', 'g', (h) => releva(h, [['Cuatro cilindros en línea', h.en('cuatro cilindros', 7) - 0.10], ['Motor transversal', h.en('posición transversal', 8) - 0.10]], { y: 1004 }));
rot('longitud', 'g', (h) => { const p = h.P([1.122, -1.36, 0.42]); h.cifra('4.005', p[0], p[1] - 26, { t0: A1.tLo - 0.10, uni: 'mm', tam: 104, tamU: 0.46, al: 'c' }); });
rot('batalla', 'c', (h) => tit(h, 'Batalla corta', h.en('batalla corta', 14) - 0.10));
rot('A1', 'g', (h) => tit(h, 'Peugeot 206 WRC', h.en('Peugeot 206 WRC', 19) - 0.10, { tam: 104 }));
rot('paquete', 'g', (h) => lista(h, [['Empaquetado extremo', h.en('empaquetado extremo', 22) - 0.10], ['Gestión electrónica', h.en('gestión electrónica', 24) - 0.16]], { tam: 76 }));
rot('rivales', 'c', (h) => h.llamada([3.44, 2.15, 1.0], [52, -46], ['Chasis', 'más largos'], { t0: h.en('chasis más largos', 28) + 0.35, tam: 50, rep: 18 }));
rot('C2', 'g', (h) => tit(h, 'Compacto acortado', h.en('compacto acortado', 42) - 0.10));
rot('foto_gt', 'g', (h) => { const t0 = h.en('206 GT', 45) - 0.12, t1 = h.en('homologación especial', 43) - 0.05; h.velo('abajo', 0.9, 460, t1); h.rotulo('206 GT', MG, 922, { t0, tam: 118, sub: 'Homologación especial', tamSub: 46, ts: t1 }); });
rot('gt', 'c', (h) => tit(h, 'Límite de longitud', h.en('límite de longitud', 47) - 0.10));
rot('despiece', 'r', (h) => tit(h, 'Anatomía completa', h.en('anatomía completa', 66) - 0.10, { t1: 2.35, tv1: 2.35, v: 0.6 }));

// ═════ estructura
rot('casco', 'g', (h) => tit(h, 'Base estructural', h.en('base estructural', 76) - 0.10, { y: 142, tam: 80, v: 0 }));
rot('familia', 'g', (h) => tit(h, 'Monocasco de acero reforzado', h.en('monocasco de acero', 80) - 0.10, { tam: 80, y: 990 }));
rot('ancho', 'c', (h) => { const a = h.P([0, 0, 1.52]); h.cifra('1.770', a[0], a[1] - 30, { t0: A2.tAn - 0.05, uni: 'mm', tam: 104, tamU: 0.46, al: 'c' }); });
rot('alto', 'c', (h) => { const a = h.P([3.55, 0, 1.30]); h.cifra('1.300', Math.min(W - MG, a[0] + 60), a[1] - 40, { t0: A2.tAl - 0.10, uni: 'mm', tam: 104, tamU: 0.46, al: 'd' }); });
rot('peso', 'r', (h) => { const t0 = 0.72; h.velo('abajo', 0.55, 420, t0); h.cifra(Math.round(A2.LEC(h.u)), MG, 930, { t0, fin: '1', uni: 'kg', tam: 190, tamU: 0.40, sub: 'Peso mínimo reglamentario', tamSub: 44, ts: h.en('peso mínimo', 90) - 0.05 }); });
rot('desmonta', 'c', (h) => tit(h, 'Desmontaje completo', h.en('desmontaba por', 96) + 0.50, { y: 996, tam: 76, v: 0 }));
rot('foto_monocascoG', 'g', (h) => tit(h, 'Sin material innecesario', h.en('material innecesario', 98) - 0.36));
rot('soldadura', 'g', (h) => tit(h, 'Soldadura de refuerzo', h.en('soldadura de refuerzo', 101) - 0.30));
rot('jaula', 'g', (h) => releva(h, [['Jaula antivuelco', h.en('jaula antivuelco', 105) - 0.10], ['Torretas de suspensión', h.en('las torretas', 109) - 0.10]], { arriba: 1, y: 172, tam: 62, v: 0.7 }));
rot('entreejes', 'c', (h) => { const { u } = h, tD = h.en('distancia entre ejes', 113) - 0.10, t68 = A2.t68 - 0.10, t86 = A2.t86, tz = t86 - 0.62; tit(h, 'Distancia entre ejes', tD, { t1: t68, v: 0, y: 1000 }); const m = h.P([1.2375, -1.72, 0]); h.cifra('2.468', m[0], m[1] + 128, { t0: t68, t1: tz + 0.10, uni: 'mm', tam: 118, tamU: 0.46, al: 'c' });
  if (u > tz) { const zs = [2.468, 2.486].map((x) => h.P([x, -0.905, 0.305 + 0.155])), t0 = t86 + 0.15; const p = (s, x, al, t) => { const F = ex(92, 700), w = ancho(h.c, s, F, -0.55), x0 = al === 'd' ? x - w : x, a = pr(u, t, t + 0.35); h.c.save(); h.c.globalAlpha *= a * 0.90; h.c.fillStyle = '#ffffff'; h.c.fillRect(x0 - 26, 250 - 88, w + 52, 118); h.c.restore(); texto(h.c, s, x, 250, F, '#14181e', pr(u, t + 0.05, t + 0.7), 0, { al }); }; p('2.468', zs[0][0] - 64, 'd', t0); p('2.486 mm', zs[1][0] + 64, 'i', t0 + 0.12); } });
rot('horquilla', 'g', (h) => { const t0 = h.en('respuesta de giro', 124) - 0.10, x = 944, y = 640; ['Respuesta', 'de giro', 'inmediata'].forEach((s, i) => h.rotulo(s, x, y + i * 92, { t0: t0 + i * 0.10, tam: 78 })); });
rot('torsion', 'c', (h) => tit(h, 'Rigidez torsional', h.en('rigidez torsional', 131) - 0.34, { v: 0 }));

// ═════ motor
rot('bloque', 'g', (h) => { const tA = h.en('de aluminio', 137) - 0.05, tX = h.en('familia XU', 138) - 0.10; h.rotulo('XU', MG - 4, 620, { t0: tX, tam: 176, peso: 740 }); texto(h.c, 'Familia', MG, 470, no(46, 440), h.k.sub, pr(h.u, tX - 0.05, tX + 0.60), 0, { esp: 0 }); texto(h.c, 'Bloque de aluminio', MG, 698, no(46, 440), h.k.sub, pr(h.u, tA, tA + 0.75), 0, { esp: 0 }); });
rot('cilindrada', 'g', (h) => { const v = A3.VOL(h.u).reduce((a, b) => a + b, 0) / 4; h.cifra(1997.5 * v, MG, 600, { t0: 0.10, dec: 1, fin: '1', tam: 144, sub: 'centímetros cúbicos', tamSub: 48, ts: h.en('centímetros cúbicos', 142) - 0.10 }); });
rot('valvulas', 'c', (h) => { h.rotulo('16 válvulas', 1110, 152, { t0: h.en('dieciséis válvulas', 145) - 0.10, tam: 58 }); h.rotulo('Doble árbol de levas', 1110, 230, { t0: h.en('doble árbol', 146) - 0.12, tam: 58 }); });
rot('compresion', 'g', (h) => h.cifra('8,5:1', MG, 620, { t0: h.en('8,5:1', 151) - 0.12, tam: 206, sub: 'Relación de compresión', tamSub: 48, ts: h.en('relación de compresión', 148) + 0.05 }));
rot('inclina', 'c', (h) => { const { u } = h, k = h.k, tI = h.en('inclinación hacia atrás', 161) - 0.10, tC = h.en('bajar el centro', 165) - 0.36, g = A3.GI(u); const O = h.P(ap(A3.MOTI(u), [0, 0, 0])), V0 = h.P(ap(mm(A3.MOTI(0)), [0, 0, 0.53])), V1 = h.P(ap(A3.MOTI(u), [0, 0, 0.53])); const a = pr(u, tI + 0.15, tI + 0.75), b = h.sal(tC, 0.4); if (a > 0) { h.c.save(); h.c.globalAlpha *= 1 - b; h.trazo([O, V0], cur.es(a), 'rgba(20,24,30,.75)', 4, 1, [18, 12]); h.trazo([O, V1], cur.es(a), k.ac, 7); if (g > 2) { const r = Math.hypot(V0[0] - O[0], V0[1] - O[1]) * 0.94, a0 = Math.atan2(V0[1] - O[1], V0[0] - O[0]), a1 = Math.atan2(V1[1] - O[1], V1[0] - O[0]), L = []; for (let i = 0; i <= 30; i++) { const q = mez(a0, a1, i / 30); L.push([O[0] + r * Math.cos(q), O[1] + r * Math.sin(q)]); } h.linea(L, k.ac, 7); const s = sat((g - 2) / 6), e = L.at(-1), f = L.at(-3); h.punta([e[0] + (e[0] - f[0]) * 0.2, e[1] + (e[1] - f[1]) * 0.2], [e[0] - f[0], e[1] - f[1]], k.ac, 34, s); } h.c.restore(); }
  releva(h, [['Motor inclinado hacia atrás', tI], ['Centro de gravedad más bajo', tC]], { tam: 80 }); if (u > tC) { const q = pe(u, tC + 0.1, tC + 0.6, cur.sal), c0 = h.P(ap(A3.MOTI(0), A3.CGM)), c1 = h.P(ap(A3.MOTI(9), A3.CGM)), m = pe(u, tC + 0.55, tC + 1.35, cur.es), p = [mez(c0[0], c1[0], m), mez(c0[1], c1[1], m)]; cdg(h, c0, 40, 0.35 * q * pr(m, 0, 0.2)); cdg(h, p, 40 * q, 1); const fl = pe(u, tC + 0.75, tC + 1.30, cur.es); flecha2(h, [p[0], p[1] + 58], [p[0], p[1] + 58 + 130 * fl], k.ac, 9, pr(fl, 0, 0.2)); } });
rot('guinada', 'g', (h) => { const { u } = h, tM = h.en('desplazar masa', 167) - 0.10, tG = h.en('eje de guiñada', 170) - 0.12, G = (z) => h.P([A3.GUI[0], A3.GUI[1], z]); const f = pe(u, tM + 0.35, tM + 1.35, cur.es), b = h.sal(tG + 0.2, 0.4); if (f > 0) { const A = h.P([-0.02, 0, 0.52]), B = h.P([mez(-0.02, 0.92, f), 0, 0.52]); flecha2(h, A, B, '#ffffff', 9, 1 - b); }
  const a = pe(u, tG - 0.55, tG + 0.25, cur.es); if (a > 0) { const A0 = G(0.0), B0 = G(1.46); h.linea([A0, [mez(A0[0], B0[0], a), mez(A0[1], B0[1], a)]], RO, 6, 1, [24, 13]); const an = pe(u, tG - 0.15, tG + 0.65, cur.es), Q = h.arco([A3.GUI[0], A3.GUI[1], 0.86], [0.52, 0, 0], [0, 0.52, 0], -160, 120, RO, 7, 1, an), k = pr(an, 0.85, 1); h.punta(Q.at(-1), [Q.at(-1)[0] - Q.at(-3)[0], Q.at(-1)[1] - Q.at(-3)[1]], RO, 36, k); }
  releva(h, [['Masa hacia el centro', tM], ['Eje de guiñada', tG]]); });
rot('brida', 'g', (h) => { const { u } = h, t0 = h.en('34 milímetros', 173) - 0.12, tB = h.en('la brida restrictora', 173) - 0.05, r = 0.017, z = 0.0635; // garganta de la brida, en los ejes del turbo
  h.velo('izq', 0.97, 1240, tB); h.cifra('34', MG, 300, { t0, uni: 'mm', tam: 216, tamU: 0.42 }); texto(h.c, 'Brida restrictora', MG, 372, no(48, 440), h.k.sub, pr(u, tB, tB + 0.8), 0, { esp: 0 }); const a = pr(u, t0 + 0.15, t0 + 0.9); if (a > 0) { const pA = h.P(ap(A3.TB, [r, 0, z])), pB = h.P(ap(A3.TB, [-r, 0, z])), e = cur.es(a), m = [(pA[0] + pB[0]) / 2, (pA[1] + pB[1]) / 2]; h.linea([[mez(m[0], pA[0], e), mez(m[1], pA[1], e)], [mez(m[0], pB[0], e), mez(m[1], pB[1], e)]], '#ffffff', 7); const n = [pB[0] - pA[0], pB[1] - pA[1]], f = pr(e, 0.6, 1); h.punta(pA, [-n[0], -n[1]], '#ffffff', 24, f); h.punta(pB, n, '#ffffff', 24, f); } });

// ═════ sobrealimentación
rot('turbo', 'c', (h) => tit(h, 'Garrett TR30R', h.en('Garrett', 191) - 0.12, { sub: 'Turbocompresor', ts: h.en('turbocompresor', 190) - 0.08, tv: h.en('turbocompresor', 190) - 0.1, l: 480 }));
rot('ecu', 'r', (h) => { const t0 = h.en('Magneti', 195) - 0.24; h.velo('abajo', 0.55, 460, 0); h.rotulo('Magneti', MG, 826, { t0, tam: 88 }); h.rotulo('Marelli', MG, 922, { t0: t0 + 0.08, tam: 88, sub: 'Gestión electrónica', tamSub: 44, ts: h.en('gestión electrónica', 193) - 0.02 }); }); // en dos líneas, para no llegar a los cables
rot('pie', 'g', (h) => h.llamada([-0.020, 0.105, 0.545], [170, -70], 'Acelerador', { t0: h.en('levantaba el pie', 214) - 0.35, tam: 52 }));
rot('senales', 'g', (h) => { const tA = h.en('anti-lag', 215) - 0.10, tE = h.en('encendido', 218) - 0.12, tI = h.en('inyección', 219) - 0.12; h.velo('abajo', 0.88, 420, tA); h.rotulo('Anti-lag', MG, Y1, { t0: tA, t1: tE - 0.02, tam: 104 }); fila(h, [['Encendido', tE + 0.02], ['Inyección', tI - 0.16]], { tam: 88 }); });
rot('chispa', 'g', (h) => lista(h, [['Chispa retrasada', h.en('retrasando la chispa', 219) - 0.02], ['Combustible sin quemar', h.en('combustible sin quemar', 221) - 0.14]], { tam: 70, y: 996 }));
rot('als', 'g', (h) => tit(h, 'Presión de soplado', h.en('la presión de soplado', 224) - 0.40));
rot('castigo', 'g', (h) => { const tT = h.en('turbina y tuberías', 228) - 0.10, tU = h.en('tuberías', 229) - 0.10; h.velo('abajo', 0.88, 420, tT); fila(h, [['Turbina', tT], ['Tuberías', tU]], { tam: 92 }); });
rot('G1', 'g', (h) => tit(h, 'Refrigeración', h.en('la refrigeración exigía', 232) - 0.02));
rot('inter', 'g', (h) => { h.velo('izq', 0.6, 900, 0); columna(h, [[['Intercooler', 'aire-aire'], h.en('intercooler aire-aire', 236) - 0.02], [['Radiadores', 'inclinados'], h.en('radiadores inclinados', 238) - 0.10]], { y: 893, tam: 66 }); });
rot('aceite', 'c', (h) => { const t1 = h.en('refrigeración de aceite', 240) - 0.02, t2 = h.en('cárter trabajado', 241) - 0.12; [['Refrigeración', 640, t1], ['de aceite', 712, t1 + 0.10], ['Cárter', 818, t2], ['trabajado', 890, t2 + 0.10]].forEach(([q, y, t0]) => h.rotulo(q, 1308, y, { t0, tam: 62 })); });
rot('evacua', 'g', (h) => tit(h, 'Evacuación térmica', h.en('evacuación térmica', 243) - 0.05));

// ═════ transmisión
rot('tren', 'g', (h) => tit(h, 'Transmisión', h.en('La transmisión', 247) - 0.02, { tam: 104 }));
rot('mecanico', 'c', (h) => { const tW = h.en('World Rally Cars', 250) - 0.10, tA = h.en('de la era', 250) + 0.25, tD = h.en('diferenciales mecánicos', 252) - 0.24; texto(h.c, 'World Rally Cars', MG, 850, no(50, 460), h.k.tx, pr(h.u, tW, tW + 0.75), h.sal(tD), { esp: 0 }); h.rotulo('2011 – 2016', MG, Y1, { t0: tA, t1: tD, tam: 104 }); h.rotulo('Diferenciales mecánicos', MG, Y1, { t0: tD + 0.04, tam: 88 }); });
rot('tres', 'g', (h) => { const { u } = h, { t3, tE } = A5.tTres, z = 0.045; const L = [[DD, 'Delantero', [-60, 190]], [DC, 'Central', [70, 250]], [DT, 'Trasero', [-90, 210]]]; L.forEach(([p, s, d], i) => h.llamada([p[0], p[1], p[2] + z], d, s, { t0: t3 + i * 0.30, tam: 48, rep: 26, lado: i === 1 ? 1 : -1 })); tit(h, 'Control electrónico', tE - 0.10, { arriba: 1, v: 0.7 }); });
rot('hidro', 'c', (h) => tit(h, 'Gestión hidráulica', h.en('gestión hidráulica', 264) - 0.36, { v: 0 }));
rot('reparto', 'c', (h) => { const { u } = h, t0 = h.en('50/50', 267) - 0.12, tR = h.en('reparto base', 265) - 0.05; const p = h.P([1.20, 0, 0.35]); h.cifra('50/50', p[0], p[1] - 78, { t0, tam: 176, al: 'c' }); const a = h.P([0.6, 0, 0.35]), b = h.P([1.9, 0, 0.35]), l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [(a[1] - b[1]) / l, (b[0] - a[0]) / l], d = 100 + 170 * Math.abs(n[0]); texto(h.c, 'Reparto base', p[0] + n[0] * d, p[1] + n[1] * d + 28, no(52, 460), h.k.tx, pr(u, tR, tR + 0.75), 0, { al: 'c', esp: 0 }); }); // siempre al lado de la transmisión, gire como gire el coche
rot('embrague', 'g', (h) => tit(h, 'Embrague multidisco de carbono', h.en('embrague multidisco', 271) - 0.20, { tam: 76 }));
rot('cajaJunto', 'g', (h) => { const tC = h.en('caja secuencial', 273) - 0.05, tX = h.en('desarrollada', 275) - 0.05; tit(h, 'Caja secuencial', tC, { sub: 'Desarrollada con Xtrac', ts: tX, l: 460 }); });
rot('marchas', 'c', (h) => { const { t5, t6 } = A5.tVel, tV = h.en('velocidades', 281) - 0.05, y = 962; h.velo('abajo', 0.8, 420, t5 - 0.1); h.cifra('5', MG, y, { t0: t5 - 0.10, tam: 190 }); const F = ex(190, 640), a5 = ancho(h.c, '5', F) + 54, ao = ancho(h.c, 'o', se(80, 560)) + 54; texto(h.c, 'o', MG + a5, y, se(80, 560), h.k.tx, pr(h.u, t6 - 0.25, t6 + 0.3), 0, {}); h.cifra('6', MG + a5 + ao, y, { t0: t6 - 0.10, tam: 190 }); texto(h.c, 'velocidades', MG + a5 + ao + ancho(h.c, '6', F) + 60, y, se(76, 600), h.k.tx, pr(h.u, tV, tV + 0.7), 0, {}); });
rot('leva', 'g', (h) => { const tA = h.en('accionamiento hidráulico', 284) - 0.10, tD = h.en('detrás del volante', 285) - 0.10; lista(h, [['Accionamiento hidráulico', tA], ['Detrás del volante', tD]], { tam: 74 }); });
rot('bloqueo', 'g', (h) => tit(h, 'Grado de bloqueo', h.en('grado de bloqueo', 290) - 0.10));
rot('curva', 'g', (h) => { const tR = h.en('rotación rápida', 291) - 0.10, { tTr } = A5.tCur; releva(h, [['Rotación rápida', tR], ['Tracción limpia', tTr - 0.02]]); });

// ═════ suspensión
rot('mcpherson', 'g', (h) => { const tM = h.en('McPherson', 305) - 0.10, tB = h.en('brazos inferiores', 304) - 0.10, tU = h.en('muelles helicoidales', 304) - 0.10; h.velo('arriba', 0.6, 300, tM); fila(h, [['McPherson', tM], ['Brazos inferiores', tB], ['Muelles helicoidales', tU]], { y: 158, tam: 55, baja: 0.62 }); });
rot('huella', 'c', (h) => { columna(h, [[['Huella', 'controlada'], h.en('la huella', 312) - 0.02]], { x: 1340, y: 250, tam: 72 }); lista(h, [['Gravilla rota', h.en('gravilla rota', 314) - 0.10], ['Asfalto abrasivo', h.en('asfalto abrasivo', 315) - 0.10]], { x: 1340, y: 512, tam: 48, v: 0 }); });
rot('amortiguador', 'g', (h) => tit(h, 'Depósito externo', h.en('depósitos externos', 317) - 0.10, { sub: 'Alta capacidad', ts: h.en('alta capacidad', 318) - 0.40, l: 460 }));
rot('barra', 'c', (h) => columna(h, [[['Barra', 'estabilizadora'], h.en('barras estabilizadoras', 319) - 0.05]], { x: 640, y: 300, tam: 76 })); // en el hueco entre los dos amortiguadores
rot('foto_mando', 'g', (h) => tit(h, 'Regulación desde el habitáculo', h.en('regulación desde', 321) - 0.02, { tam: 78 }));
rot('J1', 'g', (h) => tit(h, 'Soluciones activas en asfalto', h.en('soluciones activas', 324) - 0.05, { tam: 80 }));
rot('recorrido', 'c', (h) => { const { u } = h, t0 = h.en('el recorrido', 330) - 0.10, a = pe(u, t0, t0 + 0.7, cur.es), y = -0.80; const A = h.P([0.52, y, 0.305 + A6.RT / 2]), B = h.P([0.52, y, 0.305 - A6.RT / 2]), m = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2]; if (a > 0) { const p = [mez(m[0], A[0], a), mez(m[1], A[1], a)], q = [mez(m[0], B[0], a), mez(m[1], B[1], a)]; h.linea([p, q], ROC, 6); const f = pr(a, 0.5, 0.9), n = [B[0] - A[0], B[1] - A[1]]; h.punta(p, [-n[0], -n[1]], ROC, 30, f); h.punta(q, n, ROC, 30, f); } tit(h, 'Recorrido', t0 + 0.05, { v: 0, tam: 76 }); });
rot('salto', 'g', (h) => fila(h, [['Finlandia', h.en('Finlandia', 336) - 0.12], ['Rally Acrópolis', h.en('Rally Acrópolis', 337) - 0.12]], { tam: 92 }));

// ═════ frenos
rot('K1', 'g', (h) => { const t0 = h.en('1.230', 339) - 0.12; h.velo('abajo', 0.88, 430, t0); h.cifra('1.230', MG, Y1, { t0, uni: 'kg', tam: 176, tamU: 0.42 }); });
rot('freno355', 'c', (h) => h.cifra('355', 1424, 590, { t0: A6.t355 - 0.10, uni: 'mm', tam: 126, tamU: 0.40, sub: 'Discos ventilados', tamSub: 48, ts: h.en('discos ventilados', 345) + 0.05 }));
rot('pinza', 'g', (h) => { tit(h, 'Pinza monobloque de aluminio', h.en('pinzas monobloque', 351) - 0.05, { tam: 76, y: 912, l: 480 }); fila(h, [['Múltiples pistones', h.en('múltiples pistones', 353) - 0.12], ['Refrigeración dedicada', h.en('refrigeración dedicada', 354) - 0.12]], { tam: 52, y: 996 }); });
rot('freno300', 'c', (h) => { h.cifra('300', MG, 590, { t0: A6.t300 - 0.10, t1: A6.tCab - 0.10, uni: 'mm', tam: 134, tamU: 0.40, sub: 'En tierra', tamSub: 50, ts: A6.t300 + 0.20 }); columna(h, [[['Llantas', 'de quince', 'pulgadas'], h.en('llantas reforzadas', 361) - 0.10], [['Mayor', 'perfil', 'de goma'], A6.tGo - 0.10]], { x: 1470, y: 220, tam: 60 }); });
rot('mando', 'g', (h) => tit(h, 'Repartidor de frenada', h.en('repartidor de frenada', 364) + 0.10, { v: 0.92 }));
// Reparto entre ejes: la fuerza que recibe cada bomba, en flechas que crecen y menguan con el mando
rot('balanza', 'g', (h) => { const { u } = h, tE = h.en('entre ejes', 367) - 0.10, b = A6.BAL(u); [['Eje trasero', 1 - b, 0.0375, '#f2f4f6'], ['Eje delantero', b, -0.0375, RO]].forEach(([s, k, y3, col], i) => { const t0 = tE + (1 - i) * 0.18, a = pe(u, t0 + 0.05, t0 + 0.75, cur.es), p = h.P([0.004, y3, 0.070]), x = 1418; h.rotulo(s, x, p[1] + 18, { t0, tam: 50, peso: 640 }); flecha2(h, [x - 34, p[1]], [x - 34 - (470 * k - 60) * a, p[1]], col, 11, pr(a, 0, 0.3)); }); });

// ═════ carrocería
rot('musculo', 'g', (h) => tit(h, 'Paragolpes ensanchados', h.en('paragolpes ensanchados', 373) - 0.05, { tam: 80, y: 1000, v: 0.7 }));
rot('frente', 'g', (h) => { tit(h, 'Radiadores y frenos', h.en('radiadores y frenos', 383) - 0.45, { arriba: 1, v: 0.6 }); });
rot('calor', 'c', (h) => columna(h, [[['Evacuar', 'el calor'], h.en('evacuar el calor', 385) - 0.02]], { y: YA, tam: 70 })); // en dos líneas, para no cruzarse con el aire caliente
rot('ala', 'g', (h) => tit(h, 'Apoyo aerodinámico', h.en('generar apoyo', 387) - 0.02, {}));
rot('derrape', 'c', (h) => { const { u } = h, t0 = h.en('ángulo de derrape', 392) - 0.15, g = A7.GUI7(u), O = [1.12, 0, 1.2], a = pe(u, t0 - 0.35, t0 + 0.45, cur.es), L = 2.62; const Q = (an, l) => h.P([O[0] - l * Math.cos((an * Math.PI) / 180), O[1] - l * Math.sin((an * Math.PI) / 180), O[2]]); if (a > 0) { const O0 = h.P(O), A = Q(0, L * a), B = Q(g, L * a); h.linea([O0, A], 'rgba(20,24,30,.85)', 4, 1, [18, 12]); h.linea([O0, B], ROC, 6); const n = 30, r = 2.30, pts = []; for (let i = 0; i <= n; i++) pts.push(Q(mez(0, g, i / n), r)); h.trazo(pts, pr(a, 0.5, 1), ROC, 6); } h.rotulo('Ángulo de derrape', MG, 990, { t0, tam: 70 }); });

// ═════ pilotos
rot('foto_temporada2000G', 'g', (h) => tit(h, 'Marcus Grönholm', 0.10, { tam: 104 }));
rot('heroe', 'r', (h) => { const tA = h.en('2000', 415) - 0.12, tB = h.en('rematando', 415) - 0.05; h.velo('abajo', 0.62, 470, h.en('primer título', 413) - 0.05); [['2000', 'Primer título', MG, tA, h.en('primer título', 413) - 0.05], ['2002', 'Segundo título', 940, tB, tB + 0.10]].forEach(([n, s, x, t0, ts], i) => { const op = i ? 1 : mez(1, 0.62, pe(h.u, tB - 0.05, tB + 0.4)); h.cifra(n, x, 908, { t0, tam: 200, peso: 740, op }); texto(h.c, s, x, 984, no(50, 460), h.k.tx, pr(h.u, ts, ts + 0.7), 0, { esp: 0, op }); }); });
rot('madurez', 'g', (h) => lista(h, [['Madurez electrónica', h.en('madurez electrónica', 419) - 0.05], ['y aerodinámica', h.en('aerodinámica', 420) - 0.15]], { tam: 72, y: 1004, baja: 1 }));
rot('N1', 'g', (h) => { const t0 = h.en('Cataluña', 436) - 0.12; h.velo('abajo', 0.9, 420, t0); fila(h, [['Cataluña', t0], ['San Remo', h.en('San Remo', 437) - 0.12], ['Córcega', h.en('Córcega', 438) - 0.24]], { tam: 92 }); });
rot('foto_auriol', 'g', (h) => tit(h, 'Didier Auriol', 0.10, { tam: 104, sub: 'Veteranía y consistencia', tamSub: 46, ts: h.en('veteranía', 441) - 0.55, l: 480 }));
rot('foto_rovanpera2', 'g', (h) => tit(h, 'Harri Rovanperä', h.en('Harri', 444) - 0.10, { tam: 104, sub: 'Puntos de constructores', tamSub: 46, ts: h.en('suma de puntos', 446) - 0.30, l: 480 }));

// ═════ final
rot('recap', 'g', (h) => { const [tMt, tTr, tCh, tPl] = A7.RCH; const tP = h.en('precisión quirúrgica', 466) - 0.10; lista(h, [['Motor turbo inclinado', tMt - 0.08], ['Electrónica de tracción', tTr - 0.08], ['Chasis corto', tCh - 0.08]], { tam: 58, y: 1004, t1: tP - 0.30 }); h.rotulo('Precisión quirúrgica', MG, Y1, { t0: tP, tam: 92 }); });
