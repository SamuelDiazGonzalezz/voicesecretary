import { Escena, PLATO, luces } from '../../src/motor3.js'; import { jaula, TUBOS, CORDONES, fem } from '../../src/jaula.js';
const E = () => new Escena({ plato: PLATO.claro, luz: luces([1.55, 0, 0.8], 2.2, 1), pos: { ao: 0.8 } });
export const ch = () => { const e = E(); jaula(e, {}); return e.camara([-4.4, -4.6, 3.0], [1.5, 0, 0.75], 27); };
export const chT = () => { const e = E(); jaula(e, {}); return e.camara([7.8, -4.6, 2.9], [1.6, 0, 0.8], 27); };
export const ate = () => { const e = E(); jaula(e, { caso: 'ate', esc: 0.05 }); return e.camara([-4.4, -4.6, 3.0], [1.5, 0, 0.75], 27); };
export const tor = () => { const e = E(); jaula(e, { caso: 'tor', esc: 0.09 }); return e.camara([-4.4, -4.6, 3.0], [1.5, 0, 0.75], 27); };
export const imp = () => { const e = E(); jaula(e, { caso: 'imp', esc: 0.06 }); return e.camara([-4.4, -4.6, 3.0], [1.5, 0, 0.75], 27); };
