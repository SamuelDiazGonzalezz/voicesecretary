// Montaje: la línea de tiempo completa. seek(canvas, t) pinta cualquier instante a partir de los fotogramas 3D, el vídeo real, las fotografías y el dibujo 2D.
import { W, H, FPS, DURACION, P, F, PAUSAS } from './linea.js'; import { sat, mez, pr, cur, pe } from './curvas.js'; import { PLANOS, nFot } from './planos/index.js'; import { proyecta } from './motor3.js'; import { TRAMOS, HUECOS, MT } from './tramos.js';
import { Hoja, corte } from './dib.js'; import { portada, papel, equipo, palmares, curvaPot, curvaPar, retrato, cierre } from './graficas.js'; import { ROT } from './rotulos.js'; import { RV1 } from './planos/p1.js'; import { FM0 } from './planos/p2.js'; import { FOT0 } from './planos/p6.js'; import { MU1 } from './planos/p7.js';
export const PL = Object.fromEntries(PLANOS.map((p) => [p.id, p])); const fot = (t) => Math.round(t * FPS);
// ───── lista de cortes: cada capa dura hasta la siguiente. `entra`: transición y su duración en fotogramas
const L = []; const pon = (t, o) => L.push({ f0: fot(t), ...o }); const foto = (t, id, v, o = {}) => pon(t, { tipo: 'foto', id, v, ...o }), plano = (id, o = {}, t = PL[id].ini) => pon(t, { tipo: 'plano', id, base: fot(PL[id].ini), ...o }), dib = (t, fn, o = {}) => pon(t, { tipo: 'dib', fn, ...o });
const planos = (l, o = {}) => l.split(' ').forEach((id) => plano(id, o[id])); const video = (nom, o = {}) => { const h = HUECOS[nom]; let f = fot(h.t0); h.ids.forEach((id, i) => { pon(f / FPS, { tipo: 'clip', id, ...(i ? {} : o) }); f += TRAMOS[id].n; }); };
const CO = ['corte', 18], fu = (n) => ['funde', n], C = (x, y, w) => [x, y, w];
// presentación
dib(0, portada); planos('transversal longitud batalla', { transversal: { entra: fu(12) } }); video('heroe'); planos('paquete'); video('dinastia'); plano('rivales', { entra: CO }); dib(RV1, equipo); video('compacto'); foto(MT.gt, 'gt', [C(0.47, 0.43, 0.98), C(0.40, 0.41, 0.80)]); plano('gt');
dib(MT.papel, papel); dib(MT.titulos, palmares); plano('despiece'); video('limite');
// estructura
planos('casco familia ancho alto peso desmonta', { casco: { entra: CO } }); foto(FM0, 'monocascoG', [C(0.50, 0.42, 1.0), C(0.50, 0.44, 0.90)]); planos('soldadura jaula entreejes'); video('evolucion'); plano('horquilla'); video('revirado'); plano('torsion'); video('desliza');
// motor
planos('capo bloque cilindrada valvulas compresion inclina guinada brida', { capo: { entra: CO } }); dib(PL.brida.fin, curvaPot); video('pausa2');
// sobrealimentación y temperatura
planos('turbo ecu', { turbo: { entra: CO } }); dib(PL.ecu.fin, curvaPar); video('catapulta'); planos('pie senales chispa als castigo'); foto(PL.castigo.fin, 'vano', [C(0.50, 0.44, 0.98), C(0.48, 0.43, 0.90)]); video('canaliza'); planos('inter aceite evacua'); video('pausa3');
// transmisión
planos('tren mecanico tres hidro reparto embrague cajaJunto marchas leva bloqueo curva', { tren: { entra: CO } }); video('pausa4');
// suspensión
planos('mcpherson huella amortiguador barra', { mcpherson: { entra: CO } }); foto(FOT0, 'mando', [C(0.52, 0.42, 0.96), C(0.58, 0.42, 0.74)]); video('activa'); planos('recorrido salto');
// frenos
video('frenada', { entra: CO }); planos('freno355 pinza freno300 mando balanza');
// carrocería
plano('musculo', { entra: CO }); foto(MU1, 'asfaltoA', [C(0.50, 0.56, 1.0), C(0.45, 0.60, 0.80)]); planos('frente calor ala derrape');
// pilotos
video('caracter', { entra: CO }); foto(MT.dentro, 'puesto', [C(0.44, 0.42, 0.98), C(0.39, 0.42, 0.84)]); foto(MT.marcus, 'temporada2000G', [C(0.56, 0.52, 0.98), C(0.57, 0.54, 0.82)]); video('zaga'); video('redondea'); planos('heroe madurez'); video('pausa5'); video('nombres');
dib(MT.panizzi, retrato); video('victorias'); foto(MT.auriol, 'auriol', [C(0.52, 0.50, 1.0), C(0.47, 0.49, 0.88)]); foto(MT.auriolB, 'tierra', [C(0.46, 0.60, 0.98), C(0.50, 0.62, 0.82)]); foto(MT.harri, 'rovanpera2', [C(0.52, 0.42, 1.0), C(0.51, 0.42, 0.88)]); foto(MT.harriB, 'rovanpera1', [C(0.55, 0.40, 0.98), C(0.60, 0.38, 0.86)]);
// final
video('formula'); planos('recap'); video('pausa6'); plano('recompone'); dib(PL.recompone.fin, cierre, { entra: fu(10) }); video('fin');
L.sort((a, b) => a.f0 - b.f0); L.forEach((e, i) => { e.f1 = i + 1 < L.length ? L[i + 1].f0 : fot(DURACION); e.i = i; if (e.f1 <= e.f0) throw new Error('capa vacía: ' + (e.id ?? e.fn?.name)); }); export const CORTES = L;

// ───── imágenes: se piden por dirección y se guardan las últimas
let BORR = false; export const borrador = (v) => { BORR = v; };
const cache = new Map(); const fijas = {}; const una = async (u) => { const r = await fetch(u); if (!r.ok) return null; return createImageBitmap(await r.blob()); }; const n4 = (i) => String(i).padStart(4, '0');
const pide = (u, alt = []) => { if (!cache.has(u)) cache.set(u, (async () => { let im = await una(u); for (const a of alt) im ??= await una(a); return im; })().then((im) => { cache.set(u, im); return im; })); else { const v = cache.get(u); cache.delete(u); cache.set(u, v); } return cache.get(u); };
const u3 = (id, i) => `../build/3d/${id}/${n4(i)}.jpg`, uc = (id, i) => `../build/clip/${id}/${n4(i)}.jpg`, ua = (id, i) => (BORR ? [`../build/previo/${id}/${n4(i)}.jpg`] : []); // en borrador vale el fotograma de prueba a media resolución
const i3 = (e, id, f) => Math.max(0, Math.min(nFot(PL[id]) - 1, f - e.base)), ic = (e, f) => Math.max(0, Math.min(TRAMOS[e.id].n + (TRAMOS[e.id].cola ?? 0) - 1, f - e.f0));
const usa = (e, f) => (e.tipo === 'clip' ? [['c', e.id, ic(e, f)]] : e.tipo === 'plano' ? [['3', e.id, i3(e, e.id, f)]] : []);
export const capas = (f) => { let k = L.length - 1; while (k > 0 && L[k].f0 > f) k--; const b = L[k], tr = b.entra; return tr && k > 0 && f < b.f0 + tr[1] ? { a: L[k - 1], b, tr: tr[0], p: (f - b.f0 + 0.5) / tr[1] } : { b }; };
export const cuadros3D = (t) => { const f = Math.round(t * FPS), { a, b } = capas(f); return [...(a ? usa(a, f) : []), ...usa(b, f)].filter((q) => q[0] === '3').map((q) => [q[1], q[2]]); };
export async function preload(t) { const f = Math.round(t * FPS), { a, b } = capas(f); const q = [...(a ? usa(a, f) : []), ...usa(b, f)]; await Promise.all(q.map(([k, id, i]) => (k === 'c' ? pide(uc(id, i)) : pide(u3(id, i), ua(id, i))))); while (cache.size > 14) cache.delete(cache.keys().next().value); }
export async function prepara() { const J = ['gt', 'monocascoG', 'vano', 'mando', 'asfaltoA', 'asfaltoB', 'puesto', 'temporada2000G', 'auriol', 'tierra', 'rovanpera1', 'rovanpera2', 'panizzi1', 'gronholm']; await Promise.all([...J.map(async (n) => { fijas[n] = await una(`../assets/img/${n}.jpg`); }), ...['perfil', 'frente'].map(async (n) => { fijas['l_' + n] = await una(`../build/lineas/${n}.png`); }), (async () => { fijas.logo = await una('../assets/img/logo.png'); })()]); }

// ───── dibujo de una capa
const cubre = (c, im, cx, cy, w) => { const sw = im.width * w, sh = (sw * H) / W; let x = im.width * cx - sw / 2, y = im.height * cy - sh / 2; x = Math.min(Math.max(0, x), im.width - sw); y = Math.min(Math.max(0, y), im.height - sh); c.drawImage(im, x, y, sw, sh, 0, 0, W, H); return [x, y, sw, sh]; };
const RETO = { monocascoG: 'contrast(1.06) saturate(.85)', gt: 'contrast(1.04) saturate(1.02)', temporada2000G: 'contrast(1.03) saturate(.94)' };
function capa(c, e, f) { const t = f / FPS, u = (f - (e.base ?? e.f0)) / FPS, D = (e.f1 - e.f0) / FPS; const base = { t, u, D, img: fijas, tono: e.tono, f };
  if (e.tipo === 'clip') { const im = cache.get(uc(e.id, ic(e, f))); if (im?.width) c.drawImage(im, 0, 0, W, H); else vacio(c, e.id); ROT[e.id]?.dib(new Hoja(c, { ...base, tono: 'g' })); return; }
  if (e.tipo === 'foto') { const im = fijas[e.id], v = (f - e.f0) / FPS; const k = 1 - (1 - sat(v / D)) ** 1.6; const [a, b] = e.v; const w0 = Math.min(1, (im.height * W) / H / im.width); c.save(); c.imageSmoothingQuality = 'high'; if (RETO[e.id]) c.filter = RETO[e.id]; const r = cubre(c, im, mez(a[0], b[0], k), mez(a[1], b[1], k), mez(a[2], b[2], k) * w0); c.restore(); const h = new Hoja(c, { ...base, u: v, tono: 'g' }); h.F = (x, y) => [((x * im.width - r[0]) / r[2]) * W, ((y * im.height - r[1]) / r[3]) * H]; ROT['foto_' + e.id]?.dib(h); return; }
  if (e.tipo === 'dib') { e.fn(new Hoja(c, base)); return; }
  const p = PL[e.id], im = cache.get(u3(e.id, i3(e, e.id, f))); if (im?.width) c.drawImage(im, 0, 0, W, H); else vacio(c, e.id); const R_ = ROT[e.id]; if (!R_) return; let cam = null, esc = null; const h = new Hoja(c, { ...base, D: p.dur, tono: R_.tono, p }); h.escena = () => (esc ??= p.tres(Math.min(u, p.dur + p.cola), p.dur, p.funde ? (p.funde(u) > 0.5 ? 1 : 0) : undefined)); h.P = (q) => proyecta((cam ??= h.escena().cam), q, W, H); R_.dib(h); }
const vacio = (c, s) => { console.error('FALTA ' + s); c.fillStyle = '#7d8791'; c.fillRect(0, 0, W, H); c.fillStyle = '#fff'; c.font = '500 60px Archivo'; c.fillText(s, 120, 200); };

const FUND = 16; // los últimos fotogramas se van a negro
let copia = null; const lienzo2 = () => (copia ??= new OffscreenCanvas(W, H));
export function seek(canvas, t) { const f = Math.round(t * FPS), c = canvas.getContext('2d', { alpha: false }); c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over'; c.filter = 'none'; c.imageSmoothingQuality = 'high'; const { a, b, tr, p } = capas(f); const A = () => capa(c, a, f), B = () => capa(c, b, f);
  if (tr === 'corte') corte(c, p, A, B); else if (tr === 'funde') { capa(c, a, f); const o = lienzo2(), oc = o.getContext('2d'); oc.globalAlpha = 1; capa(oc, b, f); c.save(); c.globalAlpha = cur.sin(p); c.drawImage(o, 0, 0); c.restore(); } else B();
  const r = fot(DURACION) - 1 - f; if (r < FUND) { c.fillStyle = `rgba(0,0,0,${cur.sin(1 - r / FUND).toFixed(4)})`; c.fillRect(0, 0, W, H); } }
