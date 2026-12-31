// Instrumentos de esta pieza: los de la serie (piano de fieltro, cuerda, contrabajo, aire) y dos propios del Raptor. Síntesis pura y determinista, sin muestras.
import { instrumentos as serie } from '../../polo-r/audio/instrumentos.mjs';
export function instrumentos(S) {
  const J = serie(S), { SR, N, B, mtof, rng, SVF } = S, TAU = 2 * Math.PI, E = J.E;
  const mete = (quien, i, L, R, send) => { if (i < 0 || i >= N) return; E[quien] = (E[quien] ?? 0) + L * L + R * R; B.music.L[i] += L; B.music.R[i] += R; B.verb.L[i] += L * send; B.verb.R[i] += R * send; };
  // Guitarra barítona: dos cuerdas casi al unísono pulsadas con la yema lejos del puente, caja grave y un trémolo de amplificador muy lento. Es la voz principal
  function baritona(t, m, { vel = 1, pan = 0, dur = 4, send = 0.34, brillo = 0.4 } = {}) {
    const f0 = mtof(m), i0 = Math.round(t * SR), len = Math.round((dur + 0.6) * SR), r = rng(i0 + m * 29 + 11), fi = r() * TAU;
    const cuerda = (f, col) => { const T = SR / f - 0.5, D = Math.floor(T), fr = T - D, buf = new Float64Array(D + 2), ex = new SVF(); ex.set(760 + 2500 * brillo * (0.35 + vel), 0.6); for (let k = 0; k < 400; k++) ex.run(r() * 2 - 1); let me = 0; for (let k = 0; k < D; k++) { buf[k] = ex.run(r() * 2 - 1); me += buf[k]; } me /= D; const pt = Math.max(2, Math.floor(D * 0.23)), b0 = buf.slice(); let pk = 1e-6; for (let k = 0; k < D; k++) { buf[k] = b0[k] - me - 0.85 * (b0[(k + D - pt) % D] - me); pk = Math.max(pk, Math.abs(buf[k])); } for (let k = 0; k < D; k++) buf[k] /= pk; return { D, buf, w: 0, z: 0, a1: 0, a0: 0, g: 0.001 ** (1 / (f * col * 8.2 * (165 / f) ** 0.5)), al: (1 - fr) / (1 + fr) }; };
    const C = [cuerda(f0 * 0.9993, 1), cuerda(f0 * 1.0009, 0.86)], paso = (c) => { const x = c.buf[c.w], s = 0.5 * (x + c.z); c.z = x; const y = c.al * s + c.a0 - c.al * c.a1; c.a0 = s; c.a1 = y; c.buf[c.w] = y * c.g; c.w = (c.w + 1) % c.D; return x; };
    const c1 = new SVF(), c2 = new SVF(), lp = new SVF(); c1.set(104, 1.8); c2.set(212, 1.8); lp.set(3400, 0.6); const g = (p) => [Math.cos(((p + 1) * Math.PI) / 4), Math.sin(((p + 1) * Math.PI) / 4)], [l1, r1] = g(Math.max(-1, pan - 0.16)), [l2, r2] = g(Math.min(1, pan + 0.16));
    for (let n = 0; n < len; n++) { const a = paso(C[0]), b = paso(C[1]), u = n / SR, at = u < 0.004 ? 0.5 - 0.5 * Math.cos((Math.PI * u) / 0.004) : 1, off = u > dur ? Math.exp(-(u - dur) * 8) : 1, tr = 1 - 0.10 * Math.min(1, u * 0.8) * (1 + Math.sin(TAU * 3.4 * u + fi)), k = at * off * tr * 0.145 * vel, su = lp.run(a + 0.8 * b), cu = 0.30 * c1.run(a + b, 'bp') + 0.34 * c2.run(a + b, 'bp'); const x = (0.62 * a + 0.30 * su + cu) * k, y = (0.50 * b + 0.30 * su + cu) * k; mete('baritona', i0 + n, x * l1 + y * l2, x * r1 + y * r2, send); }
  }
  // Vidrio frotado: la fundamental y dos parciales altos con un batido lentísimo. Es el calor sobre la arena
  function vidrio(t0, t1, m, { vel = 1, pan = 0, ataque = 1.1, suelta = 2.4, send = 0.55 } = {}) {
    const f = mtof(m), i0 = Math.round(t0 * SR), len = Math.round((t1 - t0 + suelta) * SR), r = rng(i0 + m * 37 + 19), p = [r(), r(), r(), r()].map((x) => x * TAU), bp = new SVF(); bp.set(f * 2, 12); const gl = Math.cos(((pan + 1) * Math.PI) / 4), gr = Math.sin(((pan + 1) * Math.PI) / 4);
    for (let n = 0; n < len; n++) { const u = n / SR, tt = t0 + u, env = Math.sin((Math.PI / 2) * Math.min(1, u / ataque)) ** 2 * (tt > t1 ? Math.exp((-(tt - t1) / suelta) * 4.5) : 1), w = TAU * f * u; const y = Math.sin(w * 0.99955 + p[0]) + 0.85 * Math.sin(w * 1.00050 + p[1]) + 0.12 * Math.sin(w * 2.756 + p[2]) * Math.exp(-u * 0.5) + 0.05 * Math.sin(w * 5.404 + p[3]) * Math.exp(-u * 1.1), k = env * 0.042 * vel, s = 0.12 * Math.sin(u * 0.7 + p[2]); const x = (y + bp.run(r() * 2 - 1, 'bp') * 0.16) * k; mete('vidrio', i0 + n, x * gl * (1 - s), x * gr * (1 + s), send); }
  }
  return { ...J, baritona, vidrio, E };
}
