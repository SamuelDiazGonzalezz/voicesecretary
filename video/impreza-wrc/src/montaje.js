// Montaje: la línea de tiempo completa. seek(canvas, t) pinta cualquier instante a partir de los fotogramas 3D, el vídeo real, las fotografías y el dibujo 2D.
import { W, H, FPS, DURACION, P, F, PAUSAS } from './linea.js'; import { sat, mez, pr, cur, pe } from './curvas.js'; import { PLANOS, nFot } from './planos/index.js'; import { proyecta } from './motor3.js'; import { TRAMOS } from './tramos.js';
import { Hoja, corte } from './dib.js'; import { portada, planoAzul, curvaPar, gorgoteo, soplado, cierre } from './graficas.js'; import { ROT } from './rotulos.js'; import { E0 as F0, E1 as F1, E2 as F2, V1 as FV1 } from './planos/p2.js'; import { S50, S61, LE0, LE1 } from './planos/p4.js'; import { tMP, tMd } from './planos/p5.js';
export const PL = Object.fromEntries(PLANOS.map((p) => [p.id, p])); const fot = (t) => Math.round(t * FPS);
// ───── lista de cortes: cada capa dura hasta la siguiente. `entra`: transición y su duración en fotogramas
const L = []; const pon = (t, o) => L.push({ f0: fot(t), ...o }); const clip = (t, id, o = {}) => pon(t, { tipo: 'clip', id, ...o }), foto = (t, id, v, o = {}) => pon(t, { tipo: 'foto', id, v, ...o }), plano = (id, o = {}, t = PL[id].ini) => pon(t, { tipo: 'plano', id, base: fot(PL[id].ini), ...o }), dib = (t, fn, o = {}) => pon(t, { tipo: 'dib', fn, ...o });
const planos = (l, o = {}) => l.split(' ').forEach((id) => plano(id, o[id])); const clips = (t, l, o = {}) => { let f = fot(t); l.split(' ').forEach((id, i) => { clip(f / FPS, id, i ? {} : o); f += TRAMOS[id].n; }); return f / FPS; };
const CO = ['corte', 16], fu = (n) => ['funde', n], PA = PAUSAS, C = (x, y, w) => [x, y, w];
// presentación
dib(0, portada, { tono: 'g' }); planos('vidrio brida34 heroe', { vidrio: { entra: fu(12) } }); clips(PL.heroe.fin, 'A1 A3 A2'); planos('enlinea transversal', { enlinea: { entra: CO } }); foto(PL.transversal.fin, 'equipo', [C(0.50, 0.50, 1.0), C(0.52, 0.48, 0.92)]); foto(P('británico', 40) - 0.06, 'monocasco', [C(0.56, 0.48, 0.98), C(0.58, 0.47, 0.86)]);
dib(P('liderado', 40) - 0.08, planoAzul, { tono: 'a' }); planos('camino tres despiece', { camino: { entra: fu(8) } }); clip(PA[0].t0, 'B1');
// motor
plano('capo', { entra: CO }); foto(FV1, 'vano', [C(0.5, 0.5, 1.0), C(0.50, 0.50, 0.86)], { entra: fu(14) }); foto(F0, 'motorLado', [C(0.5, 0.5, 1.0), C(0.5, 0.5, 1.0)]); plano('ej20', { entra: fu(10) }, F1 - 0.4); foto(F2, 'motorFrente', [C(0.5, 0.5, 1.0), C(0.5, 0.5, 1.0)], { entra: fu(12) }); planos('cilindrada vertical opuestos'); clip(PL.opuestos.fin, 'C1');
planos('altura comparado cgeje equilibrio vibra empaquetado colgaba levas torretas'); foto(P('entre las torretas', 145) - 0.08, 'vanoA', [C(0.5, 0.44, 1.0), C(0.5, 0.40, 0.90)]); planos('turbo brida sonica potencia'); dib(PL.potencia.fin, curvaPar, { tono: 'g' }); plano('par'); clip(PA[1].t0, 'D1');
// anti-lag
planos('respuesta pedal als', { respuesta: { entra: CO } }); clip(PL.als.fin, 'E1'); planos('mariposa cae centralita retraso suelta colectores'); dib(PL.colectores.fin, gorgoteo, { tono: 'a' }); foto(P('las explosiones', 215) - 0.08, 'llama', [C(0.42, 0.54, 0.84), C(0.30, 0.60, 0.62)]); planos('turbina pedal2'); dib(PL.pedal2.fin, soplado, { tono: 'g' });
// temperatura y agua
plano('termica', { entra: CO }); foto(PL.termica.fin, 'vano', [C(0.62, 0.40, 0.80), C(0.60, 0.70, 0.62)]); planos('inyagua aireCarga paquete toma'); foto(PL.toma.fin, 'grava', [C(0.52, 0.52, 1.0), C(0.54, 0.55, 0.80)]); planos('flojo boquillas rocia depositos masas'); clip(PL.masas.fin, 'F1'); planos('detona balanza'); clips(PA[2].t0, 'G1 G2');
// transmisión
planos('hacia embrague cajaSec', { hacia: { entra: CO } }); clips(PL.cajaSec.fin, 'H1 H2'); foto(S50, 'evoS5', [C(0.5, 0.50, 1.0), C(0.54, 0.52, 0.90)]); plano('ese6'); foto(S61, 'evo2004', [C(0.5, 0.52, 1.0), C(0.52, 0.50, 0.92)]); foto(LE0, 'volante', [C(0.5, 0.5, 1.0), C(0.5, 0.5, 1.0)]); plano('leva', { entra: fu(10) }, LE1 - 0.4); planos('palancaS actua engrane'); clip(PL.engrane.fin, 'I1');
// diferenciales
planos('corazon cerebro dosCoches hidro trio sRed sRueda sVolante sGas sFreno sFuerzas bombas discos entra abre rota apice afondo bloquea catapulta fmano desacopla pivota', { corazon: { entra: CO } }); clips(PL.pivota.fin, 'J1 J2');
// suspensión
planos('firmes mcpherson', { firmes: { entra: CO } }); foto(PL.mcpherson.ini + tMP - 0.05, 'arco', [C(0.40, 0.42, 0.86), C(0.42, 0.40, 0.66)]); plano('mcpherson', {}, PL.mcpherson.ini + tMd - 0.05); planos('unidad interiorA recorridoL aterriza tope conjuntoDel'); clips(PL.conjuntoDel.fin, 'K1 K2 K3'); plano('geometria');
// frenos
planos('frenoDes aguaAire discoAsf discoTie mando', { frenoDes: { entra: CO } }); foto(P('desde el habitáculo', 520) - 0.08, 'puesto', [C(0.52, 0.52, 0.98), C(0.50, 0.55, 0.84)]); plano('equilibrio2'); clips(PL.equilibrio2.fin, 'M1 M2');
// aerodinámica
planos('kevlar pasosA derrape', { kevlar: { entra: CO } }); clip(PL.derrape.fin, 'N1'); planos('tomas branquias alaDoble'); clips(PL.alaDoble.fin, 'O1 O2');
// final
planos('metalA metalB metalC gota milis objetivo'); clips(PL.objetivo.fin, 'Q1 Q2 Q3'); planos('precision recompone'); dib(PL.recompone.fin, cierre, { tono: 'g', entra: fu(12) }); { const n = TRAMOS.Z1.n + TRAMOS.Z2.n; clips(DURACION - n / FPS, 'Z1 Z2'); }
L.sort((a, b) => a.f0 - b.f0); L.forEach((e, i) => { e.f1 = i + 1 < L.length ? L[i + 1].f0 : fot(DURACION); e.i = i; }); export const CORTES = L;

// ───── imágenes: se piden por dirección y se guardan las últimas
let BORR = false; export const borrador = (v) => { BORR = v; };
const cache = new Map(); const fijas = {}; const una = async (u) => { const r = await fetch(u); if (!r.ok) return null; return createImageBitmap(await r.blob()); }; const n4 = (i) => String(i).padStart(4, '0');
const pide = (u, alt = []) => { if (!cache.has(u)) cache.set(u, (async () => { let im = await una(u); for (const a of alt) im ??= await una(a); return im; })().then((im) => { cache.set(u, im); return im; })); else { const v = cache.get(u); cache.delete(u); cache.set(u, v); } return cache.get(u); };
const u3 = (id, i) => `../build/3d/${id}/${n4(i)}.jpg`, uc = (id, i) => `../build/clip/${id}/${n4(i)}.jpg`, ua = (id, i) => (BORR ? [i - (i % 12), nFot(PL[id]) - 1, i - (i % 12) - 12].filter((k) => k >= 0).map((k) => `../build/anima/${id}/${n4(k)}.jpg`) : []); // en borrador vale el fotograma más cercano de la animática
const i3 = (e, id, f) => Math.max(0, Math.min(nFot(PL[id]) - 1, f - e.base)), ic = (e, f) => Math.max(0, Math.min(TRAMOS[e.id].n + (TRAMOS[e.id].cola ?? 0) - 1, f - e.f0));
const usa = (e, f) => (e.tipo === 'clip' ? [['c', e.id, ic(e, f)]] : e.tipo === 'plano' ? [['3', e.id, i3(e, e.id, f)]] : []);
export const capas = (f) => { let k = L.length - 1; while (k > 0 && L[k].f0 > f) k--; const b = L[k], tr = b.entra; return tr && k > 0 && f < b.f0 + tr[1] ? { a: L[k - 1], b, tr: tr[0], p: (f - b.f0 + 0.5) / tr[1] } : { b }; };
export const cuadros3D = (t) => { const f = Math.round(t * FPS), { a, b } = capas(f); return [...(a ? usa(a, f) : []), ...usa(b, f)].filter((q) => q[0] === '3').map((q) => [q[1], q[2]]); };
export async function preload(t) { const f = Math.round(t * FPS), { a, b } = capas(f); const q = [...(a ? usa(a, f) : []), ...usa(b, f)]; await Promise.all(q.map(([k, id, i]) => (k === 'c' ? pide(uc(id, i)) : pide(u3(id, i), ua(id, i))))); while (cache.size > 14) cache.delete(cache.keys().next().value); }
export async function prepara() { const J = ['vano', 'motorLado', 'motorFrente', 'vanoA', 'equipo', 'grava', 'evoS5', 'evo2004', 'puesto', 'volante', 'monocasco', 'arco', 'llama']; await Promise.all([...J.map(async (n) => { fijas[n] = await una(`../assets/img/${n}.jpg`); }), ...['lado', 'frente', 'planta'].map(async (n) => { fijas['l_' + n] = await una(`../build/lineas/${n}.png`); }), (async () => { fijas.logo = await una('../assets/img/logo.png'); })()]); }

// ───── dibujo de una capa
const cubre = (c, im, cx, cy, w) => { const sw = im.width * w, sh = (sw * H) / W; let x = im.width * cx - sw / 2, y = im.height * cy - sh / 2; x = Math.min(Math.max(0, x), im.width - sw); y = Math.min(Math.max(0, y), im.height - sh); c.drawImage(im, x, y, sw, sh, 0, 0, W, H); return [x, y, sw, sh]; };
const RETO = { monocasco: 'saturate(.72) hue-rotate(-6deg) contrast(1.06)', llama: 'contrast(1.04)', evo2004: 'contrast(1.05) saturate(1.05)' }; // las luces de la nave tiran a amarillo; se templan
function capa(c, e, f) { const t = f / FPS, u = (f - (e.base ?? e.f0)) / FPS, D = (e.f1 - e.f0) / FPS; const base = { t, u, D, img: fijas, tono: e.tono, f };
  if (e.tipo === 'clip') { const im = cache.get(uc(e.id, ic(e, f))); if (im?.width) c.drawImage(im, 0, 0, W, H); else vacio(c, e.id); ROT[e.id]?.dib(new Hoja(c, { ...base, tono: 'g' })); return; }
  if (e.tipo === 'foto') { const im = fijas[e.id], v = (f - e.f0) / FPS; const k = 1 - (1 - sat(v / D)) ** 1.6; const [a, b] = e.v; const w0 = Math.min(1, (im.height * W) / H / im.width); c.save(); c.imageSmoothingQuality = 'high'; if (RETO[e.id]) c.filter = RETO[e.id]; const r = cubre(c, im, mez(a[0], b[0], k), mez(a[1], b[1], k), mez(a[2], b[2], k) * w0); c.restore(); const h = new Hoja(c, { ...base, u: v, tono: 'g' }); h.F = (x, y) => [((x * im.width - r[0]) / r[2]) * W, ((y * im.height - r[1]) / r[3]) * H]; ROT['foto_' + e.id]?.dib(h); return; }
  if (e.tipo === 'dib') { e.fn(new Hoja(c, base)); return; }
  const p = PL[e.id], im = cache.get(u3(e.id, i3(e, e.id, f))); if (im?.width) c.drawImage(im, 0, 0, W, H); else vacio(c, e.id); const R_ = ROT[e.id]; if (!R_) return; let cam = null, esc = null; const h = new Hoja(c, { ...base, D: p.dur, tono: R_.tono, p }); h.escena = () => (esc ??= p.tres(Math.min(u, p.dur + p.cola), p.dur)); h.P = (q) => proyecta((cam ??= h.escena().cam), q, W, H); R_.dib(h); }
const vacio = (c, s) => { console.error('FALTA ' + s); c.fillStyle = '#7d8791'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '500 60px Archivo'; c.fillText(s, 120, 200); };

const FUND = 14; // los últimos fotogramas se van a negro
let copia = null; const lienzo2 = () => (copia ??= new OffscreenCanvas(W, H));
export function seek(canvas, t) { const f = Math.round(t * FPS), c = canvas.getContext('2d', { alpha: false }); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.imageSmoothingQuality = 'high'; const { a, b, tr, p } = capas(f); const A = () => capa(c, a, f), B = () => capa(c, b, f);
  if (tr === 'corte') corte(c, p, A, B); else if (tr === 'funde') { capa(c, a, f); const o = lienzo2(), oc = o.getContext('2d'); oc.globalAlpha = 1; capa(oc, b, f); c.save(); c.globalAlpha = cur.sin(p); c.drawImage(o, 0, 0); c.restore(); } else B();
  const r = fot(DURACION) - 1 - f; if (r < FUND) { c.fillStyle = `rgba(0,0,0,${cur.sin(1 - r / FUND).toFixed(4)})`; c.fillRect(0, 0, W, H); } }
