// Línea de tiempo compartida por el render de imagen y el sintetizador de audio.
// 16:9. El logotipo aparece primero y la locución lee el título
// «El motor más loco del Grupo B: así funcionaba el twincharger del Lancia Delta S4».
import { VO_RAW } from './vo.js';

export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const BPM = 72;
export const BEAT = 60 / BPM;
export const VO_OFFSET = 1.6;
// Pausas sin locución: el Delta S4 corriendo con su sonido real, solo. Cada una se abre en un silencio de la toma
// (punto de corte medido) y desplaza todo lo que viene después. [cláusula, segundos, corte]
export const BREAKS_RAW = [[2, 9.5, 6.2], [30, 7.5, 123.6], [56, 6.5, 227.9], [98, 8.0, 385.3], [137, 7.0, 530.9]];
const splitAt = (i) => BREAKS_RAW.find((b) => b[0] === i)?.[2] ?? (VO_RAW[i - 1][1] + VO_RAW[i][0]) / 2;
export const shiftRaw = (x) => BREAKS_RAW.reduce((s, [i, d]) => s + (x >= splitAt(i) ? d : 0), 0);
export const BREAKS = BREAKS_RAW.map(([i, d]) => { const raw = splitAt(i), t0 = raw + VO_OFFSET + shiftRaw(raw) - d; return { i, dur: d, raw, t0, t1: t0 + d }; });
export const VO = VO_RAW.map(([a, b, text]) => ({ start: a + VO_OFFSET + shiftRaw(a), end: b + VO_OFFSET + shiftRaw(a), text }));
export const DURATION = Math.ceil(VO.at(-1).end + 3.5);
// Sin cortes de voz en este vídeo (la mezcla los admite).
export const inCut = () => false;

export const V = (i) => VO[i].start;
export const E = (i) => VO[i].end;
export const cut = (i, lead = 0.1) => Math.floor((VO[i].start - lead) / 0.25) * 0.25;
const beat = (i) => Math.floor((VO[i].start - 0.1) / 0.25) * 0.25;
export const brk = (i) => Math.floor(BREAKS.find((b) => b.i === i).t0 / 0.25) * 0.25;

// Tramos del vídeo del cliente, extraídos a 30 fps.
export const CLIP_FPS = 30;

// Secciones musicales: documental tranquilo; crece un poco en cada capítulo y calla en Córcega.
export const SECTIONS = [
  { name: 'ident', start: 0 },
  { name: 'open', start: brk(2) },
  { name: 'dilemma', start: beat(9) },
  { name: 'people', start: beat(16) },
  { name: 'engine', start: brk(30) },
  { name: 'turbo', start: beat(41) },
  { name: 'drivers', start: brk(56) },
  { name: 'bypass', start: beat(72) },
  { name: 'pressure', start: beat(85) },
  { name: 'stage', start: brk(98) },
  { name: 'end', start: beat(117) },
  { name: 'corsica', start: beat(118) },
  { name: 'legacy', start: beat(123) },
  { name: 'outro', start: brk(137) },
];
