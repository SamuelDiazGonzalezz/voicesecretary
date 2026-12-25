// El montaje completo: qué se ve en cada instante. seek(lienzo, t) pinta el fotograma t; preload(t) carga antes lo que necesita. Sin estado: t manda.
import { W, H, FPS, V, F, P, pausa, DURACION } from './linea.js'; import { PLANOS, nFot } from './planos/index.js'; import { TRAMOS } from './tramos.js'; import { proyecta } from './motor3.js'; import { sat, mez, pr, cur, pe } from './curvas.js';
import { Hoja, franja, funde, zoomA, TONO } from './dib.js'; import { ROT, cadaUno } from './rotulos.js'; import { portada, cierre, datos, parMotor, respuesta, tecnica } from './graficas.js'; import { VF } from './planos/p3.js'; import { HF } from './planos/p8.js';
const PL = Object.fromEntries(PLANOS.map((p) => [p.id, p])), fot = (t) => Math.ceil(t * FPS - 1e-6);

// ───── lista de cortes: [instante, capa]. Cada capa dura hasta la siguiente. `entra`: transición y su duración en fotogramas
const L = []; const pon = (t, o) => L.push({ f0: fot(t), ...o }); const clip = (t, id, o = {}) => pon(t, { tipo: 'clip', id, ...o }), foto = (t, id, v, o = {}) => pon(t, { tipo: 'foto', id, v, ...o }), plano = (id, o = {}, t = PL[id].ini) => pon(t, { tipo: 'plano', id, base: fot(PL[id].ini), ...o }), dib = (t, fn, o = {}) => pon(t, { tipo: 'dib', fn, ...o });
const FR = ['franja', 20], fu = (n) => ['funde', n], ZO = ['zoom', 12];
// apertura
dib(0, portada, { tono: 'c' }); clip(V(2), 'A1', { entra: FR }); foto(15.92, 'monte2013', [[0.47, 0.52, 1.0], [0.44, 0.56, 0.86]]); clip(20.24, 'A2'); clip(25.2, 'A3'); clip(28.88, 'A4');
for (const id of ['heroe', 'iguales', 'sinActivos', 'milimetro', 'gramo', 'componente', 'despiece']) plano(id, { heroe: { entra: fu(12) }, despiece: { entra: ZO } }[id]);
clip(pausa(15).t0, 'P1');
// carrocería
plano('escaner', { entra: FR }); for (const id of ['pamplona', 'hannover', 'aligerar', 'puntos', 'cordon', 'torsion']) plano(id); foto(V(21), 'monocasco', [[0.52, 0.50, 0.98], [0.50, 0.46, 0.84]]); plano('jaula', { entra: fu(10) }, V(21) + 1.72); for (const id of ['elementos', 'impacto', 'columna', 'direccion']) plano(id);
// motor
plano('vano', { entra: FR }); foto(VF.ini, 'vano', [[0.5, 0.5, 1.0], [0.5, 0.5, VF.w]], { entra: fu(14) }); plano('motor', { entra: fu(14) }); for (const id of ['cilindrada', 'valvulas', 'inyeccion', 'brida', 'soplado', 'sonica', 'potencia', 'rivales', 'culata', 'termica']) plano(id, { valvulas: { entra: ZO }, sonica: { entra: ZO } }[id]);
dib(P(44, 'entrega') - 0.35, parMotor, { tono: 'g', entra: fu(8) }); for (const id of ['posicion', 'longitud', 'pulsos', 'antilag', 'brusco', 'electronica']) plano(id); pon(PL.triAire.ini, { tipo: 'tri', base: fot(PL.triAire.ini) }); dib(PL.triAire.fin, respuesta, { tono: 'g' }); plano('refrigeracion');
clip(V(55) - 0.08, 'C1', { entra: fu(8) }); foto(258.72, 'tierra2014', [[0.52, 0.50, 1.0], [0.56, 0.52, 0.86]]); clip(pausa(56).t0, 'P2a'); clip(pausa(56).t0 + 72 / FPS, 'P2b'); clip(pausa(56).t0 + 145 / FPS, 'P2c');
// transmisión
for (const id of ['caja', 'palanca', 'barril']) plano(id, { caja: { entra: FR } }[id]); foto(PL.levas.ini, 'volante', [[0.5, 0.5, 1.0], [0.5, 0.5, 0.94]]); plano('levas', { entra: fu(12) }, PL.levas.ini + 1.24); for (const id of ['actuador', 'engrane', 'radiografia', 'mecanicos']) plano(id);
clip(PL.mecanicos.fin, 'H1'); clip(PL.mecanicos.fin + 63 / FPS, 'H2'); for (const id of ['embrague', 'tirar', 'desacopla', 'lsdDespiece', 'lsdTrabajo']) plano(id);
{ let t = PL.lsdTrabajo.fin; for (const k of ['D1', 'D2', 'D3', 'D4', 'D5']) { clip(t, k); t = fot(t) / FPS + TRAMOS[k].n / FPS; } } plano('par');
{ let t = pausa(76).t0; for (const k of ['P3a', 'P3b', 'P3c']) { clip(t, k); t += TRAMOS[k].n / FPS; } }
// suspensión
dib(pausa(76).t1, tecnica, { tono: 'c' }); plano('mcpherson'); plano('amortiguador'); plano('recorrido', {}, PL.recorrido.ini); plano('asfalto'); plano('topes'); foto(PL.aterrizaje.ini, 'salto', [[0.60, 0.56, 0.92], [0.62, 0.52, 0.74]]); plano('aterrizaje', {}, PL.aterrizaje.ini + 1.6);
{ let t = pausa(85).t0; for (const k of ['P4a', 'P4b', 'P4c']) { clip(t, k); t += TRAMOS[k].n / FPS; } } for (const id of ['manguetas', 'cargas', 'geometria']) plano(id);
// frenos
plano('masa', { entra: FR }); clip(PL.masa.fin, 'E1'); for (const id of ['equipo', 'pinza', 'ejes', 'mordisco', 'discoAsf', 'discoTie', 'bomba', 'mando', 'reparto']) plano(id, { mordisco: { entra: ZO } }[id]); clip(PL.reparto.fin + 0.36, 'F1');
// aerodinámica
plano('carbono', { entra: FR }); plano('anchura'); clip(PL.anchura.fin, 'G1'); for (const id of ['recto', 'cruzado', 'pasos', 'paragolpes', 'aleron']) plano(id); clip(pausa(106).t0, 'P5');
// habitáculo y final
plano('cabina', { entra: FR }); foto(HF, 'habitaculo', [[0.5, 0.5, 1.0], [0.5, 0.5, 0.93]], { entra: fu(14) }); for (const id of ['botones', 'baquet', 'bajos']) plano(id); foto(PL.bajos.fin, 'asistencia', [[0.5, 0.55, 1.0], [0.52, 0.50, 0.84]]); clip(P(111, 'no lo hizo') - 0.02, 'J1'); plano('funda', { entra: fu(10) }); plano('montaje');
if (PL.perfeccion) plano('perfeccion'); { let t = pausa(117).t0; for (const k of ['Z1', 'Z2', 'Z3']) { clip(t, k); t += TRAMOS[k].n / FPS; } } if (PL.cierre) plano('cierre', { entra: fu(12) }); dib(V(118) - 0.30, cierre, { tono: 'c', entra: fu(16) });
L.sort((a, b) => a.f0 - b.f0); L.forEach((e, i) => { e.f1 = i + 1 < L.length ? L[i + 1].f0 : fot(DURACION); e.i = i; }); export const CORTES = L;
// Rótulos que siguen por encima de los cortes
const SOBRE = [[V(4), 28.88, datos], [P(10, 'cada milímetro') - 0.2, 59.76, cadaUno]];

// ───── imágenes: se piden por dirección y se guardan las últimas
const cache = new Map(); const fijas = {}; const una = async (u) => { const r = await fetch(u); if (!r.ok) return null; return createImageBitmap(await r.blob()); }; const n4 = (i) => String(i).padStart(4, '0');
const pide = (u, alt) => { if (!cache.has(u)) cache.set(u, (async () => (await una(u)) ?? (alt ? await una(alt) : null))().then((im) => { cache.set(u, im); return im; })); else { const v = cache.get(u); cache.delete(u); cache.set(u, v); } return cache.get(u); };
const u3 = (id, i) => `../build/3d/${id}/${n4(i)}.jpg`, up = (id, i) => `../build/previo/${id}/${n4(i)}.jpg`, uc = (id, i) => `../build/clip/${id}/${n4(i)}.jpg`; const TRI = ['triEncendido', 'triInyeccion', 'triAire'];
const i3 = (e, id, f) => Math.max(0, Math.min(nFot(PL[id]) - 1, f - e.base)), ic = (e, f) => Math.max(0, Math.min(TRAMOS[e.id].n + (TRAMOS[e.id].cola ?? 0) - 1, f - e.f0));
const usa = (e, f) => (e.tipo === 'clip' ? [['c', e.id, ic(e, f)]] : e.tipo === 'plano' ? [['3', e.id, i3(e, e.id, f)]] : e.tipo === 'tri' ? TRI.map((k) => ['3', k, i3(e, k, f)]) : []);
export const capas = (f) => { let k = L.length - 1; while (k > 0 && L[k].f0 > f) k--; const b = L[k], tr = b.entra; return tr && tr[0] !== 'zoom' && k > 0 && f < b.f0 + tr[1] ? { a: L[k - 1], b, tr: tr[0], p: (f - b.f0 + 0.5) / tr[1] } : { b }; };
export const cuadros3D = (t) => { const f = Math.round(t * FPS), { a, b } = capas(f); return [...(a ? usa(a, f) : []), ...usa(b, f)].filter((q) => q[0] === '3').map((q) => [q[1], q[2]]); };
export async function preload(t) { const f = Math.round(t * FPS), { a, b } = capas(f); const q = [...(a ? usa(a, f) : []), ...usa(b, f)]; await Promise.all(q.map(([k, id, i]) => (k === 'c' ? pide(uc(id, i)) : pide(u3(id, i), up(id, i))))); while (cache.size > 14) cache.delete(cache.keys().next().value); }
export async function prepara() { const J = ['monte2013', 'tierra2014', 'salto', 'asistencia', 'habitaculo', 'volante', 'vano', 'motor', 'monocasco', 'tecnica', 'paso-rueda', 'transmision']; await Promise.all([...J.map(async (n) => { fijas[n] = await una(`../assets/img/${n}.jpg`); }), ...['lado', 'frente', 'planta'].map(async (n) => { fijas['l_' + n] = await una(`../build/lineas/${n}.png`); }), (async () => { fijas.logo = await una('../assets/img/evo-heritage-logo.png'); })()]); }

// ───── dibujo de una capa
const cubre = (c, im, cx, cy, w) => { const sw = im.width * w, sh = (sw * H) / W; let x = im.width * cx - sw / 2, y = im.height * cy - sh / 2; x = Math.min(Math.max(0, x), im.width - sw); y = Math.min(Math.max(0, y), im.height - sh); c.drawImage(im, x, y, sw, sh, 0, 0, W, H); };
function capa(c, e, f) { const t = f / FPS, u = (f - (e.base ?? e.f0)) / FPS, D = (e.f1 - e.f0) / FPS; const base = { t, u, D, img: fijas, tono: e.tono };
  if (e.tipo === 'clip') { const im = cache.get(uc(e.id, ic(e, f))); if (im?.width) c.drawImage(im, 0, 0, W, H); else vacio(c, e.id); ROT[e.id]?.dib(new Hoja(c, { ...base, tono: 'g' })); return; }
  if (e.tipo === 'foto') { const im = fijas[e.id]; const k = 1 - (1 - sat(u / D)) ** 1.5; const [a, b] = e.v; const w0 = Math.min(1, (im.height * W) / H / im.width); c.imageSmoothingQuality = 'high'; cubre(c, im, mez(a[0], b[0], k), mez(a[1], b[1], k), mez(a[2], b[2], k) * w0); ROT['foto_' + e.id]?.dib(new Hoja(c, { ...base, tono: 'g' })); return; }
  if (e.tipo === 'dib') { e.fn(new Hoja(c, base)); return; }
  if (e.tipo === 'tri') { c.fillStyle = '#1b222c'; c.fillRect(0, 0, W, H); TRI.forEach((id, k) => { const im = cache.get(u3(id, i3(e, id, f))), a = pe(u, k * 0.10, 0.55 + k * 0.10, cur.salX), x = k * 644; c.save(); c.beginPath(); c.rect(x, H * (1 - a), 632, H); c.clip(); if (im?.width) c.drawImage(im, x, (1 - a) * 160, 632, 1080); c.restore(); }); ROT.tri?.dib(new Hoja(c, { ...base, tono: 'g' })); return; }
  const p = PL[e.id], im = cache.get(u3(e.id, i3(e, e.id, f))); if (im?.width) c.drawImage(im, 0, 0, W, H); else vacio(c, e.id); const R_ = ROT[e.id]; if (!R_) return; let cam = null, esc = null; const h = new Hoja(c, { ...base, D: p.dur, tono: R_.tono, p }); h.escena = () => (esc ??= p.tres(Math.min(u, p.dur + p.cola), p.dur)); h.P = (q) => proyecta((cam ??= h.escena().cam), q, W, H); R_.dib(h); }
const vacio = (c, s) => { console.error('FALTA ' + s); c.fillStyle = '#7d8791'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '500 60px Jost'; c.fillText(s, 120, 200); };

let copia = null; const lienzo2 = () => (copia ??= new OffscreenCanvas(W, H));
export function seek(canvas, t) { const f = Math.round(t * FPS), c = canvas.getContext('2d', { alpha: false }); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingQuality = 'high'; const { a, b, tr, p } = capas(f); const A = () => capa(c, a, f), B = () => capa(c, b, f);
  if (tr === 'franja') franja(c, p, A, B); else if (tr === 'funde') { capa(c, a, f); const o = lienzo2(), oc = o.getContext('2d'); oc.globalAlpha = 1; capa(oc, b, f); c.save(); c.globalAlpha = cur.sin(p); c.drawImage(o, 0, 0); c.restore(); } else B();
  // acercamiento: antes y después del corte
  const k = b.i, sig = L[k + 1]; let z = 0, m = 0; if (sig?.entra?.[0] === 'zoom' && f >= sig.f0 - sig.entra[1] / 2) { z = cur.ent((f + 0.5 - (sig.f0 - sig.entra[1] / 2)) / (sig.entra[1] / 2)); m = 1; } else if (b.entra?.[0] === 'zoom' && f < b.f0 + b.entra[1] / 2) { z = 1 - cur.sal((f + 0.5 - b.f0) / (b.entra[1] / 2)); m = -1; }
  if (m) { const o = lienzo2(); o.getContext('2d').drawImage(canvas, 0, 0); zoomA(c, o, z, m); }
  for (const [t0, t1, fn] of SOBRE) if (t >= t0 && t < t1) fn(new Hoja(c, { t, u: t - t0, D: t1 - t0, img: fijas, tono: 'g' })); }
