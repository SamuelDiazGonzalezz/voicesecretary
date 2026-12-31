// Rótulos de cada plano. Un mensaje por plano, con las palabras que dice la voz y en el momento en que las dice.
import { W, H, P } from './linea.js'; import { sat, mez, pr, cur, pe } from './curvas.js'; import { ap } from './motor3.js';
import { ancho, ex, MG } from './dib.js'; import { portada, lineal, cierre } from './graficas.js'; import { TRAMOS } from './tramos.js';
import * as A2 from './planos/p2.js'; import * as A3 from './planos/p3.js'; import * as A5 from './planos/p5.js'; import * as A6 from './planos/p6.js'; import * as A7 from './planos/p7.js';
export const ROT = {}; const rot = (id, tono, dib) => { ROT[id] = { tono, dib }; }; const vid = (f, dib) => { if (!TRAMOS['v' + f]) throw new Error('no hay toma ' + f); rot('v' + f, 'g', dib); };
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
const lista = (h, L, o = {}) => { const F0 = ex(o.tam ?? 72, 640); const tam = o.tam ?? 72, ar = o.arriba, y1 = o.y ?? (ar ? YA + (L.length - 1) * tam * 1.16 : Y1); if (o.v !== 0) h.velo(ar ? 'arriba' : 'abajo', o.v ?? 0.88, o.l ?? 330 + L.length * tam, L[0][1]); L.forEach(([s, t0], i) => { const sig = L[i + 1]?.[1]; h.rotulo(s, o.x ?? MG, y1 - (L.length - 1 - i) * tam * 1.16, { t0, t1: o.t1, tam, op: sig == null ? 1 : mez(1, o.baja ?? 0.62, pe(h.u, sig - 0.05, sig + 0.4)) }); if (o.tacha) { const w = ancho(h.c, s, F0, -tam * 0.006), yy = y1 - (L.length - 1 - i) * tam * 1.16 - tam * 0.27, x = o.x ?? MG, q = pe(h.u, t0 + o.tacha, t0 + o.tacha + 0.45, cur.es); if (q > 0) h.linea([[x - 8, yy], [x - 8 + (w + 16) * q, yy]], h.k.ac, tam * 0.075); } }); };
// Un mismo rótulo que se mantiene al cambiar de toma: entra en `a` y sale en `b`, instantes del vídeo
const seguido = (fs, s, a, b, o = {}) => fs.forEach((f) => vid(f, (h) => { const z = h.t - h.u; tit(h, s, a - z, { ...o, t1: b == null ? null : b - z, tv1: b == null ? undefined : b - z }); }));
// Flecha de pantalla de A a B
const flecha2 = (h, A, B, col, g = 6, a = 1) => { const n = [B[0] - A[0], B[1] - A[1]], l = Math.hypot(...n); if (l < 6 || a <= 0) return; const t = Math.min(32, l * 0.55), e = [B[0] - (n[0] / l) * t * 0.7, B[1] - (n[1] / l) * t * 0.7]; h.linea([A, e], col, g, a); h.punta(B, n, col, t, a); };
// Centro de gravedad, como en los planos: un círculo en cuartos
const cdg = (h, p, r, a = 1, col = h.k.ac) => { if (a <= 0) return; const c = h.c; c.save(); c.globalAlpha *= a; c.translate(p[0], p[1]); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(0, 0, r, 0, 7); c.fill(); c.fillStyle = col; for (const q of [0, 2]) { c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, r, (q * Math.PI) / 2, ((q + 1) * Math.PI) / 2); c.fill(); } c.strokeStyle = col; c.lineWidth = Math.max(3, r * 0.13); c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.restore(); };

// ═════ presentación
rot('portada', 'g', portada);
rot('arranque', 'g', (h) => releva(h, [['V8 atmosférico de cinco litros', h.en('V8 atmosférico de') - 0.10], ['Chasis tubular de acero T45', h.en('chasis tubular de') - 0.10], ['Dos amortiguadores FOX por rueda', h.en('y suspendido sobre') + 0.15], ['350 mm de recorrido', h.en('trescientos cincuenta milímetros') - 0.10]], { tam: 78 }));
vid(2945, (h) => tit(h, 'Ford Raptor T1+', h.en('Ford Raptor T1+') - 0.10, { tam: 108 }));
vid(3942, (h) => tit(h, 'Fiabilidad térmica', 0.12)); vid(2155, (h) => tit(h, 'Dakar 2027', h.en('para el Dakar') - 0.05, { tam: 108 }));
rot('turbos', 'c', (h) => tit(h, 'Bloques turboalimentados', h.en('bloques turboalimentados') - 0.35));
rot('electrica', 'g', (h) => tit(h, 'Soluciones electrificadas', h.en('soluciones electrificadas') - 0.05));
seguido([6029, 6558], 'Ford Racing y M-Sport', P('Ford Racing y M-Sport apostaron') - 0.08, P('Ford Racing y M-Sport apostaron') + 2.3, { d: 0.45 }); vid(8686, (h) => tit(h, 'Mecánica honesta', 0.10));
for (const f of [3473, 1661, 917, 3169]) vid(f, (h) => { const z = h.t - h.u; h.velo('abajo', 0.88, 400, P('kilómetros, arena y') - z); fila(h, [['Kilómetros', P('kilómetros, arena y') - 0.08 - z], ['Arena', P('arena y fallos') - 0.06 - z], ['Fallos corregidos', P('fallos corregidos en') - 0.05 - z]], { tam: 72, baja: 0.62 }); });
rot('anatomia', 'c', (h) => tit(h, 'Anatomía completa', h.en('la anatomía completa') - 0.10, { tam: 96 }));

// ═════ de 2026 a 2027
rot('salto', 'g', (h) => { const a = h.en('de 2026 a') - 0.05, b = h.en('a 2027 hay') - 0.05, y = Y1; h.velo('abajo', 0.88, 420, a); const F = ex(120, 700), w = h.rotulo('2026', MG, y, { t0: a, tam: 120, peso: 700, op: mez(1, 0.6, pe(h.u, b, b + 0.5)) }) || ancho(h.c, '2026', F, -0.72); const k = pe(h.u, b - 0.15, b + 0.45, cur.es), x0 = MG + w + 44; flecha2(h, [x0, y - 42], [x0 + 130 * k, y - 42], h.k.ac, 7, sat(k * 3)); h.rotulo('2027', x0 + 130 + 44, y, { t0: b + 0.10, tam: 120, peso: 700 }); });
seguido([5786, 5839], 'Tercer año en pista', P('marca el tercer año') - 0.05, null);
vid(1177, (h) => tit(h, 'Dos semanas de raid', 0.20));
rot('fatiga', 'g', (h) => releva(h, [['Fatiga de los materiales', h.en('la fatiga de sus') - 0.85], ['Peso en orden de marcha', h.en('el peso en orden') - 0.30]]));
rot('acceso', 'c', (h) => tit(h, 'Acceso mecánico', h.en('acceso mecánico') - 0.10));
seguido([9315, 1105], 'Cura de adelgazamiento', P('la cura de adelgazamiento') - 0.75, null);
rot('aero', 'g', (h) => tit(h, 'Rediseño aerodinámico', h.en('rediseño aerodinámico') - 0.05, { d: 0.5 }));
rot('cinco', 'c', (h) => tit(h, 'Cinco unidades oficiales', h.en('cinco unidades oficiales') - 0.60));
rot('decoracion', 'g', (h) => tit(h, 'Nivel de detalle', h.en('nivel de detalle') - 0.10));

// ═════ chasis y carrocería
rot('tubos', 'g', (h) => tit(h, 'Chasis tubular de acero T45', h.en('el chasis tubular') - 0.05));
rot('espacial', 'c', (h) => tit(h, 'Jaula espacial', h.en('jaula espacial') - 0.95));
rot('acero', 'c', (h) => tit(h, 'Acero al carbono-manganeso', h.en('acero al carbono-manganeso') - 0.10, { sub: 'De alta resistencia', ts: h.en('de alta resistencia') - 0.75 }));
rot('aterriza', 'g', (h) => tit(h, 'Aterrizajes violentos', h.en('aterrizajes violentos') - 0.10));
rot('impacto', 'g', (h) => tit(h, 'Impactos laterales', h.en('impactos laterales') - 0.02));
rot('torsion', 'b', (h) => tit(h, 'Torsión continua', h.en('de torsión continua') - 0.10));
rot('paneles', 'c', (h) => tit(h, 'Paneles de fibra de carbono', h.en('los paneles de carrocería') + 0.10));
rot('polvo', 'a', (h) => lista(h, [['Protección térmica', 0.02], ['Evacuación de polvo', h.en('evacuación de polvo') - 0.35]], { tam: 76 }));
rot('cambio', 'c', (h) => tit(h, 'Sustitución rápida', h.en('sustitución rápida') - 0.15));
rot('foto_ford2025', 'g', (h) => tit(h, 'Ford Raptor T1+ 2025', h.en('respecto al coche') - 0.10));
rot('optimiza', 'c', (h) => lista(h, [['Optimización del peso', 0.06], ['Ergonomía', h.en('la ergonomía') - 0.20]], { tam: 76 }));
rot('cura', 'g', (h) => { const t0 = h.en('alrededor de cincuenta') - 0.10; h.velo('izq', 0.62, 980, t0); h.rotulo('Alrededor de', MG, 402, { t0, tam: 58, peso: 560 }); h.cifra(Math.round(50 * pe(h.u, t0 + 0.1, t0 + 1.2, cur.su)), MG, 640, { t0: t0 + 0.10, fin: '50', uni: 'kg menos', tam: 236, tamU: 0.30, sub: 'Frente al diseño inicial', tamSub: 44, ts: h.en('frente al diseño') - 0.05 }); });
rot('bascula', 'c', (h) => { const t0 = h.en('2.010 kilogramos') - 0.35, t1 = h.en('peso mínimo reglamentario') - 0.10; h.velo('abajo', 0.88, 460, t1); h.cifra('2.010', MG, 912, { t0, uni: 'kg', tam: 190, tamU: 0.40, sub: 'Peso mínimo reglamentario de la FIA', tamSub: 44, ts: t1 }); });
rot('orden', 'c', (h) => { const t0 = h.en('los 2.050 kilogramos') - 0.05; h.velo('abajo', 0.88, 460, t0); h.cifra('2.050', MG, 912, { t0, uni: 'kg', tam: 190, tamU: 0.40, sub: 'En orden de marcha', tamSub: 44, ts: h.en('en orden de marcha') - 0.05 }); });
rot('capoTras', 'g', (h) => tit(h, 'Capó trasero', 0.04, { d: 0.45 }));
rot('lexan', 'c', (h) => tit(h, 'Parabrisas de Lexan', h.en('Lexan más ligero') - 0.30, { sub: 'Más ligero y más resistente a los impactos', ts: h.en('más ligero') - 0.05 }));
rot('puertas', 'c', (h) => tit(h, 'Puertas tipo ala de gaviota', h.en('puertas tipo ala') - 0.10));
rot('camaras', 'c', (h) => tit(h, 'Sistema de cámaras', h.en('un sistema de cámaras') - 0.45));
rot('estela', 'g', (h) => { h.velo('izq', 0.75, 620, 0.1); const a = h.P([-0.10, 0, 0.165]), b = h.P([-0.10, 0, -0.175]); const F = { tam: 50, peso: 580 }; h.rotulo('Retrovisor', MG, a[1] + 16, { ...F, t0: 0.10 }); h.rotulo('Cámara', MG, b[1] + 16, { ...F, t0: 0.30 }); tit(h, 'Menos resistencia aerodinámica', h.en('la resistencia aerodinámica') - 0.80, { tam: 76, y: 1000 }); });

// ═════ motor
rot('abre', 'g', (h) => tit(h, 'El corazón del Raptor T1+', h.en('el corazón que') - 0.10));
rot('coyote', 'g', (h) => tit(h, 'Ford Coyote V8', h.en('Ford Coyote V8') - 0.10, { tam: 104, sub: 'Atmosférico, 5,0 litros', ts: h.en('atmosférico de 5,0') - 0.05 }));
rot('ocho', 'c', (h) => tit(h, 'Ocho cilindros atmosférico', h.en('ocho cilindros atmosférico') - 0.10));
rot('sobra', 'c', (h) => lista(h, [['Intercoolers', h.en('los intercoolers de') - 0.10], ['Tuberías de sobrealimentación', h.en('las tuberías de') - 0.10], ['Válvulas de descarga', h.en('las válvulas de') - 0.10], ['Carga térmica extrema', h.en('la carga térmica') - 0.10]], { tam: 50, tacha: 0.95 }));
vid(1301, (h) => h.cifra('40', MG, 940, { t0: h.en('cuarenta grados') - 0.10, uni: '°C', tam: 190, tamU: 0.44 }));
rot('lineal', 'g', (h) => { lineal(h, 190, 800, 900, 250, 0.05); h.rotulo('Par completamente lineal', MG, 1000, { t0: h.en('completamente lineal') - 0.70, tam: 76 }); });
vid(3765, (h) => tit(h, 'Precisión milimétrica', 0.05));
rot('instante', 'g', (h) => tit(h, 'Respuesta instantánea', h.en('respuesta instantánea') - 0.05, { sub: 'Sin turbo lag', ts: h.en('sin turbo lag') - 0.45 }));
rot('tiempos', 'c', (h) => releva(h, [['Equilibrio de rendimiento', h.en('sistema de equilibrio') + 0.30, 'Reglamento de la FIA'], ['Categoría Ultimate', h.en('la categoría Ultimate') - 0.10]]));
rot('potencia', 'c', (h) => { const t0 = h.en('los 360 caballos') - 0.05; h.cifra(Math.round(360 * pe(h.u, t0, t0 + 1.1, cur.su)), MG, 600, { t0, fin: '360', uni: 'CV', tam: 270, tamU: 0.30, sub: 'A 5.250 rpm', tamSub: 60, ts: h.en('a 5.250 revoluciones') - 0.05 }); });
rot('parMotor', 'g', (h) => { const t0 = h.en('de 540 newton-metro') - 0.05; h.cifra(Math.round(540 * pe(h.u, t0, t0 + 1.1, cur.su)), MG + 10, 600, { t0, fin: '540', uni: 'Nm', tam: 270, tamU: 0.30, sub: 'A 4.250 rpm', tamSub: 60, ts: h.en('a 4.250 revoluciones') - 0.05 }); });
rot('radiadores', 'b', (h) => tit(h, 'Refrigeración sobredimensionada', 0.0, { d: 0.38, tam: 80 }));
rot('cojinetes', 'c', (h) => tit(h, 'Supervivencia mecánica', h.en('supervivencia mecánica') - 0.35, { d: 0.5 }));
vid(4439, (h) => tit(h, 'A plena carga', h.en('a plena carga') - 0.10));

// ═════ transmisión
rot('caja', 'c', (h) => tit(h, 'Caja secuencial SADEV', h.en('secuencial SADEV') - 0.40, { sub: 'Seis velocidades', ts: h.en('seis velocidades') - 0.65 }));
rot('integral', 'c', (h) => tit(h, 'Tracción integral 4x4', h.en('tracción integral') - 0.10));
rot('terrenos', 'g', (h) => { h.velo('abajo', 0.88, 400, A5.tAs - 0.9); fila(h, [['Asfalto', A5.tAs - 0.9], ['Arena suelta', A5.tAr - 0.12], ['Roca volcánica', A5.tRo - 0.10]], { tam: 72, baja: 0.55 }); });
rot('tresDif', 'c', (h) => tit(h, 'Tres diferenciales autoblocantes', h.en('tres diferenciales autoblocantes') - 0.25, { tam: 82, t1: h.D - 0.02, tv1: h.D }));
rot('rampas', 'c', (h) => releva(h, [['Simplicidad mecánica', h.en('simplicidad mecánica') - 0.10], ['Sin diferenciales activos', h.en('diferenciales activos') - 0.15, 'Restringidos por la normativa FIA']], { y: 922 }));
seguido([3855, 3814], 'Polvo y vibración', P('polvo y vibración') - 0.15, P('polvo y vibración') + 2.2);

// ═════ suspensión
rot('foto_fox', 'g', (h) => tit(h, 'La suspensión', h.en('es la suspensión') - 0.05, { tam: 104 }));
rot('triangulo', 'c', (h) => tit(h, 'Doble triángulo', h.en('doble triángulo') - 0.70, { sub: 'Suspensión independiente', ts: h.en('doble triángulo') - 0.80 }));
rot('ejes', 'c', (h) => tit(h, 'Desarrollada junto a FOX', h.en('desarrollado junto a') - 0.30));
rot('dos', 'g', (h) => tit(h, 'Dos amortiguadores por rueda', h.en('dos amortiguadores') - 0.10));
rot('deposito', 'c', (h) => releva(h, [['Depósitos externos', h.en('depósitos externos') - 0.10], ['Compresión y rebote', h.en('compresión y rebote') - 0.55]]));
rot('recorrido', 'g', (h) => { const { u, k } = h, t0 = h.en('350 milímetros') - 0.75, y = -1.32, x = 0, A = [x, y, 0.457 - 0.200], B = [x, y, 0.457 + 0.150]; h.cota(A, B, [0, 0, 0], '', { t0 }); const z = h.P([x, y, 0.457 + A5.RECO(u)]), a = pe(u, t0 + 0.3, t0 + 0.8); if (a > 0) { const c = h.c; c.save(); c.globalAlpha *= a; c.fillStyle = '#ffffff'; c.beginPath(); c.arc(z[0], z[1], 12, 0, 7); c.fill(); c.restore(); } tit(h, '350 mm de recorrido útil', h.en('350 milímetros') - 0.10); });
rot('aceite', 'c', (h) => releva(h, [['Disipar energía térmica', h.en('la energía térmica') - 0.30], ['Cientos de veces por minuto', h.en('cientos de veces') - 0.10], ['Aceite sin ebullición', h.en('el aceite entre') - 0.10]]));
seguido([9337, 9247], 'Puesta a punto específica', P('la puesta a punto específica') + 0.35, null);
rot('piedras', 'a', (h) => tit(h, 'Zonas rápidas de piedra', h.en('en zonas rápidas') - 0.05));

// ═════ neumáticos, medidas y depósito
rot('neumatico', 'c', (h) => { const t0 = h.en('de 37 pulgadas') - 0.05, t1 = h.en('unos neumáticos BFGoodrich') + 0.05; h.cifra('37', MG, 600, { t0, uni: 'pulgadas', tam: 226, tamU: 0.26, sub: 'Neumáticos BFGoodrich', tamSub: 48, ts: t1 }); });
rot('llanta', 'c', (h) => { const t0 = h.en('de 17 pulgadas') - 0.05, t1 = h.en('aluminio reforzado') - 0.10; h.cifra('17', MG, 600, { t0, uni: 'pulgadas', tam: 226, tamU: 0.26, sub: 'Aluminio reforzado', tamSub: 48, ts: t1 }); });
// Cotas sobre el propio coche: altura libre, anchura, longitud y ángulo de ataque
const tangente = (u) => { const m = A6.cajaM(u).m, C = ap(m, [-0.628, -0.538, 0.654]), R = 0.467; let a = 30, b = 89; for (let i = 0; i < 40; i++) { const g = (a + b) / 2, q = (g * Math.PI) / 180; if (-C[0] * Math.sin(q) + (R - C[2]) * Math.cos(q) < R) a = g; else b = g; } const q = (a * Math.PI) / 180; return { g: a, C, G: [C[0] + C[2] / Math.tan(q), 0] }; }; // recta que roza el neumático y la barra delantera: su ángulo con el suelo
rot('medidas', 'c', (h) => { const { u } = h, t1 = h.en('altura libre al') + 0.35, e1 = A6.tAn - 0.38, t2 = h.en('de 2.300 milímetros') - 0.45, e2 = A6.tLa - 0.28, t3 = h.en('de 459 centímetros') - 0.20, e3 = A6.tAt - 0.25, t4 = A6.tAt + 0.55, t5 = h.en('a los 70 grados') - 0.20;
  if (u < e1) h.cota([1.66, -1.02, 0], [1.66, -1.02, 0.40], [0, 0, 0], '400 mm', { t0: t1, t1: e1, tam: 84, al: 'd', dx: -36, dy: 30 }); else if (u < e2) h.cota([-0.10, -1.15, 0], [-0.10, 1.15, 0], [-0.85, 0, 0], '2.300 mm', { t0: t2, t1: e2, tam: 104, dy: 112 }); else if (u < e3) h.cota([-0.666, -1.15, 0], [3.952, -1.15, 0], [0, -0.75, 0], '459 cm', { t0: t3, t1: e3, tam: 104, dy: 112 });
  else if (u > t4) { const { g, C, G } = tangente(u), y = -1.16, q = (g * Math.PI) / 180, p = (r) => h.P([G[0] - Math.cos(q) * r, y, Math.sin(q) * r]), k = pe(u, t4, t4 + 0.7, cur.es); const O = h.P([G[0], y, 0]); h.linea([O, h.P([G[0] - 1.05 * k, y, 0])], h.k.ac, 4); h.trazo([O, p(1.28)], k, h.k.ac, 4); h.arco([G[0], y, 0], [-1, 0, 0], [0, 0, 1], 0, g, h.k.ac, 5, 1, pe(u, t4 + 0.35, t4 + 1.05, cur.es) , 0.62); h.cifra('> 70°', MG + 8, 470, { t0: t5, tam: 186, sub: 'Ángulo de ataque', tamSub: 52, ts: t4 + 0.1 }); } });
rot('pared', 'a', (h) => tit(h, 'Arena casi vertical', h.en('arena casi verticales') - 0.10, { arriba: 1 }));
seguido([3623, 1687], 'Etapas maratón', P('etapas maratón') - 0.25, null);
rot('tanque', 'c', (h) => { const t0 = h.en('de 520 litros') - 0.05; h.velo('abajo', 0.88, 460, t0 - 0.6); h.cifra(Math.round(520 * pe(h.u, t0, t0 + 1.1, cur.su)), MG, 912, { t0, fin: '520', uni: 'litros', tam: 210, tamU: 0.32, sub: 'Depósito de combustible', tamSub: 44, ts: h.en('un depósito de') - 0.05 }); });
// Centro de gravedad de lado: el coche en seco más el combustible que queda, así el símbolo se mueve solo lo que le toca al vaciarse el depósito
const cgCon = (z) => { const m = (390 * (z - 0.419)) / 0.731, M = 2010 + m; return [(2010 * 1.5 + m * 2.315) / M, 0, (2010 * 0.74 + (m * (0.419 + z)) / 2) / M]; };
rot('centro', 'c', (h) => { releva(h, [['Ubicación central y baja', h.en('ubicación central y') - 0.05], ['Depósito lleno', A6.tSal - 0.05], ['En reserva', A6.tLle + 0.15]]); const t0 = h.en('es fundamental para') - 0.05, a = pe(h.u, t0, t0 + 0.6, cur.sal); if (a <= 0) return;
  const q0 = cgCon(A6.nivel(0)), q = cgCon(A6.nivel(h.u)), p0 = h.P(q0), p = h.P(q), s = h.P([q[0], 0, 0]), g = pe(h.u, t0 + 0.2, t0 + 0.9, cur.es), y1 = mez(p[1], s[1], g), f = sat((Math.hypot(p[0] - p0[0], p[1] - p0[1]) - 3) / 12); h.linea([p, [mez(p[0], s[0], g), y1 - 16 * g]], h.k.ac, 3.5); h.punta([mez(p[0], s[0], g), y1], [0, 1], h.k.ac, 24, sat(g * 3));
  if (f > 0) { const c = h.c; c.save(); c.globalAlpha *= 0.65 * f; c.strokeStyle = h.k.ac; c.lineWidth = 2.5; c.setLineDash([7, 7]); c.beginPath(); c.arc(p0[0], p0[1], 25, 0, 7); c.stroke(); c.restore(); } cdg(h, p, 27 * a, a); ['Centro', 'de gravedad'].forEach((x, i) => h.rotulo(x, p[0] + 24, s[1] - 68 + i * 43, { t0: t0 + 0.35 + i * 0.08, tam: 38, peso: 600 })); });

// ═════ frenos
rot('disco', 'g', (h) => { const t0 = h.en('de 355 milímetros') - 0.05; h.velo('izq', 0.5, 900, h.en('frenos Alcon') - 0.10); h.rotulo('Frenos Alcon', MG, 330, { t0: h.en('frenos Alcon') - 0.10, tam: 76 }); h.cifra('355', MG, 640, { t0, uni: 'mm', tam: 236, tamU: 0.32, sub: 'Discos ventilados en ambos ejes', tamSub: 46, ts: h.en('discos ventilados') - 0.05 }); });
rot('pinza6', 'c', (h) => tit(h, 'Seis pistones', h.en('de seis pistones') - 0.10, { sub: 'Pinza monobloque', ts: h.en('pinzas monobloque') - 0.05, tv: h.en('pinzas monobloque') }));
rot('fading', 'g', (h) => releva(h, [['Resistencia al fading', h.en('resistencia al fading') - 0.28], ['Refrigeración estudiada', h.en('una refrigeración muy') - 0.05]]));
seguido([659, 6695], 'Barro y arena abrasiva', P('el barro o') - 0.15, null);

// ═════ habitáculo y equipo
rot('habita', 'g', (h) => tit(h, 'Dentro del habitáculo', h.en('dentro del habitáculo') - 0.42));
seguido([946, 977], 'Carlos Sainz', P('Carlos Sainz afronta') - 0.02, null, { tam: 104, d: 0.5 });
rot('copiloto', 'c', (h) => tit(h, 'Dani Oliveras', A7.tDa - 0.05, { tam: 104, sub: 'Copiloto', ts: h.en('como copiloto') - 0.05 }));
rot('foto_dupla', 'g', (h) => tit(h, 'Carlos Sainz y Dani Oliveras', 0.0, { tam: 76, d: 0.45 }));
vid(3886, (h) => tit(h, 'Mundial 2026', h.en('Mundial 2026') - 0.10));
rot('notas', 'g', (h) => lista(h, [['Ritmo de notas', h.en('ritmo de notas') - 0.10], ['Navegación', A7.tNav - 0.10], ['Gestión mecánica', A7.tGes - 0.25]], { tam: 68, v: 0.97, l: 700, baja: 0.7 }));
seguido([6060, 9489], 'Cinco Raptor T1+ en pista', P('cinco Raptor T1+', 430) - 0.12, null);
rot('foto_nasser', 'g', (h) => tit(h, 'Nasser Al-Attiyah', 0.35, { d: 0.5, sub: 'Junto a Carlos Sainz', ts: 0.50 }));
vid(1050, (h) => tit(h, 'Mattias Ekström', 0.0, { d: 0.36 })); vid(789, (h) => tit(h, 'Nani Roma', 0.04, { d: 0.42 }));
rot('reglajes', 'g', (h) => releva(h, [['Recopilar datos', h.en('recopilar datos') - 0.60], ['Comparar reglajes', A7.tCm - 0.10], ['Acelerar la puesta a punto', A7.tAc - 0.10]]));

// ═════ final
rot('conjunto', 'g', (h) => tit(h, 'Ford Raptor T1+', h.en('Ford Raptor T1+') - 0.10, { tam: 108, sub: 'Dakar 2027', ts: h.en('este Dakar 2027') - 0.05, t1: h.en('No han intentado') + 0.6, tv1: h.en('No han intentado') + 0.6 }));
rot('repaso', 'c', (h) => releva(h, [['Chasis T45 indestructible', h.en('chasis T45 indestructible') - 0.10], ['Conjunto aligerado', A7.tLg - 0.05], ['Suspensión FOX afinada', A7.tFx - 0.05], ['V8 atmosférico de cinco litros', h.en('un V8 atmosférico') - 0.10]]));
rot('fin', 'g', cierre);
