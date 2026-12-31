import { Escena, PLATO, luces, T } from '../../src/motor3.js'; import { esquina, EST, cinematica } from '../../src/suspension.js'; import { jaula } from '../../src/jaula.js';
const E = (c = [0, -0.7, 0.6]) => new Escena({ plato: PLATO.claro, luz: luces(c, 1.2, 1), pos: { ao: 0.6 } });
export const pin = () => { const e = E(); esquina(e, { sin: ['rueda'] }); return e.camara([-0.75, -1.95, 0.75], [0.05, -0.86, 0.46], 24); };
export const amo = () => { const e = E(); esquina(e, { sin: ['rueda'] }); return e.camara([-1.25, -1.35, 1.1], [0.08, -0.56, 0.86], 24); };
export const det = () => { const e = E(); esquina(e, { sin: ['rueda'] }); return e.camara([1.35, -1.6, 0.95], [0.05, -0.66, 0.60], 27); };
export const deb = () => { const e = E(); esquina(e, { sin: ['rueda'] }); return e.camara([-1.35, -1.2, -0.25], [0.05, -0.62, 0.50], 27); };
