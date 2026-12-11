// Línea de tiempo compartida por el render de imagen y el sintetizador de audio.
// 16:9. El logotipo aparece primero y la locución lee el título «El tanque secreto que Ford escondió en el Focus RS».
import { VO_RAW } from './vo.js';

export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const BPM = 80;
export const BEAT = 60 / BPM;
export const VO_OFFSET = 1.2;
export const VO = VO_RAW.map(([a, b, text]) => ({ start: a + VO_OFFSET, end: b + VO_OFFSET, text }));
export const DURATION = Math.ceil(VO.at(-1).end + 3);

export const V = (i) => VO[i].start;
export const E = (i) => VO[i].end;
export const cut = (i, lead = 0.1) => Math.floor((VO[i].start - lead) / 0.25) * 0.25;
const beat = (i) => Math.floor((VO[i].start - 0.1) / 0.25) * 0.25;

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
