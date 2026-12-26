// Instrumentos de esta pieza: los de la serie (piano de fieltro, cuerda, contrabajo, aire) y dos nuevos. Síntesis pura y determinista, sin muestras.
import { instrumentos as serie } from '../../polo-r/audio/instrumentos.mjs';
export function instrumentos(S) {
  const J = serie(S), { SR, N, B, mtof, rng, SVF } = S, TAU = 2 * Math.PI, E = J.E;
  // Vibráfono: barras de metal (modos 1 : 3,98 : 10,4) con maza blanda y los discos del resonador girando despacio. Es la voz del bóxer: siempre dos, una a cada lado
  function vibrafono(t, m, { vel = 1, pan = 0, dur = 3.2, send = 0.34, giro = 3.9 } = {}) {
    const f = mtof(m), i0 = Math.round(t * SR), len = Math.round((dur + 0.9) * SR), r = rng(i0 + m * 19 + 3), lp = new SVF(); lp.set(700 + 500 * vel, 0.6); const d0 = 0.62 * (f / 330) ** 0.35, fi = r() * TAU;
    const mod = [[1, 1, d0], [3.98, 0.20 * (0.4 + 0.6 * vel), d0 * 3.2], [10.4, 0.035 * vel, d0 * 11]].filter((q) => f * q[0] < SR * 0.42); const gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4); let en = 0;
    for (let n = 0; n < len; n++) { const u = n / SR, i = i0 + n; if (i < 0 || i >= N) continue; const at = u < 0.007 ? 0.5 - 0.5 * Math.cos((Math.PI * u) / 0.007) : 1, off = u > dur ? Math.exp(-(u - dur) * 7) : 1; let y = 0; for (const [k, a, d] of mod) y += Math.sin(TAU * f * k * u) * a * Math.exp(-u * d); y += lp.run(r() * 2 - 1) * 0.30 * Math.exp(-u * 120); y *= at * off * 0.155 * vel; const g = Math.min(1, u * 1.6) * 0.20, tl = 1 - g + g * Math.sin(TAU * giro * u + fi), tr = 1 - g + g * Math.sin(TAU * giro * u + fi + 0.9); const L = y * gl * tl, R = y * gr * tr; en += L * L + R * R; B.music.L[i] += L; B.music.R[i] += R; B.verb.L[i] += L * send; B.verb.R[i] += R * send; }
    E.vibrafono = (E.vibrafono ?? 0) + en;
  }
  // Cuerda pulsada: una guitarra de nailon tocada con la yema. Línea de retardo con pérdidas (Karplus y Strong) y dos resonancias de caja
  function pulsada(t, m, { vel = 1, pan = 0, dur = 2.6, send = 0.30, brillo = 0.5 } = {}) {
    const f = mtof(m), i0 = Math.round(t * SR), len = Math.round((dur + 0.5) * SR), r = rng(i0 + m * 23 + 9), T = SR / f - 0.5, D = Math.floor(T), fr = T - D, buf = new Float64Array(D + 2); const ex = new SVF(); ex.set(900 + 2600 * brillo * vel, 0.6); let me = 0; for (let k = 0; k < D; k++) { buf[k] = ex.run(r() * 2 - 1); me += buf[k]; } me /= D; const pt = Math.max(2, Math.floor(D * 0.22)); const b0 = buf.slice(); for (let k = 0; k < D; k++) buf[k] = b0[k] - me - 0.7 * (b0[(k + D - pt) % D] - me);
    let pk = 1e-6; for (let k = 0; k < D; k++) pk = Math.max(pk, Math.abs(buf[k])); for (let k = 0; k < D; k++) buf[k] /= pk; const c1 = new SVF(), c2 = new SVF(); c1.set(112, 2.2); c2.set(214, 2.4); const g = 0.001 ** (1 / (f * (4.6 * (220 / f) ** 0.45))); let w = 0, z = 0, ap1 = 0, ap0 = 0, en = 0; const gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4), al = (1 - fr) / (1 + fr);
    for (let n = 0; n < len; n++) { const x = buf[w]; const lp = 0.5 * (x + z); z = x; const y1 = al * lp + ap0 - al * ap1; ap0 = lp; ap1 = y1; buf[w] = y1 * g; w = (w + 1) % D; const u = n / SR, i = i0 + n; if (i < 0 || i >= N) continue; const at = u < 0.0025 ? u / 0.0025 : 1, off = u > dur ? Math.exp(-(u - dur) * 9) : 1; let y = x + 0.55 * c1.run(x, 'bp') + 0.40 * c2.run(x, 'bp'); y *= at * off * 0.15 * vel; const L = y * gl, R = y * gr; en += L * L + R * R; B.music.L[i] += L; B.music.R[i] += R; B.verb.L[i] += L * send; B.verb.R[i] += R * send; }
    E.pulsada = (E.pulsada ?? 0) + en;
  }
  return { ...J, vibrafono, pulsada, E };
}
