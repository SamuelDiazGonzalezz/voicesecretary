// ---------------------------------------------------------------------------
// La brida retráctil en sección (mm, eje del turbo horizontal; x hacia el compresor, r radial). Se dibuja la sección
// completa (mitad superior y su simétrica). Geometría según los esquemas del cliente: brida de 34 mm dentro de un
// casquillo deslizante de 50/55 mm, alojado en una carcasa de 60 mm; tres arandelas Belleville detrás del casquillo;
// la manguera de goma lleva un borde rígido que, al apretar la abrazadera, empuja el conjunto 5 mm hacia el compresor.
const BR = { lip: [-30, -24], seat: 26, bore: 30, sleeveIn: 25, sleeveOut: 27.5, flangeR: 29.4, throat: 17, travel: 5 };
const ALU_B = '#7E838A', ALU_B2 = '#62666C', STEEL_L = '#B9BDC2', RUBBER_B = '#202226';
function bP(o, x, r) { return [o.cx + x * o.s, o.cy - r * o.s]; }
function bPath(o, pts, close = true, sign = 1) {
  ctx.beginPath();
  pts.forEach(([x, r], i) => { const [X, Y] = bP(o, x, r * sign); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
  if (close) ctx.closePath();
}
// Pieza maciza en sección: relleno, rayado de corte y contorno, en las dos mitades.
function bSolid(o, pts, fill, { hatchA = 0.16, a = 1, stroke = 'rgba(232,233,230,0.7)', dx = 0 } = {}) {
  const P = dx ? pts.map(([x, r]) => [x + dx, r]) : pts;
  for (const sg of [1, -1]) {
    ctx.save(); ctx.globalAlpha *= a;
    bPath(o, P, true, sg); ctx.fillStyle = fill; ctx.fill();
    if (hatchA > 0) hatch(ctx, () => bPath(o, P, true, sg), 12, hatchA);
    bPath(o, P, true, sg); ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }
}

// Perfil interior de la brida (venturi de 34 mm de garganta) referido al frente del casquillo.
const VENTURI = (() => {
  const out = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; const x = -24 + u * 18; out.push([x, lerp(24.2, BR.throat, ease.out(u))]); }
  for (let i = 1; i <= 24; i++) { const u = i / 24; const x = -6 + u * 46; out.push([x, lerp(BR.throat, 24.6, ease.inOut(u))]); }
  return out;
})();

// opt: slide 0..1 (5 mm hacia el compresor), hose 0..1 (manguera montada), clamp 0..1, flow (aire legal), extra (aire por fuera),
// explode 0..1 (despiece), gauge (posición x de la punta del calibre o null), seal 0..1, spin (ángulo del compresor), stuck (holgura que queda).
function drawBrida(t, o, opt = {}) {
  const { slide = 0, hose = 1, clamp: cl = 1, flow = 0, extra = 0, explode = 0, gauge = null, seal = 0, spin = 0, a = 1, washersHL = 0, labels = 0 } = opt;
  const c = ctx;
  const d = BR.travel * clamp(slide);
  const ex = ease.inOut(clamp(explode));
  const hoseX = -lerp(0, 1, 1 - clamp(hose)) * 150 - ex * 120;   // la manguera se retira hacia la izquierda
  const sleeveX = d - ex * 40;
  const washX = d * 0.5 + ex * 40;
  c.save(); c.globalAlpha *= a; c.lineJoin = 'round';

  // --- Carcasa del compresor y tubo de entrada (fija) ---
  // Tubo de doble pared: labio delantero (asiento), pared exterior y hombro trasero.
  bSolid(o, [[-30, BR.seat], [-24, BR.seat], [-24, BR.bore], [66, BR.bore], [66, 27.4], [72, 27.4], [72, 37], [-30, 37]], ALU_B);
  // Cubierta del compresor: envolvente del rodete, difusor y voluta.
  bSolid(o, [[72, 27.4], [80, 26.2], [92, 25.6], [104, 26.6], [112, 30], [116, 44], [150, 44], [150, 74], [132, 78], [112, 74], [96, 58], [86, 40], [72, 37]], ALU_B2);
  // Voluta (sección del caracol).
  for (const sg of [1, -1]) { const [X, Y] = bP(o, 132, 58 * sg); c.fillStyle = COLOR.ink; c.beginPath(); c.arc(X, Y, 12 * o.s, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(232,233,230,0.6)'; c.lineWidth = 1.5; c.stroke(); }

  // --- Rodete del compresor (vista meridional con álabes que giran) ---
  for (const sg of [1, -1]) {
    c.save();
    bPath(o, [[84, 4], [96, 8], [108, 16], [113, 22], [113, 29], [104, 26.2], [92, 25.2], [84, 25.2]], true, sg);
    c.fillStyle = '#9EA3A9'; c.fill();
    c.clip();
    c.strokeStyle = 'rgba(11,12,14,0.55)'; c.lineWidth = 2;
    for (let k = 0; k < 7; k++) { const ph = ((spin / (Math.PI * 2) * 7 + k) % 7) / 7; const x = 84 + ph * 30; c.beginPath(); const [x0, y0] = bP(o, x, 2 * sg), [x1, y1] = bP(o, x + 6, 30 * sg); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    c.restore();
  }
  { const [X0, Y0] = bP(o, 80, 0); c.fillStyle = '#55595F'; c.fillRect(X0, Y0 - 5 * o.s, 40 * o.s, 10 * o.s); }

  // --- Arandelas Belleville (tres conos alternos) entre el casquillo y el hombro de la carcasa ---
  {
    const x0 = 54 + sleeveX, x1 = 66 + (ex * 60), L = x1 - x0 - 1;
    for (let i = 0; i < 3; i++) {
      const xa = x0 + 0.5 + (i * L) / 3, xb = xa + L / 3 - 1.2;
      const flip = i % 2 === 0;
      for (const sg of [1, -1]) {
        c.save();
        const p0 = bP(o, flip ? xa : xb, 25.6 * sg), p1 = bP(o, flip ? xb : xa, 29.6 * sg);
        c.strokeStyle = washersHL > 0 ? `rgba(215,38,45,${0.6 + 0.4 * washersHL})` : '#C9CDD2'; c.lineWidth = 1.6 * o.s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
        c.restore();
      }
    }
  }

  // --- Casquillo deslizante con la brida de 34 mm (sale hacia delante en el despiece) ---
  bSolid(o, [[-24, BR.sleeveIn], [54, BR.sleeveIn], [54, 29], [48, 29], [48, BR.sleeveOut], [-20, BR.sleeveOut], [-20, BR.flangeR], [-24, BR.flangeR]], STEEL_L, { dx: sleeveX });
  bSolid(o, [...VENTURI, [40, BR.sleeveIn], [-24, BR.sleeveIn]], COLOR.yellow, { dx: sleeveX, hatchA: 0.1, stroke: 'rgba(11,12,14,0.5)' });

  // --- Precinto de la FIA: alambre por dos orejetas de la carcasa y sello de plomo ---
  if (seal > 0) {
    c.save(); c.globalAlpha *= seal;
    const [a0, b0] = bP(o, -20, 37), [a1, b1] = bP(o, 20, 37);
    c.fillStyle = ALU_B; c.fillRect(a0 - 8, b0 - 22, 16, 22); c.fillRect(a1 - 8, b1 - 22, 16, 22);
    c.strokeStyle = '#C9CDD2'; c.lineWidth = 2; c.beginPath(); c.moveTo(a0, b0 - 12); c.quadraticCurveTo((a0 + a1) / 2, b0 - 70, a1, b1 - 12); c.stroke();
    const mx = (a0 + a1) / 2, my = b0 - 52;
    c.fillStyle = '#8C9096'; c.beginPath(); c.arc(mx, my, 16, 0, Math.PI * 2); c.fill(); c.strokeStyle = COLOR.paper; c.lineWidth = 2; c.stroke();
    c.restore();
  }

  // --- Manguera de goma (corrugada) con su borde rígido interior y la abrazadera ---
  if (hose > 0 || explode > 0) {
    const hx = hoseX + d;
    // Borde rígido segmentado (el que empuja el casquillo): dientes con huecos para el aire.
    for (let k = 0; k < 6; k++) bSolid(o, [[-118 + k * 16, 23], [-108 + k * 16, 23], [-108 + k * 16, 25.4], [-118 + k * 16, 25.4]], '#6B6F75', { dx: hx + 94, hatchA: 0, stroke: 'rgba(232,233,230,0.4)' });
    bSolid(o, [[-120, 23], [-24, 23], [-24, 23.8], [-120, 23.8]], '#6B6F75', { dx: hx, hatchA: 0, stroke: 'rgba(232,233,230,0.35)' });
    // Goma corrugada.
    const outer = []; for (let x = -170; x <= -8; x += 2) { const corr = x < -46 ? 3.2 * Math.max(0, Math.sin((x + 170) * 0.42)) : 0; outer.push([x, 43 + corr]); }
    bSolid(o, [[-170, 37], [-8, 37], ...outer.reverse()], RUBBER_B, { dx: hx, hatchA: 0.05, stroke: 'rgba(232,233,230,0.45)' });
    // Abrazadera metálica tipo «jubilee»: banda, alojamiento del tornillo y tornillo.
    const tight = clamp(cl);
    bSolid(o, [[-22, 43], [-12, 43], [-12, 45.5], [-22, 45.5]], '#C9CDD2', { dx: hx, hatchA: 0 });
    const [sx, sy] = bP(o, -17 + hx, 45.5);
    c.fillStyle = '#A9AEB4'; rr(c, sx - 7 * o.s, sy - 7 * o.s, 14 * o.s, 7 * o.s, 2); c.fill();
    c.save(); c.translate(sx, sy - 9 * o.s); c.rotate(tight * Math.PI * 6);
    c.fillStyle = '#D9D8D2'; c.beginPath(); c.arc(0, 0, 3.2 * o.s, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2A2D31'; c.lineWidth = 2; c.beginPath(); c.moveTo(-2.4 * o.s, 0); c.lineTo(2.4 * o.s, 0); c.stroke();
    c.restore();
  }

  // --- Calibre pasa / no pasa (tampón de 34 mm) que entra por la boca ---
  if (gauge != null) {
    const gx = gauge;
    for (const [x0, x1, r, col] of [[gx - 40, gx, 16.9, '#D9D8D2'], [gx - 70, gx - 40, 17.4, '#9EA3A9'], [gx - 170, gx - 70, 9, '#55595F']]) {
      const [X0, Y0] = bP(o, x0, r), [X1, Y1] = bP(o, x1, -r);
      c.fillStyle = col; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0); c.strokeStyle = 'rgba(11,12,14,0.5)'; c.lineWidth = 1.5; c.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
    }
  }

  // --- Flujos: aire legal por la garganta (azul) y aire extra por la ranura anular (rojo) ---
  if (flow > 0) {
    for (const r0 of [-12, -6, 0, 6, 12]) {
      const pts = [[-170, r0 * 1.7], [-60, r0 * 1.5], [-6 + sleeveX, r0 * 0.95], [40 + sleeveX, r0 * 1.3], [84, r0 * 1.6], [104, r0 * 1.9]];
      flowLine(poly(pts.map(([x, r]) => bP(o, x, r))), t, { color: COLOR.blue, width: 4, amount: flow, speed: 0.9, dash: [18, 16], offset: r0 * 3 });
    }
  }
  if (extra > 0 && d > 0.3) {
    for (const sg of [1, -1]) {
      const g = d / BR.travel;
      const pts = [[-150, 20.5 * sg], [-40 + d, 21.5 * sg], [-28 + d, 24.4 * sg], [-24 + d * 0.5, 26.8 * sg], [-18 + d, 28.7 * sg], [46 + d, 28.7 * sg], [60, 28.2 * sg], [76, 26 * sg], [92, 22 * sg], [104, 20 * sg]];
      flowLine(poly(pts.map(([x, r]) => bP(o, x, r))), t, { color: COLOR.red, width: 4, amount: extra * g, speed: 1.1, dash: [14, 12] });
    }
  }
  c.restore();
  return { d };
}

// Arandela Belleville en sección y en perspectiva: cono que se aplana con la carga (h: 0..1 de aplastamiento).
function drawBelleville(t, { cx, cy, R = 160, r = 70, h = 0, a = 1, tilt = 0.32, col = '#B9BDC2' } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  const H = 34 * (1 - h);
  // Perspectiva: dos elipses (borde exterior abajo, interior arriba) unidas por el cono.
  const ry = (x) => x * tilt;
  c.fillStyle = '#2A2D31';
  c.beginPath(); c.ellipse(cx, cy, R, ry(R), 0, 0, Math.PI); c.lineTo(cx - R, cy + 10); c.ellipse(cx, cy + 10, R, ry(R), 0, Math.PI, 0, true); c.closePath(); c.fill();
  const g = c.createLinearGradient(cx - R, 0, cx + R, 0);
  g.addColorStop(0, '#6E7379'); g.addColorStop(0.45, '#D9DCE0'); g.addColorStop(1, '#7A7F86');
  c.fillStyle = g;
  c.beginPath(); c.ellipse(cx, cy, R, ry(R), 0, 0, Math.PI * 2); c.ellipse(cx, cy - H, r, ry(r), 0, 0, Math.PI * 2, true); c.fill('evenodd');
  c.strokeStyle = 'rgba(11,12,14,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(cx, cy - H, r, ry(r), 0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.ellipse(cx, cy, R, ry(R), 0, 0, Math.PI * 2); c.stroke();
  c.restore();
}

// Curva fuerza–deformación de una Belleville (no lineal, casi plana cerca del aplastamiento).
const bellevilleF = (u) => { const s = u * 1.0; return clamp(1.9 * s * ((1 - s) * (1 - s / 2) + 0.55) / 1.06); };

// Tobera convergente–divergente: el número de Mach crece hasta 1 en la garganta.
function drawNozzle(t, { cx, cy, L = 900, Rin = 170, Rt = 70, a = 1, mach = 1, k = 1 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  const prof = (u) => u < 0.45 ? lerp(Rin, Rt, ease.inOut(u / 0.45)) : lerp(Rt, Rin * 0.9, ease.inOut((u - 0.45) / 0.55));
  // Relleno del fluido con el Mach (azul a ámbar en la garganta).
  const N = 120;
  for (let i = 0; i < N; i++) {
    const u = i / N, x = cx - L / 2 + u * L, r = prof(u);
    const m = mach * (u < 0.45 ? Math.pow(u / 0.45, 1.6) : 1 - 0.25 * (u - 0.45));
    const col = m >= 0.98 ? COLOR.yellow : `rgba(127,180,221,${0.25 + 0.5 * m})`;
    c.fillStyle = col; c.fillRect(x, cy - r, L / N + 1, 2 * r);
  }
  c.strokeStyle = COLOR.paper; c.lineWidth = 4;
  for (const sg of [1, -1]) { c.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N; const x = cx - L / 2 + u * L; const y = cy - sg * prof(u); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  // Partículas de aire que aceleran (espaciado ∝ velocidad).
  c.fillStyle = 'rgba(232,233,230,0.85)';
  for (let lane = -2; lane <= 2; lane++) {
    let u = ((t * 0.12 * k) % 0.06);
    while (u < 1) {
      const x = cx - L / 2 + u * L, r = prof(u) * (lane / 2.6);
      c.beginPath(); c.arc(x, cy - r, 3.5, 0, Math.PI * 2); c.fill();
      const v = u < 0.45 ? 0.3 + 0.7 * (u / 0.45) : 1;
      u += 0.03 * v + 0.012;
    }
  }
  c.restore();
  return { throatX: cx - L / 2 + 0.45 * L };
}
