// Línea de tiempo compartida por el render de imagen y el sintetizador de audio.
// 100 BPM: 1 tiempo = 0,6 s. 16:9. La locución entra tras el logotipo y «La ingeniería aerodinámica y térmica oculta en el rally».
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
  { name: 'open', start: 2.5 },          // la potencia se evapora por la termodinámica
  { name: 'radiator', start: beat(9) },  // el radiador inclinado
  { name: 'venturi', start: beat(29) },  // las salidas del capó y el efecto Venturi
  { name: 'hybrid', start: beat(40) },   // la era híbrida: refrigeración en la trasera
  { name: 'roof', start: beat(53) },     // la toma de techo
  { name: 'brakes', start: beat(66) },   // los frenos y su canalización
  { name: 'outro', start: beat(75) },
];
