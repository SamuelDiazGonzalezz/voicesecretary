// Instrumentos de esta pieza: los de la serie (piano de fieltro, cuerda, contrabajo, aire) y dos propios del 206. Síntesis pura y determinista, sin muestras.
import { instrumentos as serie } from '../../polo-r/audio/instrumentos.mjs';
export function instrumentos(S) {
  const J = serie(S), { SR, N, B, mtof, rng, SVF } = S, TAU = 2 * Math.PI, E = J.E;
  // Piano eléctrico de varillas: la varilla (modulador suave) y el golpe metálico del macillo, con el trémolo lento de lado a lado. Es la voz principal
  function varillas(t, m, { vel = 1, pan = 0, dur = 3.2, send = 0.30, giro = 4.3 } = {}) {
    const f = mtof(m), i0 = Math.round(t * SR), len = Math.round((dur + 0.7) * SR), r = rng(i0 + m * 17 + 5), fi = r() * TAU, d0 = 0.55 * (f / 260) ** 0.45, ix = (0.55 + 1.15 * vel) * Math.min(1, (330 / f) ** 0.6), gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4), des = 1 + (r() - 0.5) * 0.0009; let en = 0;
    for (let n = 0; n < len; n++) { const u = n / SR, i = i0 + n; if (i < 0 || i >= N) continue; const at = u < 0.005 ? 0.5 - 0.5 * Math.cos((Math.PI * u) / 0.005) : 1, off = u > dur ? Math.exp(-(u - dur) * 8) : 1, w = TAU * f * u, mo = Math.sin(w * des) * ix * (0.30 + 0.70 * Math.exp(-u * 2.6)); let y = Math.sin(w + mo) * Math.exp(-u * d0) + 0.16 * Math.sin(w * 0.5 * 1.0004 + 0.4) * Math.exp(-u * d0 * 1.2); if (f * 14 < SR * 0.45) y += Math.sin(w * 13.97) * 0.045 * (0.3 + vel) * Math.exp(-u * 26); y *= at * off * 0.150 * vel; const g = 0.17 * Math.min(1, u * 1.4), q = Math.sin(TAU * giro * u + fi), L = y * gl * (1 - g + g * q), R = y * gr * (1 - g - g * q); en += L * L + R * R; B.music.L[i] += L; B.music.R[i] += R; B.verb.L[i] += L * send; B.verb.R[i] += R * send; }
    E.varillas = (E.varillas ?? 0) + en;
  }
  // Cuerda de acero rasgada con la yema: línea de retardo con pérdidas (Karplus y Strong), más limpia y con menos caja que la de nailon
  function acero(t, m, { vel = 1, pan = 0, dur = 2.8, send = 0.28, brillo = 0.5 } = {}) {
    const f = mtof(m), i0 = Math.round(t * SR), len = Math.round((dur + 0.5) * SR), r = rng(i0 + m * 29 + 7), T = SR / f - 0.5, D = Math.floor(T), fr = T - D, buf = new Float64Array(D + 2), ex = new SVF(); ex.set(1500 + 3400 * brillo * (0.4 + vel), 0.6); let me = 0; for (let k = 0; k < D; k++) { buf[k] = ex.run(r() * 2 - 1); me += buf[k]; } me /= D; const pt = Math.max(2, Math.floor(D * 0.14)), b0 = buf.slice(); let pk = 1e-6; for (let k = 0; k < D; k++) { buf[k] = b0[k] - me - 0.8 * (b0[(k + D - pt) % D] - me); pk = Math.max(pk, Math.abs(buf[k])); } for (let k = 0; k < D; k++) buf[k] /= pk;
    const c1 = new SVF(), lp = new SVF(); c1.set(178, 1.6); lp.set(5200, 0.6); const g = 0.001 ** (1 / (f * (6.4 * (220 / f) ** 0.5))), al = (1 - fr) / (1 + fr), gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4); let w = 0, z = 0, ap1 = 0, ap0 = 0, en = 0;
    for (let n = 0; n < len; n++) { const x = buf[w], s = 0.5 * (x + z); z = x; const y1 = al * s + ap0 - al * ap1; ap0 = s; ap1 = y1; buf[w] = y1 * g; w = (w + 1) % D; const u = n / SR, i = i0 + n; if (i < 0 || i >= N) continue; const at = u < 0.002 ? u / 0.002 : 1, off = u > dur ? Math.exp(-(u - dur) * 9) : 1; const y = (lp.run(x) + 0.34 * c1.run(x, 'bp')) * at * off * 0.14 * vel, L = y * gl, R = y * gr; en += L * L + R * R; B.music.L[i] += L; B.music.R[i] += R; B.verb.L[i] += L * send; B.verb.R[i] += R * send; }
    E.acero = (E.acero ?? 0) + en;
  }
  return { ...J, varillas, acero, E };
}
