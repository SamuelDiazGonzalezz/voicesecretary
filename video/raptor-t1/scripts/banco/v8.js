import { Escena, PLATO, luces, I, T, RX, RZ, mm } from '../../src/motor3.js'; import { motor } from '../../src/v8.js';
const E = (c = [0.22, 0, 0.18], k = 1, s = 0.75) => new Escena({ plato: PLATO.claro, luz: luces(c, s, k), pos: { ao: 0.25 }, suelo: { ...PLATO.claro.suelo, z: -0.17 } });
export const tq = () => { const e = E(); motor(e, 40); return e.camara([-1.15, -1.05, 0.75], [0.17, 0, 0.13], 32); };
export const tr = () => { const e = E(); motor(e, 40); return e.camara([1.35, 1.15, 0.70], [0.24, 0, 0.13], 32); };
export const fr = () => { const e = E(); motor(e, 40, { sin: ['frente', 'damper', 'correa', 'alternador', 'mariposa', 'bombaO'] }); return e.camara([-1.5, -0.25, 0.35], [0, 0, 0.15], 28); };
export const cad = () => { const e = E(); motor(e, 40, { sin: ['frente', 'damper', 'correa', 'alternador', 'mariposa', 'bombaO'] }); return e.camara([-0.42, 0.10, 0.10], [0, 0.10, 0.10], 34); };
export const tren = () => { const e = E(); motor(e, 40, { solo: ['pistones', 'ciguenal', 'valvulas', 'arbolA', 'arbolAD', 'arbolAI', 'arbolE', 'arbolED', 'arbolEI', 'cadena', 'cadenaD', 'cadenaI', 'volante'] }); return e.camara([-0.95, -0.95, 0.62], [0.2, 0, 0.13], 32); };


import { plan, CORTE } from '../../src/planos/base.js';
export const cor = () => { const e = E([0.1, 0, 0.18]); e.region([plan([-1, 0, 0], [0.066, 0, 0])], CORTE); motor(e, 28, { corte: 1, sin: ['frente', 'damper', 'correa', 'alternador', 'bombaO', 'cadena', 'guias', 'mariposa'], fuego: 1, cortaPiston: true }); return e.camara([-1.25, -0.18, 0.34], [0.066, 0, 0.145], 30); };
export const dientes = () => { const e = E(); motor(e, 40, { sin: ['frente', 'damper', 'correa', 'alternador', 'mariposa', 'bombaO'] }); return e.camara([-0.26, 0.06, 0.05], [0, 0.0, 0.01], 34); };
export const dientes2 = () => { const e = E(); motor(e, 40, { sin: ['frente', 'damper', 'correa', 'alternador', 'mariposa', 'bombaO'] }); return e.camara([-0.34, -0.25, 0.30], [0, -0.25, 0.26], 34); };

export const cor2 = () => { const e = E([0.1, 0, 0.18]); e.region([plan([-1, 0, 0], [0.166, 0, 0])], CORTE); motor(e, 300, { corte: 1, sin: ['frente', 'damper', 'correa', 'alternador', 'bombaO', 'cadena', 'guias', 'mariposa'], fuego: 1, cortaPiston: true, cil: [1, 2, 3, 5, 6, 7] }); return e.camara([-0.62, 0.30, 0.42], [0.166, 0.09, 0.20], 30); };
export const lon = () => { const e = E([0.1, 0, 0.18]); const n = [0, -0.7071 * 0 - 1, 0]; e.region([plan([0, -Math.SQRT1_2, -Math.SQRT1_2 * -1], [0, 0, 0])], CORTE); motor(e, 28, { corte: 1, cortaPiston: true, fuego: 1, sin: ['frente', 'damper', 'correa', 'alternador', 'bombaO', 'guias', 'mariposa', 'pipas', 'plenum', 'trompetas', 'inyeccion', 'culataI', 'tapaI', 'tapasLI', 'arbolAI', 'arbolEI', 'escapeI', 'cadenaI', 'mensula', 'volante'], cil: [0, 1, 2, 3] }); return e.camara([-0.55, -0.95, 0.75], [0.21, 0.10, 0.16], 30); };
