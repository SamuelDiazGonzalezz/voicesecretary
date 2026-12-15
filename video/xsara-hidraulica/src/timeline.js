// Línea de tiempo compartida por el render de imagen y el sintetizador de audio.
// 16:9. El logotipo aparece primero y la locución lee el título «El secreto hidráulico oculto bajo el invencible Citroën Xsara WRC».
import { VO_RAW } from './vo.js';

export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const BPM = 80;
export const BEAT = 60 / BPM;
export const VO_OFFSET = 1.2;
// Pausas sin locución: el Xsara corriendo con su sonido real, solo, sin voz ni música. Cada una se abre en un
// silencio de la toma (punto de corte medido a mano) y desplaza todo lo que viene después. [cláusula, segundos, corte]
export const BREAKS_RAW = [[1, 6, 5.3], [12, 6, 53.7], [27, 6, 115.0], [47, 6, 211.7], [53, 5, 244.15], [68, 6, 318.53]];
const splitAt = (i) => BREAKS_RAW.find((b) => b[0] === i)?.[2] ?? (VO_RAW[i - 1][1] + VO_RAW[i][0]) / 2;
export const shiftRaw = (x) => BREAKS_RAW.reduce((s, [i, d]) => s + (x >= splitAt(i) ? d : 0), 0);
export const BREAKS = BREAKS_RAW.map(([i, d]) => { const raw = splitAt(i), t0 = raw + VO_OFFSET + shiftRaw(raw) - d; return { i, dur: d, raw, t0, t1: t0 + d }; });
export const VO = VO_RAW.map(([a, b, text]) => ({ start: a + VO_OFFSET + shiftRaw(a), end: b + VO_OFFSET + shiftRaw(a), text }));
export const DURATION = Math.ceil(VO.at(-1).end + 3);

export const V = (i) => VO[i].start;
export const E = (i) => VO[i].end;
export const cut = (i, lead = 0.1) => Math.floor((VO[i].start - lead) / 0.25) * 0.25;
const beat = (i) => Math.floor((VO[i].start - 0.1) / 0.25) * 0.25;
// Inicio de la pausa que precede a la cláusula i, en la rejilla de 0,25 s.
const brkb = (i) => Math.floor(BREAKS.find((b) => b.i === i).t0 / 0.25) * 0.25;
export const brk = (i) => Math.floor(BREAKS.find((b) => b.i === i).t0 / 0.25) * 0.25;

// Tramos del vídeo del cliente, extraídos a 30 fps.
export const CLIP_FPS = 30;

// Secciones musicales: documental tranquilo; leve crecimiento en cada capítulo.
export const SECTIONS = [
  { name: 'ident', start: 0 },
  { name: 'open', start: brkb(1) },        // la física del fluido trabajando por ellos
  { name: 'history', start: brkb(12) },    // las suspensiones activas de los 90 y su prohibición
  { name: 'dilemma', start: beat(20) },    // el compromiso confort / control
  { name: 'hydro', start: brkb(27) },      // la arquitectura hidráulica interconectada
  { name: 'accum', start: beat(32) },      // el acumulador de nitrógeno
  { name: 'valves', start: beat(40) },     // válvulas pasivas y pasos calibrados
  { name: 'dynamics', start: brkb(47) },   // frenada, apoyo y tierra rota
  { name: 'rules', start: beat(57) },      // la frontera del reglamento
  { name: 'outro', start: brkb(68) },
];
