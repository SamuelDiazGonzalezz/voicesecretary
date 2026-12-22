// Tráiler vertical de 20 s: reloj propio. La voz son cuatro frases de la locución original, recolocadas.
import { VO_RAW } from '../src/vo.js';

export const W = 1080;
export const H = 1920;
export const FPS = 30;
export const DURATION = 20;
export const CLIP_FPS = 30;
// [frase de la locución, instante del tráiler]
export const LINES = [[0, 0.35], [3, 2.75], [13, 7.7], [63, 10.65]];
export const VO = LINES.map(([i, t]) => { const [a, b, text] = VO_RAW[i]; return { i, a, b, start: t, end: t + b - a, text }; });
export const END = 16.1;              // entra la imagen final del cliente
// Cambios de plano.
export const CUTS = { block: 0, car: 2.55, xray: 4.7, roots: 7.55, turbo: 9.0, flow: 10.5, fire: 12.55, launch: 14.2 };
// Compatibilidad con las piezas del documental (aquí no hay secciones ni pausas).
export const SECTIONS = [{ name: 'trailer', start: 0 }];
export const BREAKS = [];
export const V = () => 0;
export const cut = () => 0;
export const brk = () => 0;
