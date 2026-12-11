// Línea de tiempo compartida por el render de imagen y el sintetizador de audio.
// 16:9. El logotipo aparece primero y la locución lee el título «El tanque secreto que Ford escondió en el Focus RS».
import { VO_RAW } from './vo.js';

export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const BPM = 80;
export const BEAT = 60 / BPM;
export const VO_OFFSET = 1.2;
// Pausas sin locución: el Focus corriendo con su sonido real, solo, sin voz ni música. Cada una se abre en el
// silencio entre dos cláusulas de la toma y desplaza todo lo que viene después. [cláusula que espera, segundos]
// El tercer valor, si está, es el punto de corte en la toma medido a mano en el silencio: en la 50 la alineación
// daba 191,41 s, con el «Aun-» de «Aunque» ya dicho (empieza a 191,2 s); en la 62 el silencio acaba a 245,1 s.
export const BREAKS_RAW = [[1, 6], [12, 7], [31, 7], [50, 7, 191.0], [62, 7, 244.95]];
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
export const brk = (i) => Math.floor(BREAKS.find((b) => b.i === i).t0 / 0.25) * 0.25;

// Tramos del vídeo del cliente, extraídos a 30 fps.
export const CLIP_FPS = 30;

// Secciones musicales: documental tranquilo; leve crecimiento en cada capítulo.
export const SECTIONS = [
  { name: 'ident', start: 0 },
  { name: 'open', start: cut(1) },        // almacenar energía donde nadie mira
  { name: 'als', start: beat(12) },       // el anti-lag y el exceso de presión
  { name: 'tank', start: beat(21) },      // el depósito de 45 litros
  { name: 'stage', start: beat(31) },     // el tramo revirado y la física real
  { name: 'debate', start: beat(42) },    // la letra y el espíritu del reglamento
  { name: 'ban', start: beat(52) },       // la prohibición
  { name: 'outro', start: beat(59) },
];
