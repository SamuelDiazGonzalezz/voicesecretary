// Registro de planos. Cada plano dura de `ini` a `fin` (segundos del vídeo); `tres(u, D)` describe la escena 3D en su tiempo local u y los rótulos van en src/rotulos.js.
import { Escena, PLATO, luces, hex, V as Ve, ap } from '../motor3.js';
import { FPS } from '../linea.js';
export const PLANOS = [];
export function plano(id, ini, fin, o) { const p = { id, ini, fin, dur: fin - ini, cola: 0, spp: 2, obt: 0.42, ...o }; PLANOS.push(p); return p; }
// Fundido entre dos estados de una escena (macizo ↔ cristal, presente ↔ retirado): `funde(u)` da el peso y `tres(u, D, c)` monta el estado c = 0 o 1. scripts/render3d.mjs calcula los dos y los mezcla.
export const medio = (v) => v > 0.002 && v < 0.998, lado = (v, c) => (medio(v) ? c ?? (v > 0.5 ? 1 : 0) : v > 0.5 ? 1 : 0);
export const nFot = (p) => Math.round((p.dur + p.cola) * FPS);
// Estudio con las luces alrededor del sujeto: c centro, s tamaño
export const estudio = (tipo, c, s, k = 1, o = {}) => new Escena({ plato: { ...(PLATO[tipo] ?? tipo), ...(o.plato ?? {}) }, luz: o.luz ?? luces(c, s, k, o.l ?? {}), suelo: o.suelo, pos: { ao: s * 0.45, ...o.pos } });
export const CORTE = { col: hex('#0c3fa3'), metal: 0, rough: 0.40, mezcla: 1 }; // cara de corte pintada en el azul del coche, como en los motores seccionados de exposición
export const CORTEM = { col: [0.36, 0.37, 0.385], metal: 0.6, rough: 0.35, mezcla: 1 }; // corte rectificado, para macros
// Plano de corte por punto y normal hacia lo que se retira
export const plan = (n, p) => { const u = Ve.norm(n); return [...u, -Ve.dot(u, p)]; };
