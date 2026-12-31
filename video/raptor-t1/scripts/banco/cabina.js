import { Escena, PLATO, luces, I, T } from '../../src/motor3.js'; import { cabina } from '../../src/cabina.js'; import { raptor } from '../../src/conjunto.js';
const E = (c = [1.3, 0, 1.0], k = 1) => new Escena({ plato: PLATO.claro, luz: luces(c, 1.6, k), pos: { ao: 0.5 } });
export const atras = () => { const e = E(); cabina(e, {}); return e.camara([1.95, 0.02, 1.36], [0.95, 0.04, 1.02], 62); };
export const lado = () => { const e = E(); cabina(e, {}); return e.camara([1.46, 0.36, 1.30], [0.98, -0.06, 0.92], 66); };
export const fuera = () => { const e = E(); cabina(e, { sin: ['red'] }); return e.camara([-0.7, -2.2, 1.9], [1.3, 0, 0.95], 34); };
export const cons = () => { const e = E(); cabina(e, {}); return e.camara([1.50, 0.10, 1.28], [1.04, 0.0, 0.89], 30); };
export const dentro = () => { const e = new Escena({ plato: PLATO.claro, luz: luces([1.2, 0, 1.2], 1.6, 0.8), pos: { ao: 0.5 } }); const m = raptor(e, { sinEsq: [] }); cabina(e, { m }); return e.camara([1.93, 0.02, 1.38], [0.95, 0.04, 1.03], 66); };
export const ext = () => { const e = new Escena({ plato: PLATO.claro, luz: luces([1.2, 0, 1.2], 2.4, 1), pos: { ao: 0.5 } }); const m = raptor(e, {}); cabina(e, { m }); return e.camara([-3.4, -2.4, 1.75], [1.0, -0.1, 1.05], 24); };
export const recaro = () => { const e = new Escena({ plato: PLATO.claro, luz: luces([1.4, 0, 0.9], 1.4, 1), pos: { ao: 0.25 } }); cabina(e, {}); return e.camara([3.1, 0.55, 1.75], [1.45, 0.05, 1.05], 34); };
