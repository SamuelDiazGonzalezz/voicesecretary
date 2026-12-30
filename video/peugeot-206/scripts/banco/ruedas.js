import { Escena, PLATO, luces } from '../../src/motor3.js'; import { rueda } from '../../src/coche.js';
const e0 = () => new Escena({ plato: { ...PLATO.claro }, luz: luces([0, 0, 0.4], 1.2, 1), suelo: { ...PLATO.claro.suelo, z: 0 }, pos: { ao: 0.6, vin: 0, bloom: 0 } });
export const r18 = () => { const e = e0(); rueda(e, 0, -0.76, 0.305, {}); return e.camara([-0.5, -2.6, 0.62], [0, -0.76, 0.305], 18); }, r15 = () => { const e = e0(); rueda(e, 0, -0.76, 0.312, { tierra: 1 }); return e.camara([-0.5, -2.6, 0.62], [0, -0.76, 0.305], 18); };
