// Coche completo para los planos exteriores: carrocería, trasera, cabina, chasis y las cuatro esquinas con su suspensión real.
import { I, mm, T, RX, RY, RZ } from './motor3.js'; import { carroceria, exterior, EJE } from './coche.js'; import { jaula } from './jaula.js'; import { esquina, RUEDA } from './suspension.js';
// o: vira, giro, dz: { di, dd, ti, td } recorrido de cada rueda (m), alza y cab: movimiento de la caja; sin: grupos que no salen
export function raptor(e, o = {}) { const sin = new Set(o.sin ?? []); const caja = mm(o.m ?? I, T(0, 0, o.alza ?? 0), T(1.54, 0, 0.6), RY(o.cab ?? 0), RX(o.bal ?? 0), T(-1.54, 0, -0.6)); const op = o.op ?? {};
  if (!sin.has('piel')) carroceria(e, { ...o, m: caja, sin: [...sin] }); if (!sin.has('exterior')) exterior(e, { ...o, m: caja, sin: [...sin] });
  if (!sin.has('chasis')) jaula(e, { m: caja, op, seg: o.segJ ?? 18, cordones: o.cordones ?? false });
  if (!sin.has('esquinas')) for (const [k, eje, lado] of [['di', 'del', 'I'], ['dd', 'del', 'D'], ['ti', 'tras', 'I'], ['td', 'tras', 'D']]) esquina(e, { eje, lado, dz: o.dz?.[k] ?? 0, vira: o.vira ?? 0, gira: o.giro ?? 0, m: caja, op: () => op, sin: o.sinEsq ?? [], ...(o.esq ?? {}) }); return caja; }
