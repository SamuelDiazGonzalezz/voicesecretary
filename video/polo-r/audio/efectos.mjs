// Diseño sonoro del documental: sonidos muy discretos, cada uno en el fotograma exacto en que la pieza se mueve. Los tiempos salen de los propios planos.
// Va en un archivo aparte de la música para poder ajustar su nivel sin tocarla. Síntesis propia y determinista; el sonido de los tramos es el real del vídeo.
import path from 'node:path'; import { createStudio } from '../../musica/synth.mjs'; import { DURACION, V, P, pausa } from '../src/linea.js'; import { PLANOS } from '../src/planos/index.js'; import { CORTES } from '../src/montaje.js'; import { RAFAGAS, VF } from '../src/planos/p3.js'; import { FPS } from '../src/linea.js';
const root = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..'), S = createStudio(DURACION, { pump: 0, room: 0.86 }), { SR, N, B, put, rng, SVF } = S, TAU = 2 * Math.PI; const PL = Object.fromEntries(PLANOS.map((p) => [p.id, p])), en = (id, u) => PL[id].ini + u;
const LOG = []; const apunta = (n, t) => LOG.push([t, n]);
const sin = (t, dur, fn, b = B.fx) => { const i0 = Math.round(t * SR), n = Math.round(dur * SR); for (let k = 0; k < n; k++) { const [x, pan, send] = fn(k / SR, k / n); put(b, i0 + k, x, pan, send); } };

// Soplo: ruido con el filtro en movimiento. Para barridos, aire y fluidos.
const soplo = (t, dur, { f0 = 400, f1 = 2400, pico = 0.5, vel = 1, de = -0.4, a = 0.4, q = 0.9, send = 0.25 } = {}) => { const r = rng(Math.round(t * SR) + 11), bp = new SVF(), lp = new SVF(); lp.set(6500, 0.6); let i = 0; sin(t, dur, (u, k) => { const e = k < pico ? 0.5 - 0.5 * Math.cos((Math.PI * k) / pico) : 0.5 + 0.5 * Math.cos((Math.PI * (k - pico)) / (1 - pico)); if (i++ % 16 === 0) bp.set(f0 * (f1 / f0) ** e, q); return [lp.run(bp.run(r() * 2 - 1, 'bp')) * e * 0.55 * vel, de + (a - de) * k, send]; }); };
// Clic mecánico: golpe corto de metal contra metal, con su cuerpo grave. `masa` baja el tono.
const clac = (t, { vel = 1, masa = 1, pan = 0, send = 0.22 } = {}) => { const r = rng(Math.round(t * SR) + 23), hp = new SVF(); hp.set(1800 / masa, 0.8); const F = [[310, 26], [742, 38], [1580, 60], [3120, 95], [5210, 150]].map(([f, d], j) => [TAU * (f / masa) * (1 + (r() - 0.5) * 0.04), d / masa ** 0.5, 0.5 / (1 + j * 0.7)]); sin(t, 0.28 * masa ** 0.5, (u) => { let y = 0; for (const [w, d, a] of F) y += Math.sin(w * u) * a * Math.exp(-u * d); y += hp.run(r() * 2 - 1, 'hp') * Math.exp(-u * 210) * 0.5; return [y * Math.min(1, u * 3000) * 0.32 * vel, pan, send]; }); };
// Golpe sordo, sin graves profundos
const sordo = (t, { vel = 1, f = 92, pan = 0, send = 0.3 } = {}) => { const r = rng(Math.round(t * SR) + 31), lp = new SVF(); lp.set(420, 0.7); let ph = 0; sin(t, 0.5, (u) => { ph += (f * (1 + 0.5 * Math.exp(-u * 40))) / SR; return [(Math.sin(TAU * ph) * Math.exp(-u * 13) * 0.6 + lp.run(r() * 2 - 1) * Math.exp(-u * 26) * 0.9) * Math.min(1, u * 900) * 0.42 * vel, pan, send]; }); };
// Chispa de soldadura por puntos
const chispa = (t, vel, pan) => { const r = rng(Math.round(t * SR) + 41), bp = new SVF(); bp.set(3400, 0.8); sin(t, 0.09, (u) => [bp.run(r() * 2 - 1, 'bp') * (Math.exp(-u * 70) + 0.25 * Math.exp(-u * 26)) * (0.6 + 0.4 * Math.sin(TAU * 100 * u) ** 2) * 0.42 * vel, pan, 0.2]); };
// Zumbido de turbina: dos parciales que suben de vueltas, muy abajo
const turbina = (t0, t1, f0, f1, vel) => { const d = t1 - t0, r = rng(Math.round(t0 * SR) + 53), bp = new SVF(); let a = 0, b = 0, i = 0; sin(t0, d, (u, k) => { const e = k * k * (3 - 2 * k), f = f0 + (f1 - f0) * e; a += f / SR; b += (f * 1.504) / SR; if (i++ % 32 === 0) bp.set(f * 1.1, 1.4); const am = Math.min(1, u / 0.6, (d - u) / 0.7); return [(Math.sin(TAU * a) * 0.10 + Math.sin(TAU * b) * 0.04 + bp.run(r() * 2 - 1, 'bp') * 0.34) * am * 0.35 * vel, 0.1, 0.3]; }); };
// Flujo continuo de aire o de líquido
const flujo = (t0, t1, { f = 700, q = 0.7, vel = 1, ond = 0.35, sube = 1, pan = 0 } = {}) => { const d = t1 - t0, r = rng(Math.round(t0 * SR) + 61), bp = new SVF(); let i = 0; sin(t0, d, (u, k) => { if (i++ % 64 === 0) bp.set(f * (1 + (sube - 1) * k) * (1 + ond * 0.4 * Math.sin(u * 2.3) + ond * 0.25 * Math.sin(u * 5.1 + 1)), q); const am = Math.min(1, u / 0.7, (d - u) / 0.6); return [bp.run(r() * 2 - 1, 'bp') * am * 0.30 * vel, pan + 0.25 * Math.sin(u * 0.9), 0.25]; }); };

// 1 · Transiciones: solo las franjas de capítulo y los viajes hacia dentro
for (const c of CORTES) { const t = c.f0 / FPS, tr = c.entra?.[0]; if (!t) continue; if (tr === 'franja') { soplo(t - 0.12, 0.95, { f0: 260, f1: 2300, pico: 0.45, vel: 0.55, de: -0.7, a: 0.7 }); apunta('franja', t); } if (tr === 'zoom') { soplo(t - 0.18, 0.75, { f0: 240, f1: 1500, pico: 0.62, vel: 0.40, de: 0, a: 0 }); apunta('zoom', t); } }
// 2 · Apertura y despiece
soplo(0.02, 2.4, { f0: 180, f1: 900, pico: 0.6, vel: 0.30 }); for (const [i, f] of [[4, 'cincuenta'], [5, 'cuarenta'], [5, 'cuatro títulos'], [5, 'cuatro de pilotos']]) { const t = P(i, f); S.tick(t, 0.30, 1500); apunta('cifra', t); }
soplo(en('despiece', 0.3), 3.6, { f0: 160, f1: 900, pico: 0.55, vel: 0.42, de: -0.3, a: 0.5 }); apunta('despiece', en('despiece', 0.3));
// 3 · Carrocería: puntos, cordón y poste
{ const D = PL.puntos.dur, n = 17; for (let k = 0; k < n; k++) { const t = en('puntos', 0.10 + ((D * 0.86) * k) / n); chispa(t, 0.30 + 0.12 * ((k * 7) % 3), -0.35 + (0.7 * k) / n); } apunta('puntos', en('puntos', 0.1)); }
{ const a = en('cordon', 0), b = PL.cordon.fin, r = rng(77), bp = new SVF(); bp.set(2600, 0.7); sin(a, b - a, (u) => { const am = Math.min(1, u / 0.08, (b - a - u) / 0.10); return [bp.run(r() * 2 - 1, 'bp') * (0.55 + 0.45 * Math.sin(TAU * 47 * u) ** 2) * (0.8 + 0.2 * Math.sin(TAU * 9 * u)) * am * 0.13, 0.05, 0.18]; }); apunta('cordón', a); }
sordo(en('impacto', 1.33), { vel: 0.85, f: 84 }); clac(en('impacto', 1.34), { vel: 0.35, masa: 2.2 }); apunta('impacto', en('impacto', 1.33));
// 4 · Motor
flujo(en('brida', 0.4), PL.brida.fin, { f: 620, vel: 0.30, sube: 1.7 }); flujo(en('soplado', 0.1), PL.soplado.fin - 0.1, { f: 900, vel: 0.26, sube: 1.35 }); flujo(en('sonica', 0), PL.sonica.fin, { f: 1400, vel: 0.34, sube: 1.7, q: 1.3 }); apunta('flujo', en('sonica', 0));
clac(en('posicion', 2.6), { vel: 0.42, masa: 1.6, pan: 0.1 }); apunta('turbo en su sitio', en('posicion', 2.6)); turbina(en('pulsos', 0), PL.pulsos.fin + 0.2, 620, 1500, 0.55); turbina(en('antilag', 0.1), PL.antilag.fin, 1100, 2300, 0.45);
for (const [t, a] of RAFAGAS) { const x = en('brusco', t); sordo(x, { vel: 0.75 * a, f: 118, send: 0.45 }); chispa(x, 0.5 * a, 0.15); } apunta('ráfagas', en('brusco', RAFAGAS[0][0]));
turbina(PL.triAire.ini, PL.refrigeracion.ini, 900, 2100, 0.40); flujo(en('refrigeracion', 0.2), PL.refrigeracion.fin, { f: 480, vel: 0.30, sube: 1.3 });
// 5 · Transmisión
for (const t of [1.20, 2.50]) { clac(en('palanca', t), { vel: 0.75, masa: 1.5, pan: 0.15 }); sordo(en('palanca', t + 0.01), { vel: 0.35, f: 130 }); apunta('palanca', en('palanca', t)); }
clac(en('barril', 1.42), { vel: 0.35, masa: 1.1 }); clac(en('barril', 2.30), { vel: 0.55, masa: 1.3 }); apunta('barril', en('barril', 2.3));
clac(en('levas', 3.11), { vel: 0.48, masa: 0.75, pan: 0.3 }); clac(en('levas', 4.44), { vel: 0.48, masa: 0.75, pan: -0.3 }); apunta('leva', en('levas', 3.11));
for (const [a, b, c] of [[1.45, 1.7, 2.35], [3.45, 3.7, 4.35]]) { clac(en('actuador', a + 0.12), { vel: 0.32, masa: 0.6 }); soplo(en('actuador', b), c - b + 0.1, { f0: 500, f1: 1900, pico: 0.35, vel: 0.35, de: 0, a: 0.2 }); clac(en('actuador', c), { vel: 0.45, masa: 1.2 }); apunta('émbolo', en('actuador', c)); }
clac(en('engrane', 2.35 + 1.5 * 0.5), { vel: 0.60, masa: 1.1 }); clac(en('engrane', 2.35 + 1.5), { vel: 0.35, masa: 0.9 }); apunta('engrane', en('engrane', 3.1));
for (let k = 0; k < 7; k++) S.tick(en('tirar', 0.38 + k * 0.05), 0.55 - k * 0.03, 1700 + 60 * k); apunta('freno de mano', en('tirar', 0.38)); clac(en('desacopla', 0.48), { vel: 0.40, masa: 1.6 }); soplo(en('desacopla', 0.15), 0.5, { f0: 600, f1: 1500, vel: 0.25, de: 0, a: 0 });
// 6 · Suspensión y frenos
{ const tA = P(84, 'aterrizajes'); sordo(tA, { vel: 0.95, f: 74 }); soplo(tA + 0.02, 0.9, { f0: 1300, f1: 420, pico: 0.12, vel: 0.40, de: -0.2, a: 0.2 }); apunta('aterrizaje', tA); }
clac(en('mordisco', 0.72), { vel: 0.40, masa: 1.3 }); soplo(en('mordisco', 0.70), 1.4, { f0: 2100, f1: 2600, pico: 0.15, vel: 0.22, q: 2.2, de: 0, a: 0 }); apunta('pastilla', en('mordisco', 0.72)); clac(en('discoAsf', 1.62), { vel: 0.40, masa: 1.5 }); apunta('disco', en('discoAsf', 1.62)); clac(P(94, '300') - 0.20, { vel: 0.34, masa: 1.5 }); apunta('disco de tierra', P(94, '300') - 0.20); { const tR = P(94, 'caber') + 0.60; soplo(tR - 0.55, 0.6, { f0: 420, f1: 900, pico: 0.6, vel: 0.26, de: -0.6, a: 0 }); clac(tR, { vel: 0.42, masa: 2.2 }); apunta('rueda', tR); }
// 7 · Aerodinámica: aire que pasa, cambia cuando el coche se cruza
flujo(en('recto', 0), PL.recto.fin, { f: 520, vel: 0.34, ond: 0.25 }); flujo(en('cruzado', 0), PL.cruzado.fin, { f: 640, vel: 0.42, ond: 0.6, pan: -0.3 }); flujo(en('pasos', 1.5), PL.pasos.fin, { f: 430, vel: 0.30, ond: 0.7 }); flujo(en('paragolpes', 0.4), PL.paragolpes.fin, { f: 560, vel: 0.32, sube: 1.3 }); flujo(en('aleron', 0.2), PL.aleron.fin - 0.4, { f: 600, vel: 0.36, sube: 1.25 }); apunta('aire', en('recto', 0));
// 8 · Final: las piezas vuelven a su sitio y los botones del canal
soplo(en('montaje', 0.7), 5.4, { f0: 150, f1: 800, pico: 0.72, vel: 0.40, de: 0.5, a: -0.2 }); clac(en('montaje', 5.9), { vel: 0.42, masa: 2.0 }); apunta('montaje', en('montaje', 5.9));
export const BOTONES = [P(118, 'suscríbete') + 0.42, P(119, 'like') + 0.30]; for (const t of BOTONES) { S.tick(t, 0.6, 1400); S.tick(t + 0.02, 0.35, 2600); apunta('botón', t); }
for (const p of [15, 56, 76, 85, 106, 117].map(pausa)) for (const q of LOG) if (q[0] > p.t0 + 0.3 && q[0] < p.t1 - 0.3) console.log('aviso: efecto dentro de una pausa', q);
if (process.env.LISTA) { LOG.sort((a, b) => a[0] - b[0]).forEach(([t, n]) => console.log(t.toFixed(2), n)); process.exit(0); }
const res = S.render(path.join(root, 'out', 'efectos.wav')); console.log('efectos ->', res.file, `pico previo ${res.peakIn.toFixed(1)} dBFS`);
