import { Escena, PLATO, luces, mm, T, RX, RY, RZ, S, I, ap, defMat } from '../../src/motor3.js'; import { interior } from '../../src/interior.js'; import { jaula } from '../../src/jaula.js'; import { carroceria } from '../../src/coche.js'; import '../../src/conjunto.js';
const e0 = (c = 'claro') => new Escena({ plato: { ...PLATO[c] }, luz: luces([0.9, 0, 0.9], 1.5, 1), suelo: { ...PLATO[c].suelo, z: 0 }, pos: { ao: 0.6, vin: 0, bloom: 0 } });
const P = (o = {}) => { const e = e0(); interior(e, { sin: ['deposito'], ...o }); if (o.casco !== false) { e.pon('c_tina', 'tinaPlata', I); jaula(e, { mat: 'tuboPlata' }); } if (o.puertas) carroceria(e, { sin: ['interior', 'capo', 'parF', 'parT', 'malet', 'cola', 'puertaI'] }); return e; };
export const puesto = () => P().camara([1.52, 0.04, 1.20], [0.80, -0.10, 0.74], 66); // como la foto del habitáculo
export const mando = () => P({ sin: ['deposito', 'asientoI', 'asientoD'] }).camara([1.62, -0.42, 0.98], [0.92, -0.02, 0.58], 46);
export const consola = () => P({ sin: ['deposito', 'asientoI', 'asientoD'], casco: false }).camara([1.65, -0.10, 1.00], [0.90, -0.05, 0.64], 36);
export const lado = () => P({ casco: false }).camara([0.95, -2.3, 1.15], [0.95, 0, 0.62], 34);
