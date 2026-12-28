// Planos que se calculan de nuevo para el tráiler, ya en vertical.
// Plano final: el coche despiezado encaja a compás y se queda para la despedida. Mismo coche, estudio y punto de vista que «recompone» en el documental.
import { PLANOS, plano, estudio } from '../src/planos/base.js'; import '../src/planos/index.js'; import { todo } from '../src/conjunto.js'; import { despiece } from '../src/planos/p1.js'; import { estado } from '../src/caja.js'; import { camara, pe, mez, cur, via } from '../src/curvas.js'; import { ENCAJES, FAROS, FINAL, CORTES, NATIVOS, fuente } from './linea.js';
// Cada grupo llega a su sitio en un tiempo de la música (ENCAJES: [grupo, segundo del plano]); `despiece` pide el avance por el orden r de cada grupo
const ORDEN = { 0.2: 'motor', 0.18: 'suspension', 0.16: 'refrigeracion', 0.15: 'transmision', 0.12: 'ruedas', 0.1: 'interior', 0.06: 'jaula', 0: 'carroceria' };
const k = (u) => (r) => { const L = ENCAJES[ORDEN[r]]; if (L == null) throw new Error('grupo sin encaje: ' + r); return 1 - pe(u, L - 1.12, L + 0.20, cur.es); };
const FP = 540 / Math.tan((29 / 2) * (Math.PI / 180));
plano('trFinal', 0, FINAL.dur, { w: 1080, h: 1920, tres: (u) => { const e = estudio('grafito', [1.15, 0, 0.8], 2.7, 1.1, { pos: { ao: 0.9 } });
  todo(e, { sinSusp: ['latig'], lineaAgua: false, off: despiece(k(u)), s: estado(u, { wS: -90, marcha: 2 }), turbo: u * 300, vidrio: 'lunaTint' });
  const on = pe(u, FAROS, FAROS + 0.28, cur.sal); if (on > 0) for (const q of e.inst) if (q.malla === 'c_faroMod') { q.mat = 'emisor'; q.tinte = [1, 0.93, 0.82]; q.emis = 5.5 * on; }
  // Encuadre: ancho visible (en píxeles del documental) y altura del punto de fuga. Al cerrarse, el coche baja y deja sitio arriba al logotipo
  const q = pe(u, 2.35, 3.85, cur.su), w = mez(1720, 1470, q) - 150 * pe(u, 3.7, FINAL.dur + 1.5, cur.sin), cy = mez(930, 1200, q), s = 1080 / w, fov = (2 * Math.atan(960 / (FP * s)) * 180) / Math.PI;
  return camara(e, [[0, -5.6, -5.6, 2.35, 0.75, 0, 1.02, fov], [2.45, -5.02, -5.80, 1.95, 0.83, 0, 0.95, fov], [3.95, -3.85, -4.05, 0.98, 1.07, 0, 0.62, fov], [6.6, -4.20, -3.52, 0.88, 1.02, 0, 0.62, fov], [10.4, -4.60, -2.85, 0.80, 0.98, 0, 0.62, fov]], u, { v0: 0.7, v1: 0.7, sx: -2 * (0.5 - 0.467) * 1920 * s / 1080, sy: (2 * cy) / 1920 - 1 }); } });
// Los planos del documental que el recorte obligaría a ampliar: misma escena, mismo punto de vista y mismo encuadre que su recorte, a la velocidad del tráiler
const GR = Math.PI / 180;
for (const k of CORTES) if (NATIVOS.has(k.id)) { const p = PLANOS.find((q) => q.id === k.id); plano('v_' + k.id, 0, k.t1 - k.t0, { w: 1080, h: 1920, spp: k.spp ?? p.spp, obt: p.obt, tres: (u) => { const t = k.t0 + u, e = p.tres(fuente(k, t) / 24, p.dur), c = e.cam;
  const [cx, lw, cy] = via(k.enc.map((q) => [q[0], q[1], Math.log(q[2]), q[3] ?? 960]), t, { mono: true, v0: 0.6, v1: 0.6 }), s = 1080 / Math.exp(lw), F = (540 / Math.tan((c.fov / 2) * GR)) * s, sx = -((960 * (1 - c.sx) - 1920 * cx) * s) / 540, sy = (540 * c.sy * s + cy) / 960 - 1;
  c.fov = (2 * Math.atan(960 / F)) / GR; c.sx = sx; c.sy = sy; return e; } }); }
