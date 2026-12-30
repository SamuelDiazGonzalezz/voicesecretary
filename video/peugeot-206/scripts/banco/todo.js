import { Escena, PLATO, luces, mm, T, RX, RY, RZ, S, I, ap, defMat } from '../../src/motor3.js'; import { todo, cocheF, tren, escape } from '../../src/conjunto.js';
const e0 = (c = 'claro') => new Escena({ plato: { ...PLATO[c] }, luz: luces([1.2, 0, 0.6], 2.4, 1), suelo: { ...PLATO[c].suelo, z: 0 }, pos: { ao: 0.6, vin: 0, bloom: 0 } });
const CAM = { lat: [[1.15, -7.2, 0.72], [1.15, 0, 0.62], 30], latD: [[1.15, 7.2, 0.72], [1.15, 0, 0.62], 30], pl: [[1.15, 0.001, 7.6], [1.15, 0, 0.5], 30], fr: [[-5.2, 0, 0.72], [0, 0, 0.62], 24], tr: [[7.6, 0, 0.75], [2.5, 0, 0.62], 24], q: [[-3.4, -3.4, 2.0], [0.9, 0, 0.5], 32], ba: [[1.15, 0.001, -5.4], [1.15, 0, 0.3], 42] };
const X = (k, o = {}) => () => { const e = e0(); todo(e, { pintura: 'pielClara', vidrio: 'pielClara', todoCuerpo: 'pielClara', sin: ['casco'], ...o }); const [a, b, f] = CAM[k]; return e.camara(a, b, f); };
export const xl = X('lat'), xlD = X('latD'), xp = X('pl'), xf = X('fr'), xt = X('tr'), xq = X('q');
export const bajo = () => { const e = new Escena({ plato: { ...PLATO.claro }, luz: luces([1.2, 0, -0.6], 2.4, 1), suelo: null, pos: { ao: 0.6, vin: 0, bloom: 0 } }); todo(e, { sin: ['cuerpo', 'casco', 'interior', 'jaula'] }); const [a, b, f] = CAM.ba; return e.camara(a, b, f); };
export const mec = () => { const e = e0(); todo(e, { sin: ['cuerpo', 'casco', 'interior', 'jaula'] }); const [a, b, f] = CAM.q; return e.camara(a, b, f); };
export const mecP = () => { const e = e0(); todo(e, { sin: ['cuerpo', 'casco', 'interior', 'jaula'] }); const [a, b, f] = CAM.pl; return e.camara(a, b, f); };
