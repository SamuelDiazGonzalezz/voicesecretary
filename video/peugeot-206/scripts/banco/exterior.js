// Vistas del coche completo; con ?gris la carrocería va en gris para juzgar solo la forma
import { base, foto, TAM } from './bulto.js'; import { carroceria, coche, EJE } from '../../src/coche.js'; import { defMat } from '../../src/motor3.js'; export { TAM };
defMat('gris1', { type: 18, col: '#aeb2b8', col2: [0.107, 0.120, 0.138], rough: 0.34, coat: 1, coatR: 0.03, par: [1, 0, 0, 0, 0, 0, 0, 0] });
const G = process.env.GRIS !== undefined;
const cp = () => { const e = base({ sinBulto: 1, sinRuedas: !G }); if (G) carroceria(e, { pintura: 'gris1' }); else { const A = process.env.ASF !== undefined; coche(e, { asfalto: A, tierra: !A, alt: process.env.ALT !== undefined ? +process.env.ALT : 0 }); } return e; };
const D = 60, orto = (p, t, alto) => cp().camara(p, t, 2 * Math.atan(alto / 2 / D) * 180 / Math.PI);
export const f03 = () => foto('f03', cp()), f11 = () => foto('f11', cp()), f01 = () => foto('f01', cp()), t343 = () => foto('t343', cp());
export const lateral = () => orto([1.15, -D, 0.7], [1.15, 0, 0.7], 2.4), lateralD = () => orto([1.15, D, 0.7], [1.15, 0, 0.7], 2.4), frontal = () => orto([-D, 0, 0.7], [0, 0, 0.7], 1.6), trasera = () => orto([D, 0, 0.7], [0, 0, 0.7], 1.6), planta = () => orto([1.15, 0.0001, D], [1.15, 0, 0], 2.4);
export const tres = () => cp().camara([-4.6, -4.2, 1.7], [1.05, 0, 0.55], 26), tresT = () => cp().camara([6.8, -4.4, 2.0], [1.2, 0, 0.6], 26), morro = () => cp().camara([-3.2, -1.3, 1.0], [-0.5, -0.05, 0.5], 24), cola = () => cp().camara([5.6, -1.4, 1.2], [2.8, -0.05, 0.75], 26), faro = () => cp().camara([-2.4, -1.6, 0.9], [-0.62, -0.55, 0.58], 16), techo = () => cp().camara([-1.4, -2.2, 2.6], [1.1, -0.05, 1.3], 24);
export const junta = () => cp().camara([-0.9, -2.0, 1.9], [0.95, -0.50, 1.22], 14), placa = () => cp().camara([4.6, -0.5, 1.0], [3.0, 0, 0.68], 22);
