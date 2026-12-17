// Línea de tiempo compartida por el render de imagen y el sintetizador de audio.
// 16:9. Empieza con un onboard dentro de la tele antigua (sin locución); al acabar aparece el logotipo y la locución lee
// el título «Carlos Sainz y Luis Moya, el dúo legendario».
import { VO_RAW } from './vo.js';

export const W = 1920;
export const H = 1080;
export const FPS = 30;
export const BPM = 76;
export const BEAT = 60 / BPM;
// El onboard de entrada ocupa 0 → INTRO_END; el logotipo entra entonces y la voz, un poco después.
export const INTRO_END = 10.25;
export const VO_OFFSET = 11.0;
// Pausas sin locución: el onboard en la tele antigua, con su sonido real (Moya cantando las notas), sin voz ni música.
// Cada una se abre en un silencio de la toma (corte medido a mano) y desplaza todo lo que viene después.
// [cláusula que espera, segundos, corte en la toma, fin del tramo de voz que se quita (opcional)]
// En Margam no se lee la frase «¡Trata de arrancarlo, Carlos! ¡Trata de arrancarlo, por Dios!»: la voz de la toma de
// 290,7 a 294,7 s se quita y en su lugar suena el momento original, en la tele (petición del cliente).
export const BREAKS_RAW = [[72, 9, 247.7], [88, 6.9, 290.7, 294.7], [108, 9, 348.3]];
const splitAt = (i) => BREAKS_RAW.find((b) => b[0] === i)?.[2] ?? (VO_RAW[i - 1][1] + VO_RAW[i][0]) / 2;
export const CUTS = BREAKS_RAW.filter((b) => b[3]).map(([i, , a, b]) => [a, b]);
export const inCut = (x) => CUTS.some(([a, b]) => x >= a && x < b);
export const shiftRaw = (x) => BREAKS_RAW.reduce((s, [i, d, , e]) => s + (x >= splitAt(i) ? d : 0) - (e && x >= e ? e - splitAt(i) : 0), 0);
// La entrada cuenta como una pausa más para la mezcla (coche solo, sin música).
export const BREAKS = [{ i: -1, dur: INTRO_END - 1.6, raw: 0, t0: 1.6, t1: INTRO_END },
  ...BREAKS_RAW.map(([i, d]) => { const raw = splitAt(i), t0 = raw + VO_OFFSET + shiftRaw(raw) - d; return { i, dur: d, raw, t0, t1: t0 + d }; })];
export const VO = VO_RAW.map(([a, b, text]) => ({ start: a + VO_OFFSET + shiftRaw(a), end: b + VO_OFFSET + shiftRaw(a), text }));
export const DURATION = Math.ceil(VO.at(-1).end + 3);

export const V = (i) => VO[i].start;
export const E = (i) => VO[i].end;
export const cut = (i, lead = 0.1) => Math.floor((VO[i].start - lead) / 0.25) * 0.25;
const beat = (i) => Math.floor((VO[i].start - 0.1) / 0.25) * 0.25;
// Inicio de la pausa que precede a la cláusula i, en la rejilla de 0,25 s.
export const brk = (i) => Math.floor(BREAKS.find((b) => b.i === i).t0 / 0.25) * 0.25;

// Tramos de vídeo del cliente, extraídos a 30 fps.
export const CLIP_FPS = 30;

// Secciones musicales: documental tranquilo.
export const SECTIONS = [
  { name: 'tv', start: 0 },
  { name: 'ident', start: INTRO_END },
  { name: 'origins', start: beat(16) },     // finales de los ochenta, 1988, Toyota 1989
  { name: 'glory', start: beat(33) },       // 1990-1992: Acrópolis, 1000 Lagos, dos títulos
  { name: 'survival', start: beat(53) },    // Lancia, Subaru, McRae, la puesta a punto
  { name: 'ford', start: beat(70) },        // Escort 1996-1997
  { name: 'margam', start: brk(72) },       // 1998: el Corolla y Margam
  { name: 'mature', start: beat(96) },      // Focus, Chipre, Argentina, la retirada
  { name: 'language', start: brk(108) },    // el idioma propio: las notas
  { name: 'outro', start: beat(127) },      // Asturias 2026
];
