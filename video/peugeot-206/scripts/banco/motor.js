import { Escena, PLATO, luces, mm, T, RX, RY, RZ, S, I, ap } from '../../src/motor3.js'; import { motor, EM } from '../../src/propulsor.js';
export const MOTOR = mm(T(-0.205, 0.165, 0.320), RY(22), S(EM));
const e0 = (c) => new Escena({ plato: { ...PLATO.claro }, luz: luces([-0.15, 0.1, 0.5], 0.9, 1), suelo: { ...PLATO.claro.suelo, z: 0 }, pos: { ao: 0.6, vin: 0, bloom: 0 } });
const M = (o = {}) => { const e = e0(); motor(e, 40, { m: MOTOR, sin: ['cables', 'dorsoX', ...(o.sin ?? [])], ...o }); return e; };
export const vanoA = () => M({ sin: ['cables'] }).camara([-1.02, 0.52, 1.20], [-0.16, 0.14, 0.62], 34);
export const frente = () => M().camara([-1.55, 0.05, 0.86], [-0.12, 0.12, 0.50], 30);
export const correa = () => M({ sin: ['cables', 'tapaCor'] }).camara([-0.75, 1.55, 0.75], [-0.12, 0.24, 0.46], 30);
export const atras = () => M().camara([1.10, -0.95, 1.05], [-0.02, 0.10, 0.48], 32);
export const izq = () => M().camara([-0.75, -1.35, 0.80], [-0.05, 0.10, 0.50], 32);
