// Línea de tiempo compartida por el render de imagen y el sintetizador de audio.
// 100 BPM: 1 tiempo = 0,6 s. 16:9. La locución entra tras el logotipo y «La evolución de los neumáticos en el rally».
import { VO_RAW } from './vo.js';

export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const BPM = 100;
export const BEAT = 60 / BPM;
export const VO_OFFSET = 2.5;
export const VO = VO_RAW.map(([a, b, text]) => ({ start: a + VO_OFFSET, end: b + VO_OFFSET, text }));
export const DURATION = Math.ceil(VO.at(-1).end + 3);

export const V = (i) => VO[i].start;
export const E = (i) => VO[i].end;
export const cut = (i, lead = 0.1) => Math.floor((VO[i].start - lead) / 0.25) * 0.25;
const beat = (i) => Math.floor((VO[i].start - 0.1) / 0.25) * 0.25;

// Tramos del vídeo del cliente, extraídos a 30 fps.
export const CLIP_FPS = 30;

// Secciones musicales: documental tranquilo; un leve crecimiento en cada capítulo.
export const SECTIONS = [
  { name: 'ident', start: 0 },
  { name: 'open', start: 2.5 },          // la única conexión con el planeta
  { name: 'diag', start: beat(13) },     // años 60 y 70: carcasa diagonal y tacos
  { name: 'groupb', start: beat(26) },   // Grupo B: aramida, flancos y clavos
  { name: 'modern', start: beat(42) },   // era moderna: compuestos, grooving y adhesión
  { name: 'gravel', start: beat(59) },   // tierra: llanta de 15", perfil alto y mousse
  { name: 'wear', start: beat(73) },     // degradación: abrasión, temperatura y blistering
  { name: 'rally1', start: beat(85) },   // Rally1: peso, fuerzas y materiales renovables
  { name: 'outro', start: beat(96) },
];
