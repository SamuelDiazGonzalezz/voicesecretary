import { Escena, luces, PLATO, V, T, mm, RX, RY, RZ, S, I } from '../../src/motor3.js'; import { estudio, CORTE, plan } from '../../src/planos/base.js'; import { todo, tren, escape } from '../../src/conjunto.js'; import { estado } from '../../src/caja.js';
const E = (p, q, f, s = 1, tipo = 'claro', c) => { const e = estudio(tipo, c ?? q, s); e.camara(p, q, f); return e; };
export const rayos = (t) => { const e = E([-3.6, -4.2, 2.4], [1.25, 0, 0.55], 30, 2.4, 'grafito'); todo(e, { todoCuerpo: 'piel', sin: ['casco'] }); return e; };
export const lado = (t) => { const e = E([1.25, -7.2, 1.1], [1.25, 0, 0.62], 30, 2.4, 'grafito'); todo(e, { todoCuerpo: 'piel', sin: ['casco'] }); return e; };
export const planta = (t) => { const e = E([1.25, -0.02, 8.0], [1.25, 0, 0.5], 32, 2.4, 'claro'); todo(e, { todoCuerpo: 'pielClara', sin: ['casco'] }); return e; };
export const chasis = (t) => { const e = E([-3.4, -3.6, 2.6], [1.15, 0, 0.45], 30, 2.4, 'claro'); todo(e, { sin: ['cuerpo', 'casco'] }); return e; };
