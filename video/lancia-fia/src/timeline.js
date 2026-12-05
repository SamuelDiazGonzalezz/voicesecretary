// Línea de tiempo compartida por el render de imagen y el sintetizador de audio.
// 16:9. El logotipo aparece primero y la locución lee el título «Cómo Lancia engañó a la FIA en el Grupo B» sobre él.
import { VO_RAW } from './vo.js';

export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const BPM = 84;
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

// Secciones musicales: documental tranquilo, con un pulso de «intriga de despacho»; leve crecimiento en cada capítulo.
export const SECTIONS = [
  { name: 'ident', start: 0 },
  { name: 'open', start: cut(1) },        // el reglamento como rival
  { name: 'bet', start: beat(16) },       // la apuesta: motor central y propulsión
  { name: 'chassis', start: beat(30) },   // el primer truco: la estructura
  { name: 'engine', start: beat(40) },    // el Volumex
  { name: 'numbers', start: beat(44) },   // los números del reglamento
  { name: 'heist', start: beat(62) },     // el recuento de los 200
  { name: 'grey', start: beat(79) },      // la zona gris: agua y ZF
  { name: 'title', start: beat(93) },     // 1983
  { name: 'outro', start: beat(101) },
];
