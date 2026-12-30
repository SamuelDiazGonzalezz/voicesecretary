// Vistas de comprobación del volumen exterior: alzados casi ortográficos y cámaras de las fotos.
import fs from 'node:fs'; import { Escena, PLATO, luces, T, RX, V, defMat } from '../../src/motor3.js';
const CAM = JSON.parse(fs.readFileSync(new URL('./camaras.json', import.meta.url)));
defMat('chapaG', { type: 0, col: '#9aa0a6', rough: 0.32, metal: 0.2, coat: 1, coatR: 0.05 }); defMat('negroP', { type: 0, col: '#202224', rough: 0.6 });
export const base = (o = {}) => { const e = new Escena({ plato: { ...PLATO.claro, bgA: [.8, .8, .8], bgB: [.8, .8, .8], bgC: [.8, .8, .8] }, luz: luces([1.2, 0, 0.6], 2.2, 1), suelo: { ...PLATO.claro.suelo, z: 0 }, pos: { ao: 0.6, vin: 0, bloom: 0 } }); if (!o.sinBulto) e.pon('coche_bulto', 'chapaG'); if (!o.sinRuedas) for (const [x, y] of [[0, 0.875], [2.475, 0.861]]) for (const s of [-1, 1]) { const p = [[x, s * 0.66, 0.305], [x, s * (y - 0.002), 0.305]]; e.tubo(p, 0.305, 'negroP', undefined, { seg: 72 }); e.tubo([[x, s * 0.80, 0.305], [x, s * y, 0.305]], 0.246, 'chapaG', undefined, { seg: 72 }); } return e; };
// El coche de cada foto lleva su reglaje: se mueve la cámara en sentido contrario (altura y cabeceo) para no tocar el modelo. La referencia es el coche del estudio.
const REF = CAM.f11; const reg = (n, p) => { const c = CAM[n]; const dz = (c.dz - REF.dz) / 1000, k = c.cab - REF.cab; return [p[0], p[1], p[2] - dz - (p[0] - 1.24) * k]; };
export const foto = (n, e) => { const c = CAM[n], a = c.az * Math.PI / 180, b = c.el * Math.PI / 180; const f = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)]; const p = reg(n, c.p), q = reg(n, V.add(c.p, f)); return e.camara(p, q, c.fov, { roll: c.ro, sy: 2 * (c.cy ?? 0) / c.h }); };
export const TAM = Object.fromEntries(Object.entries(CAM).map(([k, c]) => [k, [c.w, c.h]]));
export const f03 = () => foto('f03', base()), f11 = () => foto('f11', base()), f01 = () => foto('f01', base());
const D = 60; const orto = (p, t, alto) => (e) => e.camara(p, t, 2 * Math.atan(alto / 2 / D) * 180 / Math.PI);
export const lateral = () => orto([1.15, -D, 0.7], [1.15, 0, 0.7], 2.4)(base()), lateralD = () => orto([1.15, D, 0.7], [1.15, 0, 0.7], 2.4)(base()), frontal = () => orto([-D, 0, 0.7], [0, 0, 0.7], 1.6)(base()), trasera = () => orto([D, 0, 0.7], [0, 0, 0.7], 1.6)(base()), planta = () => orto([1.15, 0.0001, D], [1.15, 0, 0], 2.4)(base());
export const tres = () => base().camara([-4.6, -4.2, 1.7], [1.05, 0, 0.55], 26), tresT = () => base().camara([6.8, -4.4, 2.0], [1.2, 0, 0.6], 26);
