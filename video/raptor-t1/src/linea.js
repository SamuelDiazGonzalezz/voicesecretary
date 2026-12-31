// Línea de tiempo compartida por el trazador 3D, el montaje y el audio. 16:9 a 25 fps: el vídeo real va a 50, así que se toma uno de cada dos y conserva su velocidad exacta.
import { PAL, SIL } from './vo.js';
export const W = 1920, H = 1080, FPS = 25;
export const VO_OFFSET = 1.4; // el logotipo aparece un instante antes de que la voz lea el título
// Pausas en las que se oye el coche solo. Se abren siempre en mitad de un silencio real de la toma: [punto de corte, segundos]
export const PAUSAS_RAW = [[5.94, 2.4], [59.20, 3.2], [97.80, 4], [137.48, 3.6], [194.18, 4.6], [275.98, 3.6], [314.78, 4.4], [372.42, 3.6], [423.32, 3.6], [449.72, 3.6], [489.00, 4], [520.80, 2.8]];
export const mueve = (x) => PAUSAS_RAW.reduce((s, [c, d]) => s + (x >= c ? d : 0), 0); // desplazamiento acumulado de un instante de la toma
export const q = (t) => Math.round(t * FPS) / FPS; // todo cae en un fotograma exacto
export const R = (raw) => q(raw + VO_OFFSET + mueve(raw)); // instante de la toma → instante del vídeo
export const crudo = (t) => PAUSAS_RAW.reduce((r, [c, d]) => (r >= c ? Math.max(c, r - d) : r), t - VO_OFFSET); // instante del vídeo → instante de la toma
export const PAUSAS = PAUSAS_RAW.map(([c, d]) => ({ c, d, t0: q(c + VO_OFFSET + mueve(c) - d), t1: q(c + VO_OFFSET + mueve(c)) }));
export const FIN_VOZ = PAL.at(-1)[1]; export const DURACION = q(FIN_VOZ + VO_OFFSET + mueve(1e9) + 3.6);
// Instante en que la voz dice un fragmento del guion: P('bloque de aluminio') al empezar, F('bloque de aluminio') al terminar; n: aparición (0 = la primera), a partir del segundo `desde` de la toma
const lim = (w) => w.toLowerCase().replace(/[^\wáéíóúüñ.%-]/g, '').replace(/[.]+$/, ''); const NOR = PAL.map((p) => lim(p[2]));
const busca = (frag, desde = 0, n = 0) => { const f = frag.split(/\s+/).map(lim); for (let i = 0; i + f.length <= NOR.length; i++) { if (PAL[i][0] < desde - 1e-6) continue; if (f.every((w, k) => NOR[i + k] === w) && n-- === 0) return [i, i + f.length - 1]; } throw new Error(`«${frag}» no está en el guion a partir de ${desde}`); };
export const rawP = (frag, desde, n) => PAL[busca(frag, desde, n)[0]][0], rawF = (frag, desde, n) => PAL[busca(frag, desde, n)[1]][1];
export const P = (frag, desde, n) => R(rawP(frag, desde, n)), F = (frag, desde, n) => { const r = rawF(frag, desde, n); return q(r + VO_OFFSET + mueve(rawP(frag, desde, n))); };
export { PAL, SIL };
