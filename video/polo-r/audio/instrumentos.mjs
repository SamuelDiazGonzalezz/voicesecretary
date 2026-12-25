// Instrumentos propios de esta pieza, construidos sobre el estudio de la serie (musica/synth.mjs). Síntesis pura y determinista, sin muestras.
export function instrumentos(S) {
  const { SR, N, B, mtof, rng, SVF, polyblep } = S; const TAU = 2 * Math.PI; const E = {}; let quien = ''; // E: energía de cada instrumento, para equilibrar la orquesta con números
  const put = (b, i, x, pan, send) => { E[quien] = (E[quien] ?? 0) + x * x; S.put(b, i, x, pan, send); };

  // Marimba grave: láminas de madera (modos 1 : 3,93 : 9,2) con maza blanda y resonador. Es la voz del encendido.
  function marimba(t, m, { vel = 1, pan = 0, send = 0.30 } = {}) {
    quien = 'marimba'; const f = mtof(m), i0 = Math.round(t * SR), d0 = 2.6 * (f / 220) ** 0.55, len = Math.round(Math.min(2.6, 5.2 / d0) * SR), r = rng(i0 + m * 7 + 1), lp = new SVF(); lp.set(420 + 260 * vel, 0.6);
    const mod = [[1, 1, d0], [3.93, 0.27 * (0.5 + 0.5 * vel), d0 * 3.6], [9.2, 0.07 * vel, d0 * 9]].filter((q) => f * q[0] < SR * 0.42);
    for (let n = 0; n < len; n++) { const u = n / SR, at = u < 0.004 ? 0.5 - 0.5 * Math.cos((Math.PI * u) / 0.004) : 1; let y = 0; for (const [k, a, d] of mod) y += Math.sin(TAU * f * k * u) * a * Math.exp(-u * d); y += lp.run(r() * 2 - 1) * 0.55 * Math.exp(-u * 95); put(B.music, i0 + n, y * at * 0.20 * vel, pan, send); }
  }

  // Piano de fieltro: ataque redondeado, armónicos altos muy caídos, tres cuerdas casi al unísono y el apagador al soltar.
  function fieltro(t, m, { vel = 1, dur = 3, pan = 0, send = 0.34 } = {}) {
    quien = 'fieltro'; const f = mtof(m), i0 = Math.round(t * SR), len = Math.round(Math.min(dur + 1.1, 9) * SR), r = rng(i0 + m * 13 + 5), lp = new SVF(); lp.set(900, 0.6); const Bk = 0.00032; const P = [];
    for (let k = 1; k <= 9; k++) { const fk = f * k * Math.sqrt(1 + Bk * k * k); if (fk > 7000) break; const a = Math.exp(-(0.58 - 0.16 * vel) * (k - 1)) * (k === 1 ? 1 : 0.85); const d = 0.34 + 0.26 * k * (f / 260) ** 0.55; P.push([TAU * fk, a * 0.62, d, k * 0.7], [TAU * fk * 1.00035, a * 0.38, d * 0.62, k * 1.3]); }
    for (let n = 0; n < len; n++) { const u = n / SR, at = u < 0.009 ? Math.sin((Math.PI * u) / 0.018) ** 2 : 1, off = u > dur ? Math.exp(-(u - dur) * 6) : 1; let y = 0; for (const [w, a, d, p] of P) y += Math.sin(w * u + p) * a * Math.exp(-u * d); const golpe = lp.run(r() * 2 - 1) * Math.exp(-u * 60) * 0.10; put(B.music, i0 + n, (y * 0.17 * off + golpe * 0.5) * at * vel, pan, send); }
  }

  // Sección de cuerda: seis arcos por nota con afinación y vibrato propios, filtros separados por canal, roce del arco y cuerpo de madera.
  function cuerda(t0, t1, notas, { vel = 1, ataque = 1.2, suelta = 1.8, brillo = 1500, ancho = 0.7, send = 0.5 } = {}) {
    const i0 = Math.round(t0 * SR), len = Math.round((t1 - t0 + suelta) * SR);
    notas.forEach((m, k) => {
      const r = rng(i0 + m * 31 + 7), vs = Array.from({ length: 6 }, (_, j) => ({ f: mtof(m + (r() - 0.5) * 0.26), p: r(), a: ((j / 5 - 0.5) * 2 * ancho + 1) * (Math.PI / 4), vr: 4.7 + r() * 1.1, vp: r() * TAU, vd: 0.0022 + r() * 0.0016 }));
      const F = [new SVF(), new SVF(), new SVF(), new SVF()], C = [new SVF(), new SVF()], roce = new SVF(); roce.set(1900, 0.8); C[0].set(290, 1.6); C[1].set(300, 1.6);
      for (let n = 0; n < len; n++) { const u = n / SR, tt = t0 + u; const env = (1 - Math.exp(-u / (ataque / 3))) * (tt > t1 ? Math.exp((-(tt - t1) / suelta) * 4) : 1); if (n % 64 === 0) { const c = brillo * (0.55 + 0.45 * env); F[0].set(c, 0.55); F[1].set(c, 0.55); F[2].set(c * 1.5, 0.6); F[3].set(c * 1.5, 0.6); } const on = Math.min(1, Math.max(0, u - 0.5) * 1.4); let l = 0, d = 0;
        for (const v of vs) { const w = (v.f * (1 + v.vd * on * Math.sin(TAU * v.vr * u + v.vp))) / SR; v.p = (v.p + w) % 1; const x = 2 * v.p - 1 - polyblep(v.p, w); l += x * Math.cos(v.a); d += x * Math.sin(v.a); }
        const ru = roce.run(r() * 2 - 1, 'bp') * 0.10; let yl = F[2].run(F[0].run(l + ru)), yr = F[3].run(F[1].run(d + ru)); yl += 0.35 * C[0].run(yl, 'bp'); yr += 0.35 * C[1].run(yr, 'bp'); const g = env * 0.027 * vel; yl *= g; yr *= g; const i = i0 + n; if (i >= 0 && i < N) { E.cuerda = (E.cuerda ?? 0) + yl * yl + yr * yr; B.music.L[i] += yl; B.music.R[i] += yr; B.verb.L[i] += yl * send; B.verb.R[i] += yr * send; } }
    });
  }

  // Contrabajo: fundamental limpia con un segundo y tercer armónico; entra y sale sin golpe.
  function bajo(t0, dur, m, { vel = 1, ataque = 0.22, suelta = 0.6 } = {}) {
    quien = 'bajo'; const f = mtof(m), i0 = Math.round(t0 * SR), len = Math.round((dur + suelta) * SR);
    for (let n = 0; n < len; n++) { const u = n / SR, env = Math.min(1, u / ataque) ** 1.5 * (u > dur ? Math.exp((-(u - dur) / suelta) * 4) : 1) * (0.72 + 0.28 * Math.exp(-u * 0.8)); const w = TAU * f * u; put(B.bass, i0 + n, (Math.sin(w) + 0.30 * Math.sin(2 * w + 0.4) + 0.10 * Math.sin(3 * w + 1.1)) * env * 0.30 * vel, 0, 0.04); }
  }

  // Aire: colchón de senos con batido lento y un soplo muy filtrado.
  function aire(t0, t1, notas, { vel = 1, ataque = 2.4, suelta = 3, soplo = 0.1 } = {}) {
    quien = 'aire'; const i0 = Math.round(t0 * SR), len = Math.round((t1 - t0 + suelta) * SR);
    notas.forEach((m, k) => { const f = mtof(m), r = rng(i0 + m * 17 + 3), b1 = new SVF(), b2 = new SVF(), p = [r() * TAU, r() * TAU, r() * TAU, r() * TAU], pan = (k / Math.max(1, notas.length - 1) - 0.5) * 1.1; b1.set(f, 14); b2.set(f * 2, 16);
      for (let n = 0; n < len; n++) { const u = n / SR, tt = t0 + u, env = Math.min(1, u / ataque) ** 1.4 * (tt > t1 ? Math.exp((-(tt - t1) / suelta) * 4) : 1); const w = TAU * f * u; const y = Math.sin(w * 0.9988 + p[0]) + Math.sin(w * 1.0011 + p[1]) + 0.28 * Math.sin(2 * w * 1.0006 + p[2]) + 0.10 * Math.sin(3 * w + p[3]); const nz = r() * 2 - 1; put(B.music, i0 + n, (y * 0.030 + soplo * (b1.run(nz, 'bp') * 0.10 + b2.run(nz, 'bp') * 0.05)) * env * vel, pan + 0.12 * Math.sin(u * 0.31 + k), 0.42); }
    });
  }
  return { marimba, fieltro, cuerda, bajo, aire, E };
}
