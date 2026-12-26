// Banco de pruebas de la carrocería: vistas casi ortográficas (a 60 m) para superponer con el plano
import { Escena, PLATO, luces, I, defMat } from '../../src/motor3.js';
defMat('arcilla', { type: 0, col: '#8d9298', rough: 0.42, coat: 0.3, coatR: 0.2 });
const esc = (plato = 'claro') => new Escena({ plato: PLATO[plato], luz: luces([1.3, 0, 0.6], 1.8, 1), pos: { ao: 1.0 } });
const L = 60, F = (alto) => (2 * Math.atan(alto / 2 / L) * 180) / Math.PI;
export const lado = () => { const e = esc(); e.pon('coche_bulto', 'arcilla'); e.suelo = null; return e.camara([1.302, -L, 0.69], [1.302, 0, 0.69], F(2.52)); };
export const frente = () => { const e = esc(); e.pon('coche_bulto', 'arcilla'); e.suelo = null; return e.camara([-L, 0, 0.69], [0, 0, 0.69], F(1.6)); };
export const tras = () => { const e = esc(); e.pon('coche_bulto', 'arcilla'); e.suelo = null; return e.camara([L, 0, 0.69], [0, 0, 0.69], F(1.6)); };
export const planta = () => { const e = esc(); e.pon('coche_bulto', 'arcilla'); e.suelo = null; return e.camara([1.302, 0.001, L], [1.302, 0, 0], F(2.52)); };
export const tres = () => { const e = esc('grafito'); e.pon('coche_bulto', 'arcilla'); return e.camara([-3.9, -4.3, 1.5], [1.15, 0, 0.62], 27); };
export const tresT = () => { const e = esc('grafito'); e.pon('coche_bulto', 'arcilla'); return e.camara([6.6, -4.2, 1.9], [1.45, 0, 0.62], 27); };
