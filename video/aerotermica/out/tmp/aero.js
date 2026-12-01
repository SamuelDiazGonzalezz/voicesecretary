
// ---------------------------------------------------------------------------
// Componentes del documental aerotérmico. Interiores del coche en milímetros (mismo sistema que car.js).

const HOTC = COLOR.fire, COLD = COLOR.blue;
const CARBON = '#2B2E33';

// Caja redondeada en mm.
function mmBox(o, x0, y0, x1, y1, { fill = COLOR.ink2, stroke = COLOR.line, r = 30, lw = 2.5, hatchA = 0.1, alpha = 1 } = {}) {
  const c = ctx, { X, Y } = carT(o);
  if (alpha <= 0) return;
  c.save(); c.globalAlpha *= alpha;
  const shape = () => { c.beginPath(); c.roundRect(X(x0), Y(y1), (x1 - x0) * o.s, (y1 - y0) * o.s, r * o.s); };
  shape(); c.fillStyle = fill; c.fill();
  if (hatchA > 0) hatch(c, shape, 14, hatchA);
  shape(); c.strokeStyle = stroke; c.lineWidth = lw; c.stroke();
  c.restore();
}
// Rótulo anclado a un punto en mm.
function mmPin(t, o, x, y, dx, dy, str, t0, color = COLOR.paper) {
  const { X, Y } = carT(o);
  pin(t, X(x), Y(y), X(x) + dx, Y(y) + dy, str, t0, color);
}

// Radiador: panal de tubos planos y aletas, girado `ang` (rad) desde la vertical; la parte alta se tumba hacia atrás.
// pivot: borde inferior (mm). heat: temperatura del refrigerante (0 frío, 1 caliente). hole: perforación (0..1).
function radiatorGeom(pivot, L, th, ang) {
  const u = [-Math.sin(ang), Math.cos(ang)], n = [Math.cos(ang), Math.sin(ang)];
  const P = (a, b) => [pivot[0] + u[0] * a + n[0] * b, pivot[1] + u[1] * a + n[1] * b];
  return { u, n, P, L, th };
}
function drawCoreMM(t, o, { pivot, L = 480, th = 60, ang = 0, heat = 0.6, hole = 0, appear = 1, flow = 0, tubes = 14, color = null } = {}) {
  if (appear <= 0) return;
  const c = ctx, { X, Y } = carT(o);
  const G = radiatorGeom(pivot, L, th, ang);
  const S = (a, b) => { const p = G.P(a, b); return [X(p[0]), Y(p[1])]; };
  c.save(); c.globalAlpha *= appear;
  const quadP = (a0, a1, b0, b1) => { c.beginPath(); c.moveTo(...S(a0, b0)); c.lineTo(...S(a1, b0)); c.lineTo(...S(a1, b1)); c.lineTo(...S(a0, b1)); c.closePath(); };
  // Depósitos (cajas de agua) arriba y abajo.
  quadP(-36, 0, -8, th + 8); c.fillStyle = '#3A3D42'; c.fill();
  quadP(L, L + 36, -8, th + 8); c.fillStyle = '#3A3D42'; c.fill();
  // Núcleo: aletas (fondo) y tubos.
  quadP(0, L, 0, th); c.fillStyle = color ?? '#55595F'; c.fill();
  for (let k = 0; k < tubes; k++) {
    const a = (k + 0.5) / tubes * L;
    const local = clamp(heat * (1 - 0.55 * flow * (1 - k / tubes)));
    quadP(a - L / tubes * 0.18, a + L / tubes * 0.18, 0, th);
    c.fillStyle = heatCol(0.18 + 0.7 * local, 1); c.fill();
  }
  // Aletas onduladas entre tubos.
  c.strokeStyle = 'rgba(232,233,230,0.35)'; c.lineWidth = Math.max(1, 1.2 * o.s / 0.4);
  for (let k = 0; k < tubes; k++) {
    const a0 = k / tubes * L + L / tubes * 0.2, a1 = (k + 1) / tubes * L - L / tubes * 0.2;
    c.beginPath();
    for (let j = 0; j <= 10; j++) { const b = th * j / 10; const a = lerp(a0, a1, j % 2); const p = S(a, b); j ? c.lineTo(...p) : c.moveTo(...p); }
    c.stroke();
  }
  quadP(-36, L + 36, -8, th + 8); c.strokeStyle = COLOR.line; c.lineWidth = 2.5; c.stroke();
  // Perforación: agujero desgarrado y fuga de refrigerante.
  if (hole > 0) {
    const [hx, hy] = S(L * 0.62, th / 2);
    const R = rng(9);
    c.beginPath();
    for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI * 2; const r = (16 + R() * 12) * o.s / 0.6 * ease.outExpo(clamp(hole * 3)); k ? c.lineTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r) : c.moveTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r); }
    c.closePath(); c.fillStyle = '#060708'; c.fill(); c.strokeStyle = COLOR.red; c.lineWidth = 3; c.stroke();
  }
  c.restore();
  return G;
}
// Fuga de refrigerante: gotas que caen desde (x, y) en pantalla.
function drips(t, t0, x, y, k = 1, seed = 4, color = COLOR.blue) {
  if (t < t0 || k <= 0) return;
  const R = rng(seed);
  ctx.save(); ctx.fillStyle = color;
  for (let i = 0; i < 26; i++) {
    const ph = R(), sp = 0.6 + R() * 0.6, dx = (R() - 0.5) * 50;
    const u = ((t - t0) * sp + ph) % 1;
    if (t - t0 < ph / sp) continue;
    ctx.globalAlpha = k * (1 - u) * 0.9;
    ctx.beginPath(); ctx.ellipse(x + dx * u + (R() - 0.5) * 8, y + u * u * 240, 4, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// Piedra con forma irregular (con semilla).
function drawStone(x, y, r, rot = 0, seed = 2, col = '#8C8578') {
  const R = rng(seed), c = ctx;
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath();
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; const rr_ = r * (0.72 + R() * 0.4); k ? c.lineTo(Math.cos(a) * rr_, Math.sin(a) * rr_) : c.moveTo(Math.cos(a) * rr_, Math.sin(a) * rr_); }
  c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(11,12,14,0.6)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.arc(-r * 0.25, -r * 0.25, r * 0.3, 0, Math.PI * 2); c.fill();
  c.restore();
}

// Interior del coche en rayos X. f: qué piezas y con qué opacidad. hl: pieza resaltada.
const PARTS = {
  engine: [700, 300, 1380, 740], head: [760, 740, 1330, 820], gearbox: [380, 250, 690, 520],
  hybrid: [-1880, 520, -1450, 870], inverter: [-1430, 560, -1200, 720], diff: [XR, WR, 120],
  seat: [[-120, 300], [420, 300], [440, 360], [40, 380], [-40, 950], [-120, 960], [-170, 560]],
};
function drawInternals(t, o, f = {}) {
  const c = ctx, { X, Y } = carT(o);
  const A = (k) => f[k] ?? 0;
  const hl = (k) => (f.hl === k ? COLOR.yellow : COLOR.line);
  // Habitáculo: asiento y jaula.
  if (A('cabin') > 0) {
    c.save(); c.globalAlpha *= A('cabin');
    strokeMM(c, o, [[860, 240], [700, 900], [180, 1240], [-1080, 1240], [-1300, 240]], 5 * o.s / 0.4, 'rgba(232,233,230,0.22)');
    fillMM(c, o, PARTS.seat, 'rgba(232,233,230,0.08)'); strokeMM(c, o, PARTS.seat, 2, 'rgba(232,233,230,0.4)', true);
    c.restore();
  }
  if (A('engine') > 0) {
    mmBox(o, ...PARTS.engine, { alpha: A('engine'), stroke: hl('engine'), fill: f.engineHot ? heatCol(0.2 + 0.5 * f.engineHot) : COLOR.ink2 });
    mmBox(o, ...PARTS.head, { alpha: A('engine'), stroke: hl('engine'), r: 20 });
    // Turbo y colector.
    c.save(); c.globalAlpha *= A('engine');
    c.beginPath(); c.arc(X(560), Y(600), 70 * o.s, 0, Math.PI * 2); c.fillStyle = '#3A3D42'; c.fill(); c.strokeStyle = hl('engine'); c.lineWidth = 2.5; c.stroke();
    c.restore();
  }
  if (A('gearbox') > 0) mmBox(o, ...PARTS.gearbox, { alpha: A('gearbox'), stroke: hl('gearbox'), r: 40 });
  if (A('hybrid') > 0) {
    const [x0, y0, x1, y1] = PARTS.hybrid;
    mmBox(o, x0, y0, x1, y1, { alpha: A('hybrid'), stroke: hl('hybrid'), fill: f.hybridHeat != null ? heatCol(0.15 + 0.7 * f.hybridHeat) : '#1E2A33', hatchA: 0.06 });
    // Celdas.
    c.save(); c.globalAlpha *= A('hybrid') * 0.6; c.strokeStyle = 'rgba(232,233,230,0.35)'; c.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(X(lerp(x0, x1, i / 6)), Y(y0 + 30)); c.lineTo(X(lerp(x0, x1, i / 6)), Y(y1 - 30)); c.stroke(); }
    c.restore();
  }
  if (A('inverter') > 0) mmBox(o, ...PARTS.inverter, { alpha: A('inverter'), stroke: hl('inverter'), r: 18, fill: f.invHeat != null ? heatCol(0.15 + 0.7 * f.invHeat) : COLOR.ink2 });
  if (A('diff') > 0) {
    const [x, y, r] = PARTS.diff;
    c.save(); c.globalAlpha *= A('diff');
    c.beginPath(); c.arc(X(x), Y(y), r * o.s, 0, Math.PI * 2); c.fillStyle = f.diffHeat != null ? heatCol(0.15 + 0.75 * f.diffHeat) : '#3A3D42'; c.fill();
    c.strokeStyle = hl('diff'); c.lineWidth = 3; c.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + (o.wheelRot ?? 0); c.beginPath(); c.moveTo(X(x) + Math.cos(a) * r * o.s * 0.7, Y(y) + Math.sin(a) * r * o.s * 0.7); c.lineTo(X(x) + Math.cos(a) * r * o.s, Y(y) + Math.sin(a) * r * o.s); c.stroke(); }
    c.restore();
  }
}

// Conducto (tubo grueso con trama de carbono) a lo largo de una polilínea en mm.
function drawDuct(t, o, pts, { width = 90, p = 1, appear = 1, flow = 0, flowColor = COLD, hot = null, speed = 1 } = {}) {
  if (appear <= 0 || p <= 0) return;
  const c = ctx, { X, Y } = carT(o);
  const P = poly(pts.map(([x, y]) => [X(x), Y(y)]));
  c.save(); c.globalAlpha *= appear; c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = 'rgba(232,233,230,0.55)'; c.lineWidth = width * o.s + 5; trace(c, P, p);
  c.strokeStyle = CARBON; c.lineWidth = width * o.s; trace(c, P, p);
  c.strokeStyle = 'rgba(232,233,230,0.08)'; c.lineWidth = width * o.s; c.setLineDash([6, 6]); trace(c, P, p); c.setLineDash([]);
  c.restore();
  if (flow > 0) {
    const n = Math.max(2, Math.round(P.pts.length * p));
    c.save(); c.globalAlpha *= appear * flow; c.lineCap = 'round';
    const g = hot ? c.createLinearGradient(P.pts[0][0], P.pts[0][1], P.pts.at(-1)[0], P.pts.at(-1)[1]) : null;
    if (g) { g.addColorStop(0, flowColor); g.addColorStop(1, hot); }
    c.strokeStyle = g ?? flowColor; c.lineWidth = Math.max(3, width * o.s * 0.32); c.setLineDash([14, 18]); c.lineDashOffset = -t * 200 * speed;
    c.beginPath(); c.moveTo(...P.pts[0]); for (let i = 1; i < n; i++) c.lineTo(...P.pts[i]); c.stroke();
    c.restore();
  }
}
// Densifica una polilínea en mm con curvas suaves.
const smoothMM = (pts, steps = 10) => catmull(pts, false, steps);

// Flecha de flujo en mm: trazo con guiones que avanzan y punta.
function flowMM(t, o, pts, { color = COLD, width = 8, p = 1, speed = 1, appear = 1, head = true, dash = [20, 18] } = {}) {
  if (appear <= 0 || p <= 0) return;
  const { X, Y } = carT(o);
  const P = poly(smoothMM(pts).map(([x, y]) => [X(x), Y(y)]));
  const c = ctx;
  c.save(); c.globalAlpha *= appear; c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
  c.setLineDash(dash); c.lineDashOffset = -t * 220 * speed; trace(c, P, p); c.restore();
  if (head && p > 0.05) { const [hx, hy, a] = pointAt(P, p); c.save(); c.globalAlpha *= appear; arrowHead(hx, hy, a, width * 2.6, color); c.restore(); }
}

// ---------------------------------------------------------------------------
// Termómetro vertical con umbral.
function thermo(t, x, y, h, v, appear, name, { thr = 0.8, color = null, valueStr = null, w = 46 } = {}) {
  if (appear <= 0) return;
  const c = ctx;
  c.save(); c.globalAlpha *= appear;
  rr(c, x - w / 2, y - h, w, h, w / 2); c.fillStyle = 'rgba(232,233,230,0.1)'; c.fill(); c.strokeStyle = 'rgba(232,233,230,0.5)'; c.lineWidth = 2; c.stroke();
  const vh = h * clamp(v);
  c.save(); rr(c, x - w / 2, y - h, w, h, w / 2); c.clip();
  c.fillStyle = color ?? heatCol(0.25 + 0.7 * clamp(v)); c.fillRect(x - w / 2, y - vh, w, vh); c.restore();
  // Umbral.
  c.strokeStyle = COLOR.red; c.lineWidth = 3; c.setLineDash([8, 6]);
  c.beginPath(); c.moveTo(x - w / 2 - 22, y - h * thr); c.lineTo(x + w / 2 + 22, y - h * thr); c.stroke();
  c.restore();
  label(ctx, name, x, y + 52, DIM, appear, { size: 22, spacing: 6, weight: 700, align: 'center' });
  if (valueStr) label(ctx, valueStr, x, y - h - 26, v > thr ? COLOR.red : COLOR.paper, appear, { size: 30, spacing: 2, weight: 800, align: 'center' });
}

// Ondas de calor que suben (bruma térmica) entre x0 y x1 desde y.
function heatHaze(t, x0, x1, y, h, k = 1, seed = 3) {
  if (k <= 0) return;
  const R = rng(seed), c = ctx;
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = lerp(x0, x1, (i + 0.5) / 9) + (R() - 0.5) * 30;
    const ph = R() * 10, sp = 0.5 + R() * 0.4;
    const u = (t * sp + ph) % 1;
    c.globalAlpha = k * Math.sin(Math.PI * u) * 0.75;
    c.strokeStyle = i % 3 === 0 ? COLOR.red : HOTC; c.lineWidth = 4;
    c.beginPath();
    for (let j = 0; j <= 24; j++) { const yy = y - u * h * 0.5 - j / 24 * h * 0.5; const xx = x + Math.sin(j * 0.6 + t * 4 + ph) * 12 * (j / 24); j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
    c.stroke();
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Tubo de Venturi con manómetros: la presión cae en la garganta, la velocidad sube.
function drawVenturi(t, { cx, cy, w = 1100, h = 300, throat = 0.42, appear = 1, flow = 1, gauges = 1 } = {}) {
  if (appear <= 0) return;
  const c = ctx;
  const half = (u) => { const g = Math.exp(-Math.pow((u - 0.5) / 0.16, 2)); return h / 2 * (1 - (1 - throat) * g); };
  c.save(); c.globalAlpha *= appear;
  // Paredes.
  for (const sgn of [-1, 1]) {
    c.beginPath();
    for (let i = 0; i <= 80; i++) { const u = i / 80; const x = cx - w / 2 + u * w, y = cy + sgn * half(u); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.lineTo(cx + w / 2, cy + sgn * (h / 2 + 60)); c.lineTo(cx - w / 2, cy + sgn * (h / 2 + 60)); c.closePath();
    c.fillStyle = COLOR.ink2; c.fill(); hatch(c, () => { c.beginPath(); for (let i = 0; i <= 80; i++) { const u = i / 80; const x = cx - w / 2 + u * w, y = cy + sgn * half(u); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.lineTo(cx + w / 2, cy + sgn * (h / 2 + 60)); c.lineTo(cx - w / 2, cy + sgn * (h / 2 + 60)); c.closePath(); }, 14, 0.14);
    c.strokeStyle = COLOR.line; c.lineWidth = 3;
    c.beginPath(); for (let i = 0; i <= 80; i++) { const u = i / 80; const x = cx - w / 2 + u * w, y = cy + sgn * half(u); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  }
  // Líneas de corriente: más juntas (y más rápidas) en la garganta.
  for (let k = -2; k <= 2; k++) {
    const f = k / 2.6;
    c.save(); c.globalAlpha *= flow; c.strokeStyle = COLD; c.lineWidth = 3; c.setLineDash([22, 20]);
    c.beginPath();
    for (let i = 0; i <= 80; i++) { const u = i / 80; const x = cx - w / 2 + u * w, y = cy + f * half(u) * 0.92; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    // Avance proporcional a la velocidad local: se aproxima con un desfase en función del tiempo.
    c.lineDashOffset = -t * 260; c.stroke(); c.restore();
  }
  // Partículas que aceleran en la garganta (velocidad ∝ 1/sección).
  const R = rng(12);
  for (let i = 0; i < 18; i++) {
    const lane = (R() - 0.5) * 1.6, ph = R();
    // Tiempo de tránsito integrado: u avanza más deprisa donde la sección es menor.
    let u = ((t * 0.32 + ph) % 1);
    const warp = (uu) => uu + 0.08 * Math.sin((uu - 0.5) * Math.PI * 2) * -1;
    u = clamp(warp(u));
    const x = cx - w / 2 + u * w, y = cy + lane * half(u) * 0.5;
    const sp = (h / 2) / half(u);
    c.save(); c.globalAlpha *= flow * 0.9; c.strokeStyle = COLD; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 14 * sp * sp, y); c.lineTo(x, y); c.stroke(); c.restore();
  }
  c.restore();
  // Manómetros: tubos en U con la columna según la presión local.
  if (gauges > 0) {
    [[0.15, 0.8], [0.5, 0.25], [0.85, 0.72]].forEach(([u, pr], i) => {
      const x = cx - w / 2 + u * w, yTop = cy - half(u);
      const a = ease.out(clamp(gauges * 3 - i * 0.5));
      if (a <= 0) return;
      c.save(); c.globalAlpha *= appear * a;
      c.strokeStyle = 'rgba(232,233,230,0.6)'; c.lineWidth = 2;
      c.strokeRect(x - 16, yTop - 300, 32, 300 - 4);
      const col = 240 * pr * ease.inOut(clamp(gauges * 1.4 - 0.2));
      c.fillStyle = i === 1 ? COLD : HOTC; c.fillRect(x - 12, yTop - 4 - col, 24, col);
      c.restore();
      label(ctx, i === 1 ? 'BAJA PRESIÓN' : 'PRESIÓN', x, yTop - 330, i === 1 ? COLD : DIM, a, { size: 20, spacing: 5, weight: 800, align: 'center' });
    });
  }
}

// Sección del capó con lamas extractoras: el aire exterior rápido pasa por encima y succiona el caliente.
function drawLouvreSection(t, { cx, cy, w = 1400, appear = 1, outer = 1, suction = 0, n = 5, hot = 1, press = 0 } = {}) {
  if (appear <= 0) return;
  const c = ctx;
  const x0 = cx - w / 2;
  c.save(); c.globalAlpha *= appear;
  // Bajo el capó: aire caliente (zona de presión).
  if (press > 0) { c.fillStyle = `rgba(238,122,30,${0.18 * press})`; c.fillRect(x0, cy + 18, w, 300); }
  // Piel del capó con aberturas y lamas inclinadas.
  const slotW = 70, gap = (w - 400) / n;
  c.fillStyle = '#9EA3A9';
  let xp = x0;
  for (let k = 0; k < n; k++) {
    const xs = x0 + 200 + k * gap;
    c.fillRect(xp, cy, xs - xp, 18);
    // Lama: placa inclinada que protege la abertura (borde de salida levantado).
    c.save(); c.translate(xs + slotW, cy); c.rotate(-0.42); c.fillRect(-slotW - 26, -6, slotW + 26, 12); c.restore();
    xp = xs + slotW;
  }
  c.fillRect(xp, cy, x0 + w - xp, 18);
  c.restore();
  // Aire exterior: corriente rápida y limpia por encima.
  if (outer > 0) for (let k = 0; k < 5; k++) {
    c.save(); c.globalAlpha *= appear * outer * (1 - k * 0.12); c.strokeStyle = COLD; c.lineWidth = 3.5; c.setLineDash([30, 22]); c.lineDashOffset = t * 420; // de derecha a izquierda (el coche avanza hacia la derecha)
    const yy = cy - 40 - k * 46;
    c.beginPath(); for (let i = 0; i <= 60; i++) { const x = x0 + w - i / 60 * w; const bump = Math.sin(i / 60 * Math.PI * n) * 3; i ? c.lineTo(x, yy + bump) : c.moveTo(x, yy + bump); } c.stroke(); c.restore();
  }
  // Aire caliente succionado a través de cada abertura y arrastrado por la corriente exterior.
  if (suction > 0) for (let k = 0; k < n; k++) {
    const xs = x0 + 200 + k * gap + slotW / 2;
    for (let j = 0; j < 3; j++) {
      const ph = (j / 3 + k * 0.17) % 1;
      const u = (t * 0.9 * (0.6 + 0.6 * suction) + ph) % 1;
      const pts = [];
      for (let i = 0; i <= 20; i++) { const v = i / 20 * u; pts.push([xs + 8 - v * v * 260, cy + 120 - v * 210]); }
      c.save(); c.globalAlpha *= appear * suction * Math.sin(Math.PI * u); c.strokeStyle = hot ? HOTC : COLD; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); c.restore();
    }
  }
}

// ---------------------------------------------------------------------------
// Disco ventilado visto de frente con la cara exterior recortada: aletas curvas y aire centrífugo.
function drawVanedDisc(t, { cx, cy, R = 320, rot = 0, heat = 0.6, cutaway = 1, flow = 0, appear = 1, vanes = 36 } = {}) {
  if (appear <= 0) return;
  const c = ctx, ri = R * 0.58;
  c.save(); c.globalAlpha *= appear; c.translate(cx, cy);
  // Cara interior (fondo del canal).
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.arc(0, 0, ri, 0, Math.PI * 2, true); c.fillStyle = heatCol(heat * 0.85); c.fill();
  // Aletas curvas.
  c.strokeStyle = '#2A2D32'; c.lineWidth = R * 0.035; c.lineCap = 'round';
  for (let k = 0; k < vanes; k++) {
    const a0 = rot + k / vanes * Math.PI * 2;
    c.beginPath();
    for (let j = 0; j <= 10; j++) { const r = lerp(ri + 6, R - 6, j / 10); const a = a0 + (j / 10) * 0.45; j ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.stroke();
  }
  // Cara exterior: tapa todo salvo el sector recortado.
  const cut0 = -Math.PI * 0.95, cut1 = -Math.PI * 0.95 + Math.PI * 0.9 * cutaway;
  c.beginPath(); c.arc(0, 0, R, cut1, cut0 + Math.PI * 2); c.arc(0, 0, ri, cut0 + Math.PI * 2, cut1, true); c.closePath();
  const g = c.createRadialGradient(0, 0, ri, 0, 0, R); g.addColorStop(0, heatCol(heat * 0.8)); g.addColorStop(0.6, heatCol(heat)); g.addColorStop(1, heatCol(heat * 0.9));
  c.fillStyle = g; c.fill();
  // Ranuras de la cara.
  c.save(); c.clip(); c.strokeStyle = 'rgba(11,12,14,0.45)'; c.lineWidth = 3;
  for (let k = 0; k < 18; k++) { const a = rot * 1 + k / 18 * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * (ri + 20), Math.sin(a) * (ri + 20)); c.lineTo(Math.cos(a + 0.22) * (R - 20), Math.sin(a + 0.22) * (R - 20)); c.stroke(); }
  c.restore();
  c.strokeStyle = 'rgba(232,233,230,0.55)'; c.lineWidth = 2;
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(0, 0, ri, 0, Math.PI * 2); c.stroke();
  // Campana y buje.
  c.beginPath(); c.arc(0, 0, ri - 4, 0, Math.PI * 2); c.fillStyle = '#3A3D42'; c.fill();
  c.beginPath(); c.arc(0, 0, ri * 0.55, 0, Math.PI * 2); c.fillStyle = '#16181C'; c.fill(); c.strokeStyle = 'rgba(232,233,230,0.4)'; c.stroke();
  for (let k = 0; k < 5; k++) { const a = rot + k / 5 * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * ri * 0.78, Math.sin(a) * ri * 0.78, R * 0.03, 0, Math.PI * 2); c.fillStyle = '#9EA3A9'; c.fill(); }
  // Aire: entra frío por el centro y sale disparado por las aletas, calentándose.
  if (flow > 0) {
    const Rn = rng(31);
    for (let i = 0; i < 40; i++) {
      const ph = Rn(), a0 = Rn() * Math.PI * 2;
      const u = (t * 0.7 + ph) % 1;
      const r = lerp(ri * 0.35, R * 1.25, u);
      const a = a0 + rot + u * 0.55;
      const inCut = true;
      if (!inCut) continue;
      const tail = 0.08;
      c.save(); c.globalAlpha *= flow * Math.sin(Math.PI * u);
      c.strokeStyle = u < 0.45 ? COLD : heatCol(0.5 + 0.5 * u); c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath();
      for (let j = 0; j <= 6; j++) { const uu = u - tail * (j / 6); const rr_ = lerp(ri * 0.35, R * 1.25, uu); const aa = a0 + rot + uu * 0.55; j ? c.lineTo(Math.cos(aa) * rr_, Math.sin(aa) * rr_) : c.moveTo(Math.cos(aa) * rr_, Math.sin(aa) * rr_); }
      c.stroke(); c.restore();
    }
  }
  c.restore();
}

// Vista en planta del morro: tomas del paragolpes, conductos hasta los cubos y ruedas delanteras.
function drawPlanNose(t, { cx, cy, s = 1, appear = 1, ducts = 0, flow = 0, heat = 0.7, rot = 0 } = {}) {
  if (appear <= 0) return;
  const c = ctx;
  c.save(); c.globalAlpha *= appear; c.translate(cx, cy); c.scale(s, s);
  // Ruedas delanteras (vistas desde arriba), con la banda que corre, discos y pinzas.
  for (const sg of [-1, 1]) {
    c.save(); c.beginPath(); c.roundRect(sg * 860 - 120, -40, 240, 680, 40); c.clip();
    c.fillStyle = RUBBER; c.fillRect(sg * 860 - 120, -40, 240, 680);
    c.fillStyle = 'rgba(232,233,230,0.1)';
    for (let k = 0; k < 14; k++) c.fillRect(sg * 860 - 120, -40 + ((k * 50 + t * 300 * rot) % 700), 240, 8);
    c.restore();
    c.fillStyle = heatCol(heat); c.fillRect(sg * 700 - 16, 30, 32, 560);
    c.fillStyle = COLOR.red; c.beginPath(); c.roundRect(sg * 700 - 38, 70, 76, 170, 12); c.fill();
  }
  // Carrocería translúcida: paragolpes, aletas ensanchadas, capó y parabrisas.
  const half = [[0, -650], [380, -636], [690, -585], [850, -500], [925, -340], [950, -140], [1010, -60], [1025, 300], [1010, 600], [950, 690], [935, 800]];
  const P = poly(catmull(half, false, 8));
  const outline = () => { c.beginPath(); P.pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); [...P.pts].reverse().forEach((p) => c.lineTo(-p[0], p[1])); c.closePath(); };
  outline(); c.fillStyle = 'rgba(28,31,36,0.55)'; c.fill();
  c.lineWidth = 3 / s; c.strokeStyle = COLOR.line; c.lineJoin = 'round'; outline(); c.stroke();
  c.strokeStyle = 'rgba(232,233,230,0.3)'; c.lineWidth = 2 / s;
  c.beginPath(); c.moveTo(-760, 560); c.quadraticCurveTo(0, 470, 760, 560); c.stroke();
  c.beginPath(); c.moveTo(-300, -560); c.quadraticCurveTo(-330, 0, -280, 500); c.moveTo(300, -560); c.quadraticCurveTo(330, 0, 280, 500); c.stroke();
  // Labio del splitter.
  c.strokeStyle = COLOR.line; c.lineWidth = 4 / s; c.beginPath(); c.moveTo(-640, -690); c.quadraticCurveTo(0, -720, 640, -690); c.stroke();
  c.restore();
  // Tomas del paragolpes y conductos hasta los cubos.
  const T = (x, y) => [cx + x * s, cy + y * s];
  for (const sg of [-1, 1]) {
    const pts = [[sg * 520, -640], [sg * 560, -420], [sg * 640, -160], [sg * 690, 120], [sg * 700, 300]];
    const SP = poly(catmull(pts, false, 10).map(([x, y]) => T(x, y)));
    if (ducts > 0) {
      c.save(); c.globalAlpha *= appear; c.lineCap = 'round';
      c.strokeStyle = 'rgba(232,233,230,0.55)'; c.lineWidth = 110 * s + 5; trace(c, SP, ducts);
      c.strokeStyle = CARBON; c.lineWidth = 110 * s; trace(c, SP, ducts);
      c.restore();
      // Boca de la toma.
      const [ix, iy] = T(sg * 520, -650); c.save(); c.globalAlpha *= appear * ease.out(clamp(ducts * 4)); c.fillStyle = '#050607'; c.fillRect(ix - 90 * s, iy - 16 * s, 180 * s, 32 * s); c.strokeStyle = COLOR.paper; c.lineWidth = 2; c.strokeRect(ix - 90 * s, iy - 16 * s, 180 * s, 32 * s); c.restore();
    }
    if (flow > 0) {
      c.save(); c.globalAlpha *= appear * flow; c.strokeStyle = COLD; c.lineWidth = 6; c.setLineDash([16, 16]); c.lineDashOffset = -t * 240; c.lineCap = 'round';
      c.beginPath(); SP.pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); c.restore();
      // Aire de frente antes de la toma.
      for (let k = 0; k < 3; k++) { const [ax, ay] = T(sg * (470 + k * 50), -900); c.save(); c.globalAlpha *= appear * flow; arrowPath([[ax, ay], [ax, ay + 160 * s]], 1, COLD, 5, 14); c.restore(); }
    }
  }
}

// Escudo térmico: placa de titanio con capa de carbono; detiene el calor radiante del disco.
function drawShieldScene(t, { cx, cy, s = 1, appear = 1, heat = 0.9, shield = 1, waves = 1, labels = 0, t0 = 0 } = {}) {
  if (appear <= 0) return;
  const c = ctx;
  c.save(); c.globalAlpha *= appear; c.translate(cx, cy); c.scale(s, s);
  // Disco (de canto, incandescente) a la izquierda.
  glow(heatCol(heat), 50, () => { c.fillStyle = heatCol(heat); c.fillRect(-620, -330, 70, 660); });
  // Ondas de calor radiante hacia la derecha.
  for (let k = 0; k < 7; k++) {
    const u = (t * 0.55 + k / 7) % 1;
    const x = lerp(-540, 380, u);
    const blocked = shield > 0.5 && x > -150;
    if (blocked) continue;
    c.save(); c.globalAlpha *= waves * (1 - u * 0.6); c.strokeStyle = heatCol(0.6 + 0.4 * (1 - u)); c.lineWidth = 5 / s;
    c.beginPath(); c.arc(x - 200, 0, 220, -0.75, 0.75); c.stroke(); c.restore();
  }
  // Escudo: titanio + carbono.
  if (shield > 0) {
    const y0 = lerp(-700, -300, ease.outExpo(clamp(shield)));
    c.save(); c.globalAlpha *= clamp(shield * 2);
    c.fillStyle = '#7C8794'; c.fillRect(-150, y0, 26, 600);
    c.fillStyle = CARBON; c.fillRect(-124, y0, 30, 600);
    c.strokeStyle = 'rgba(232,233,230,0.12)'; c.lineWidth = 2 / s;
    for (let k = 0; k < 30; k++) { c.beginPath(); c.moveTo(-124, y0 + k * 20); c.lineTo(-94, y0 + k * 20 + 10); c.stroke(); }
    // Reflejo: el calor rebota.
    c.restore();
  }
  // Pinza de aluminio-litio con pistones y líquido.
  const pinzaHeat = clamp(heat * (1 - shield) * 0.9);
  c.fillStyle = mixRGB([215, 38, 45], [238, 122, 30], pinzaHeat); rr(c, 0, -260, 360, 520, 30); c.fill();
  c.fillStyle = '#16181C'; rr(c, 40, -200, 140, 400, 16); c.fill();
  for (const y of [-120, 40]) { c.fillStyle = '#B9BDC2'; rr(c, 60, y - 0 + 10, 110, 80, 10); c.fill(); }
  c.fillStyle = fluidCol(pinzaHeat * 1.2); c.fillRect(190, -180, 40, 360);
  c.restore();
}
