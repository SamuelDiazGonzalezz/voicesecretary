
// ---------------------------------------------------------------------------
// Componentes del neumático: rueda 3D, sección con todas sus capas, lonas, malla de aramida,
// bandas de rodadura en planta, tacos en el barro, clavos en el hielo, adhesión molecular y más.

const RUBBER = '#26292E', RUBBER2 = '#33373D', MUD = '#6E5A3E', MUD2 = '#4E4030', ICE = '#9CC7E6';

// Dibujo de la banda: ¿hay taco (true) o hueco (false) en la posición (u a lo largo, v a lo ancho, 0..1)?
function treadPattern(kind, u, v, n = 40) {
  if (kind === 'slick') return true;
  if (kind === 'grooved') {
    const k = u * n * 0.5;
    if (Math.abs(v - 0.5) < 0.03 || Math.abs(v - 0.25) < 0.02 || Math.abs(v - 0.75) < 0.02) return false;
    const diag = ((k + v * 1.6) % 1 + 1) % 1;
    return !(diag < 0.12 && Math.abs(v - 0.5) > 0.06);
  }
  if (kind === 'street') {
    const k = (u * n) % 1;
    for (const g of [0.2, 0.4, 0.6, 0.8]) if (Math.abs(v - g) < 0.025) return false;
    return k > 0.14;
  }
  // Tierra: tacos escalonados y separados.
  const row = Math.floor(u * n), k = (u * n) % 1;
  const off = row % 2 ? 0.1 : 0;
  const lane = ((v + off) * 5) % 1;
  return k > 0.28 && k < 0.92 && lane > 0.2 && lane < 0.86;
}

// Rueda en 3D (eje según x), con banda dibujada, flanco y llanta. rot: giro de rodadura.
function drawTyre3D(t, { cx, cy, s = 1, yaw = -0.9, pitch = 0.25, rot = 0, R = 320, w = 230, rimR = 200, kind = 'gravel', appear = 1, studs = 0, heat = 0 } = {}) {
  if (appear <= 0) return null;
  const f = proj3(cx, cy, s, yaw, pitch);
  ctx.save(); ctx.globalAlpha *= appear;
  const N = 120, M = 8;
  const P = (th, x, r) => f(x, r * Math.cos(th), r * Math.sin(th));
  const quads = [];
  for (let k = 0; k < N; k++) {
    const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2, am = (a0 + a1) / 2;
    const n = [0, Math.cos(am), Math.sin(am)];
    if (f.n(...n)[3] <= 0) continue;
    for (let j = 0; j < M; j++) {
      const v0 = j / M, v1 = (j + 1) / M;
      const u = ((am - rot) / (Math.PI * 2) % 1 + 1) % 1;
      const block = treadPattern(kind, u, (v0 + v1) / 2, 40);
      // Hombros redondeados: el radio baja en los bordes.
      const edge = (v) => R - 26 * Math.pow(Math.abs(v - 0.5) * 2, 4);
      const r0 = edge(v0) - (block ? 0 : 16), r1 = edge(v1) - (block ? 0 : 16);
      quads.push({ pts: [P(a0, -w / 2 + v0 * w, r0), P(a1, -w / 2 + v0 * w, r0), P(a1, -w / 2 + v1 * w, r1), P(a0, -w / 2 + v1 * w, r1)], block, n, d: f(0, R * Math.cos(am), R * Math.sin(am))[2] });
    }
  }
  quads.sort((a, b) => a.d - b.d);
  const base = heat > 0 ? heatRGB(0.25 + 0.6 * heat) : [44, 47, 52];
  for (const q of quads) quad(q.pts, shadeRGB(q.block ? base : base.map((c) => c * 0.45), f, q.n), q.block ? 'rgba(11,12,14,0.35)' : null, 1);
  // Clavos: puntos metálicos en los tacos de la cara visible.
  if (studs > 0) {
    const R2 = rng(12);
    for (let k = 0; k < 140; k++) {
      const th = R2() * Math.PI * 2 + rot, x = -w / 2 + (0.1 + 0.8 * R2()) * w;
      if (f.n(0, Math.cos(th), Math.sin(th))[3] <= 0.05) continue;
      const p = P(th, x, R + 3);
      ctx.fillStyle = `rgba(201,205,210,${studs})`; ctx.beginPath(); ctx.arc(p[0], p[1], 3.2 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Flanco visible y llanta.
  const side = f.n(1, 0, 0)[3] > 0 ? 1 : -1;
  const xs = side * w / 2;
  const ring = (r, x) => Array.from({ length: 96 }, (_, i) => P((i / 96) * Math.PI * 2, x, r));
  const outer = ring(R - 24, xs * 0.98), inner = ring(rimR + 10, xs * 0.9);
  ctx.beginPath(); outer.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
  inner.slice().reverse().forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
  ctx.fillStyle = shadeRGB([52, 56, 62], f, [side, 0, 0]); ctx.fill('evenodd');
  // Llanta: disco hundido con radios.
  const rimP = ring(rimR + 10, xs * 0.9), hub = ring(rimR * 0.95, xs * 0.6);
  ctx.beginPath(); rimP.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
  ctx.fillStyle = '#1A1C20'; ctx.fill(); ctx.strokeStyle = '#8C9096'; ctx.lineWidth = 3 * s; ctx.stroke();
  for (let k = 0; k < 6; k++) {
    const a = rot + (k / 6) * Math.PI * 2;
    const q = [P(a - 0.16, xs * 0.75, rimR * 0.92), P(a + 0.16, xs * 0.75, rimR * 0.92), P(a + 0.3, xs * 0.6, rimR * 0.3), P(a - 0.3, xs * 0.6, rimR * 0.3)];
    quad(q, shadeRGB([150, 155, 162], f, [side, 0, 0]), null);
  }
  const c0 = P(0, xs * 0.58, 0);
  ctx.fillStyle = '#5A5E64'; ctx.beginPath(); ctx.arc(c0[0], c0[1], rimR * 0.3 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return f;
}

// ---------------------------------------------------------------------------
// Sección transversal del neumático montado (corte perpendicular a la rodadura).
// Capas: banda de rodadura, cinturón de aramida, cinturones de acero, carcasa, revestimiento interior,
// flancos, núcleo del talón y relleno, y la llanta. Opciones: explode, deform (roca), mousse, bias, heat, aramid.
function centerline(h, deform = 0, bulge = 0, collapse = 0) {
  const half = [[-188, 0], [-226, -h * 0.25], [-250 - bulge, -h * 0.55], [-238, -h * 0.85], [-186, -h * 0.99], [-90, -h], [0, -h]];
  const pts = catmull([...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])], false, 10);
  return pts.map(([x, y]) => {
    const push = deform * 110 * Math.exp(-((x / 120) ** 2)) * clamp(-y / h);
    const sag = collapse * h * 0.35 * Math.sin(clamp(-y / h) * Math.PI);
    return [x + Math.sign(x) * (bulge * 0.4 + collapse * 30) * Math.sin(clamp(-y / h) * Math.PI), y + push + sag * 0.6];
  });
}
function offsetPath(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
    // Normal hacia fuera (la línea recorre de izquierda a derecha por arriba).
    return [p[0] + (dy / m) * d, p[1] - (dx / m) * d];
  });
}
function band(pts, d0, d1, i0 = 0, i1 = pts.length - 1) {
  const A = offsetPath(pts, d0).slice(i0, i1 + 1), B = offsetPath(pts, d1).slice(i0, i1 + 1);
  ctx.beginPath(); A.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  B.reverse().forEach((p) => ctx.lineTo(p[0], p[1])); ctx.closePath();
}
function drawTyreSection(t, { cx, cy, s = 1, h = 240, appear = 1, explode = 0, deform = 0, bulge = 0, collapse = 0, mousse = 0, pressure = 0, heat = 0, aramid = 1, steel = 1, bias = 0, tread = 'gravel', rim = 1, labels = 0, hi = null, rock = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha *= appear;
  c.lineJoin = 'round';
  const C = centerline(h, deform, bulge, collapse);
  const n = C.length;
  // Índices de la zona de la cima (donde van banda y cinturones).
  const crown = []; C.forEach(([x, y], i) => { if (Math.abs(x) < 196 && -y > h * 0.8) crown.push(i); });
  const ci0 = crown[0] ?? 0, ci1 = crown.at(-1) ?? n - 1;
  const E = (k) => -explode * k; // separación vertical de cada capa en la vista explosionada
  const layer = (k, fn) => { c.save(); c.translate(0, E(k)); fn(); c.restore(); };
  const hl = (name) => (hi && hi !== name ? 0.25 : 1);
  // Cavidad: aire a presión o mousse.
  layer(0, () => {
    band(C, -8, -8, 0, n - 1);
    c.beginPath(); offsetPath(C, -8).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
    if (pressure > 0) { c.fillStyle = `rgba(127,180,221,${0.18 * pressure})`; c.fill(); }
    if (mousse > 0) {
      c.save(); c.clip(); c.fillStyle = `rgba(58,62,68,${0.95 * mousse})`; c.fillRect(-260, -h, 520, h);
      const R = rng(6); c.fillStyle = `rgba(232,233,230,${0.16 * mousse})`;
      for (let i = 0; i < 260; i++) { c.beginPath(); c.arc(-240 + R() * 480, -h + R() * h, 2 + R() * 4, 0, Math.PI * 2); c.fill(); }
      c.restore();
    }
  });
  // Revestimiento interior (estanco).
  layer(0, () => { c.save(); c.globalAlpha *= hl('liner'); band(C, -8, -2); c.fillStyle = '#5A5E64'; c.fill(); c.restore(); });
  // Carcasa: lonas textiles (o diagonales) de talón a talón.
  layer(1, () => {
    c.save(); c.globalAlpha *= hl('carcass'); band(C, -2, 6); c.fillStyle = bias > 0.5 ? '#B9A57A' : '#C9CDD2'; c.fill();
    c.restore();
  });
  // Flancos de goma (con refuerzo opcional de aramida).
  layer(1, () => {
    c.save(); c.globalAlpha *= hl('sidewall');
    for (const [a, b] of [[0, ci0 + 4], [ci1 - 4, n - 1]]) { band(C, 6, 30 + bulge * 0.2, a, b); c.fillStyle = RUBBER2; c.fill(); }
    if (aramid > 0) {
      c.globalAlpha *= aramid;
      for (const [a, b] of [[4, ci0], [ci1, n - 5]]) { band(C, 12, 18, a, b); c.fillStyle = COLOR.yellow; c.fill(); }
    }
    c.restore();
  });
  // Cinturones de acero (dos) y cinturón de aramida en la cima.
  layer(2, () => { c.save(); c.globalAlpha *= hl('steel') * steel; band(C, 8, 13, ci0 + 2, ci1 - 2); c.fillStyle = '#8C9096'; c.fill(); band(C, 15, 20, ci0 + 4, ci1 - 4); c.fill(); c.restore(); });
  layer(3, () => { c.save(); c.globalAlpha *= hl('aramid') * aramid; band(C, 22, 26, ci0, ci1); c.fillStyle = COLOR.yellow; c.fill(); c.restore(); });
  // Banda de rodadura con su dibujo (tacos y huecos) y su temperatura.
  layer(4, () => {
    c.save(); c.globalAlpha *= hl('tread');
    const depth = tread === 'gravel' ? 54 : tread === 'slick' ? 30 : 40;
    band(C, 26, 26 + depth, ci0 - 2, ci1 + 2);
    c.fillStyle = heat > 0 ? heatCol(0.2 + 0.75 * heat) : RUBBER; c.fill();
    // Huecos del dibujo.
    if (tread !== 'slick') {
      c.save(); band(C, 26, 26 + depth + 2, ci0 - 2, ci1 + 2); c.clip();
      const gaps = tread === 'gravel' ? [-150, -60, 30, 120] : [-100, 0, 100];
      c.fillStyle = COLOR.ink;
      for (const gx of gaps) c.fillRect(gx - (tread === 'gravel' ? 22 : 8), -h - 120, tread === 'gravel' ? 44 : 16, 80 + 26 + depth * 0.4);
      c.restore();
    }
    c.restore();
  });
  // Talones: núcleo de alambre de acero y relleno.
  layer(1, () => {
    c.save(); c.globalAlpha *= hl('bead');
    for (const sg of [-1, 1]) {
      const [x, y] = C[sg < 0 ? 0 : n - 1];
      c.fillStyle = RUBBER2; c.beginPath(); c.moveTo(x - sg * 4, y - 70); c.lineTo(x + sg * 20, y - 10); c.lineTo(x - sg * 20, y - 6); c.closePath(); c.fill();
      c.fillStyle = '#8C9096'; c.beginPath(); c.arc(x, y + 2, 17, 0, Math.PI * 2); c.fill();
      c.fillStyle = COLOR.ink; for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; c.beginPath(); c.arc(x + Math.cos(a) * 9, y + 2 + Math.sin(a) * 9, 2.4, 0, Math.PI * 2); c.fill(); }
    }
    c.restore();
  });
  // Llanta: base y pestañas.
  if (rim > 0) {
    c.save(); c.globalAlpha *= rim * hl('rim');
    c.fillStyle = '#8C9096';
    c.beginPath(); c.moveTo(-232, -24); c.quadraticCurveTo(-226, 24, -196, 22); c.lineTo(196, 22); c.quadraticCurveTo(226, 24, 232, -24); c.lineTo(214, -24); c.quadraticCurveTo(210, 8, 192, 8); c.lineTo(-192, 8); c.quadraticCurveTo(-210, 8, -214, -24); c.closePath(); c.fill();
    c.fillStyle = '#5A5E64'; c.fillRect(-160, 22, 320, 36);
    c.restore();
  }
  // Roca bajo la cima.
  if (rock > 0) {
    c.save(); c.globalAlpha *= rock; c.fillStyle = '#7A7468';
    const top = -h - 30 + deform * 110;
    c.beginPath(); c.moveTo(-60, -h - 160); c.lineTo(-90, -h - 100); c.lineTo(-30, top - 4); c.lineTo(20, top); c.lineTo(80, -h - 90); c.lineTo(50, -h - 170); c.closePath();
    c.restore();
  }
  c.restore();
  if (labels) {
    const P = (x, y) => [cx + x * s, cy + y * s];
    const top = (k) => -h - 26 + E(k);
    const L = [['tread', 'BANDA DE RODADURA', 40, top(4) - 40, 300, top(4) - 110],
      ['aramid', 'CINTURÓN DE ARAMIDA', 110, top(3) + 2, 300, top(3) - 40],
      ['steel', 'CINTURONES DE ACERO', 150, top(2) + 16, 300, top(2) + 30],
      ['carcass', 'CARCASA', 236, -h * 0.5 + E(1), 320, -h * 0.5 + E(1) + 40],
      ['sidewall', 'FLANCO', -262, -h * 0.55 + E(1), -420, -h * 0.55 + E(1)],
      ['liner', 'REVESTIMIENTO INTERIOR', -150, -h + 40, -420, -h + 150],
      ['bead', 'TALÓN', -188, 2 + E(1), -420, 60]];
    L.forEach(([id, str, x, y, lx, ly], i) => {
      if (hi && hi !== id) return;
      const [ax, ay] = P(x, y), [bx, by] = P(lx, ly);
      pin(t, ax, ay, bx, by, str, (labels.t0 ?? 0) + i * (labels.step ?? 0.3), COLOR.paper);
    });
  }
  return C;
}

// Lonas de la carcasa vistas en planta: radial (hilos a 90°) o diagonal (capas cruzadas).
function drawPlies(t, { x, y, w, h, mode = 'radial', p = 1, appear = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= appear;
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = COLOR.ink2; ctx.fillRect(x, y, w, h);
  const layers = mode === 'radial' ? [[0, '#C9CDD2']] : [[0.62, '#C9A24A'], [-0.62, '#B9BDC2']];
  layers.forEach(([ang, col], li) => {
    ctx.strokeStyle = col; ctx.lineWidth = 3;
    const k = clamp(p * 1.4 - li * 0.4);
    const n = 46;
    for (let i = -n; i < n * 2; i++) {
      const x0 = x + i * (w / n);
      const dx = Math.tan(ang) * h;
      ctx.globalAlpha = appear * k;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dx * k, y + h * k); ctx.stroke();
    }
  });
  ctx.restore();
  ctx.save(); ctx.globalAlpha *= appear; ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); ctx.restore();
}

// Malla tejida: hilos de aramida (amarillo) y de acero trenzado que pasan por encima y por debajo.
function drawWeave(t, { x, y, w, h, p = 1, cell = 34, appear = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= appear;
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = COLOR.ink; ctx.fillRect(x, y, w, h);
  const nx = Math.ceil(w / cell), ny = Math.ceil(h / cell);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const order = (i + j) / (nx + ny);
    const k = ease.outExpo(clamp(p * 1.8 - order));
    if (k <= 0) continue;
    const over = (i + j) % 2 === 0;
    const px = x + i * cell, py = y + j * cell;
    const draw = (horiz) => {
      ctx.fillStyle = horiz ? COLOR.yellow : '#9EA3A9';
      if (horiz) ctx.fillRect(px, py + cell * 0.18, cell * k, cell * 0.64); else ctx.fillRect(px + cell * 0.18, py, cell * 0.64, cell * k);
      ctx.fillStyle = 'rgba(11,12,14,0.25)';
      if (horiz) ctx.fillRect(px, py + cell * 0.18, cell * k, 3); else ctx.fillRect(px + cell * 0.18, py, 3, cell * k);
    };
    if (over) { draw(false); draw(true); } else { draw(true); draw(false); }
  }
  ctx.restore();
}

// Huella de contacto en planta con su dibujo. mud: relleno de barro de los huecos; evac: barro expulsado.
function drawFootprint(t, { cx, cy, w = 300, h = 380, kind = 'gravel', appear = 1, mud = 0, evac = 0, cut = 1, roll = 0, studs = 0, smear = 0 } = {}) {
  const c = ctx;
  c.save(); c.globalAlpha *= appear;
  c.beginPath(); c.roundRect(cx - w / 2, cy - h / 2, w, h, 60); c.save(); c.clip();
  c.fillStyle = COLOR.ink; c.fillRect(cx - w / 2, cy - h / 2, w, h);
  const NC = 24, NR = 60, cw = w / NC, chh = h / NR;
  for (let j = 0; j < NR; j++) for (let i = 0; i < NC; i++) {
    const u = ((j / NR) * 0.5 + roll) % 1, v = (i + 0.5) / NC;
    let block = treadPattern(kind, u, v, 20);
    if (kind === 'grooved' && !block) {
      // El tallado avanza fila a fila según `cut`.
      if ((j + 0.5) / NR > cut) block = true;
    }
    const x = cx - w / 2 + i * cw, y = cy - h / 2 + j * chh;
    c.fillStyle = block ? '#3E434A' : COLOR.ink;
    c.fillRect(x, y, cw + 0.5, chh + 0.5);
    if (!block && mud > 0) { c.fillStyle = `rgba(110,90,62,${mud})`; c.fillRect(x, y, cw + 0.5, chh + 0.5); }
  }
  if (smear > 0) { c.fillStyle = `rgba(110,90,62,${0.85 * smear})`; c.fillRect(cx - w / 2, cy - h / 2, w, h); }
  if (studs > 0) { const R = rng(4); c.fillStyle = '#C9CDD2'; for (let i = 0; i < 60; i++) { c.globalAlpha = appear * studs; c.beginPath(); c.arc(cx - w / 2 + R() * w, cy - h / 2 + R() * h, 5, 0, Math.PI * 2); c.fill(); } c.globalAlpha = appear; }
  c.restore();
  c.strokeStyle = 'rgba(232,233,230,0.5)'; c.lineWidth = 2; c.stroke();
  c.restore();
  // Barro expulsado hacia los lados por los huecos.
  if (evac > 0) {
    for (let k = -3; k <= 3; k++) for (const sg of [-1, 1]) arrowPath([[cx + sg * (w * 0.3), cy + k * 50], [cx + sg * (w / 2 + 90 * evac), cy + k * 50 + sg * 10]], ease.out(clamp(evac * 1.4 - Math.abs(k) * 0.08)), COLOR.oil, 5, 14);
  }
}

// Perfil del terreno en sección: capa blanda (barro) sobre capa compacta; los tacos muerden.
function drawSoil(x0, x1, ySoft, yHard, appear = 1) {
  ctx.save(); ctx.globalAlpha *= appear;
  ctx.fillStyle = MUD; ctx.fillRect(x0, ySoft, x1 - x0, yHard - ySoft);
  ctx.fillStyle = MUD2; ctx.fillRect(x0, yHard, x1 - x0, 400);
  ctx.restore();
  hatch(ctx, () => { ctx.beginPath(); ctx.rect(x0, yHard, x1 - x0, 400); }, 16, 0.18 * appear);
}

// Rueda de perfil: silueta redonda, banda con ranuras, flanco con su nervio y llanta de radios.
function drawWheelSide(t, { cx, cy, R = 300, rimR = 190, rot = 0, kind = 'gravel', appear = 1, flat = 0, sink = 0, studs = 0, heat = 0 } = {}) {
  const c = ctx;
  c.save(); c.globalAlpha *= appear; c.translate(cx, cy);
  const tb = Math.max(18, R * 0.11);
  c.save(); c.beginPath(); c.rect(-R - 60, -R - 60, 2 * R + 120, R - flat + R + 60 + sink); c.clip();
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.fillStyle = heat > 0 ? heatCol(0.15 + 0.6 * heat) : RUBBER; c.fill();
  // Ranuras de la banda: el dibujo depende del tipo de neumático.
  const N = kind === 'gravel' ? 36 : kind === 'street' ? 48 : 0;
  c.strokeStyle = COLOR.ink; c.lineCap = 'butt';
  for (let i = 0; i < N; i++) {
    const a = rot + (i / N) * Math.PI * 2;
    const deep = kind === 'gravel' ? tb * 0.85 : tb * 0.45;
    c.lineWidth = kind === 'gravel' ? Math.max(4, R * 0.022) : 2.5;
    const o = kind === 'gravel' && i % 2 ? 0.08 : 0;
    c.beginPath(); c.moveTo(Math.cos(a + o) * R, Math.sin(a + o) * R); c.lineTo(Math.cos(a + o) * (R - deep), Math.sin(a + o) * (R - deep)); c.stroke();
  }
  if (studs > 0) for (let i = 0; i < 48; i++) { const a = rot + ((i + 0.5) / 48) * Math.PI * 2; c.fillStyle = `rgba(201,205,210,${studs})`; c.beginPath(); c.arc(Math.cos(a) * (R - 3), Math.sin(a) * (R - 3), Math.max(2.5, R * 0.012), 0, Math.PI * 2); c.fill(); }
  c.restore();
  // Flanco y nervio moldeado.
  c.beginPath(); c.arc(0, 0, R - tb, 0, Math.PI * 2); c.fillStyle = RUBBER2; c.fill();
  c.strokeStyle = 'rgba(232,233,230,0.14)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, (R - tb + rimR) / 2 + 4, 0, Math.PI * 2); c.stroke();
  // Llanta: pestaña, disco, radios y buje.
  c.beginPath(); c.arc(0, 0, rimR, 0, Math.PI * 2); c.fillStyle = '#9EA3A9'; c.fill();
  c.beginPath(); c.arc(0, 0, rimR - Math.max(6, rimR * 0.06), 0, Math.PI * 2); c.fillStyle = '#16181C'; c.fill();
  for (let k = 0; k < 10; k++) {
    c.save(); c.rotate(rot + (k / 10) * Math.PI * 2);
    c.fillStyle = '#9EA3A9'; c.beginPath(); c.moveTo(rimR * 0.26, -rimR * 0.05); c.lineTo(rimR * 0.9, -rimR * 0.075); c.lineTo(rimR * 0.9, rimR * 0.075); c.lineTo(rimR * 0.26, rimR * 0.05); c.closePath(); c.fill();
    c.restore();
  }
  c.fillStyle = '#5A5E64'; c.beginPath(); c.arc(0, 0, rimR * 0.28, 0, Math.PI * 2); c.fill();
  c.fillStyle = COLOR.ink; for (let k = 0; k < 5; k++) { const a = rot + (k / 5) * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * rimR * 0.16, Math.sin(a) * rimR * 0.16, rimR * 0.03, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

// Silueta lateral genérica de un coche de rally (para saltos y cargas).
const CAR_SIDE = [[-470, -40], [-475, -150], [-440, -200], [-330, -215], [-180, -330], [150, -335], [250, -250], [420, -215], [480, -160], [480, -40]];
function drawCarSide(t, { cx, cy, s = 1, rot = 0, appear = 1, wheelRot = 0, battery = 0, susp = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(s, s); c.globalAlpha *= appear;
  const P = poly(catmull(CAR_SIDE, false, 6));
  c.strokeStyle = COLOR.paper; c.lineWidth = 3 / s; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(...P.pts[0]); for (const p of P.pts) c.lineTo(...p); c.stroke();
  c.beginPath(); c.moveTo(-470, -40); c.lineTo(-380, -40); c.moveTo(-160, -40); c.lineTo(190, -40); c.moveTo(400, -40); c.lineTo(480, -40); c.stroke();
  // Ventanillas.
  c.globalAlpha *= 0.45; c.beginPath(); c.moveTo(-160, -310); c.lineTo(140, -315); c.lineTo(225, -245); c.lineTo(-290, -225); c.closePath(); c.stroke(); c.globalAlpha /= 0.45;
  if (battery > 0) { c.save(); c.globalAlpha *= battery; rr(c, -150, -150, 220, 80, 8); c.fillStyle = COLOR.yellow; c.fill(); c.restore(); }
  for (const x of [-290, 300]) drawWheelSide(t, { cx: x, cy: -30 + susp, R: 112, rimR: 70, rot: wheelRot, kind: 'gravel' });
  c.restore();
}

// Microvista: la goma se adapta a la rugosidad del asfalto y sus cadenas de polímero se adhieren.
function asphaltProfile(x) { return 26 * Math.sin(x * 0.045) * Math.sin(x * 0.011 + 1) + 14 * Math.sin(x * 0.13 + 2) + 8 * Math.sin(x * 0.31); }
function drawMicro(t, { x0, x1, y, drape = 0, chains = 0, bond = 0, appear = 1, stones = 0 } = {}) {
  const c = ctx;
  c.save(); c.globalAlpha *= appear;
  // Asfalto: árido con aristas.
  c.beginPath(); c.moveTo(x0, y + 300);
  for (let x = x0; x <= x1; x += 6) c.lineTo(x, y + asphaltProfile(x));
  c.lineTo(x1, y + 300); c.closePath(); c.fillStyle = '#3A3D42'; c.fill();
  hatch(ctx, () => { c.beginPath(); c.moveTo(x0, y + 300); for (let x = x0; x <= x1; x += 6) c.lineTo(x, y + asphaltProfile(x)); c.lineTo(x1, y + 300); c.closePath(); }, 18, 0.12);
  // Goma: baja y se amolda (drape 0..1).
  c.beginPath(); c.moveTo(x0, y - 300);
  for (let x = x0; x <= x1; x += 6) { const flatY = y - 70; const fit = y + asphaltProfile(x) - 3; c.lineTo(x, lerp(flatY, Math.min(fit, flatY + 160), ease.inOut(drape))); }
  c.lineTo(x1, y - 300); c.closePath(); c.fillStyle = RUBBER2; c.fill();
  // Cadenas de polímero dentro de la goma.
  if (chains > 0) {
    c.save(); c.clip();
    c.strokeStyle = `rgba(233,168,37,${0.55 * chains})`; c.lineWidth = 2.5;
    for (let k = 0; k < 9; k++) {
      c.beginPath();
      for (let x = x0; x <= x1; x += 8) { const yy = y - 250 + k * 26 + 9 * Math.sin(x * 0.05 + k * 1.7 + t * 0.8) + 6 * Math.sin(x * 0.13 + k); if (x === x0) c.moveTo(x, yy); else c.lineTo(x, yy); }
      c.stroke();
    }
    c.restore();
  }
  // Enlaces moleculares en la interfaz.
  if (bond > 0) {
    const R = rng(7);
    for (let i = 0; i < 40; i++) {
      const x = x0 + R() * (x1 - x0), k = ease.outExpo(clamp(bond * 2 - i / 40));
      if (k <= 0) continue;
      const yy = y + asphaltProfile(x) - 3;
      c.fillStyle = COLOR.yellow; c.globalAlpha = appear * k; c.beginPath(); c.arc(x, yy, 5, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = appear;
  }
  c.restore();
}

// Cadenas de polímero con puentes de azufre (vulcanizado) que se rompen con el calor.
function drawCrosslinks(t, { cx, cy, w = 700, h = 360, broken = 0, appear = 1, heat = 0 } = {}) {
  const c = ctx;
  c.save(); c.globalAlpha *= appear;
  const n = 7;
  const yAt = (k, x) => cy - h / 2 + (k + 0.5) * (h / n) + 12 * Math.sin(x * 0.02 + k * 2.1 + t * (0.6 + heat * 3)) * (1 + heat);
  for (let k = 0; k < n; k++) {
    c.strokeStyle = heat > 0 ? heatCol(0.3 + 0.6 * heat) : '#9EA3A9'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); for (let x = cx - w / 2; x <= cx + w / 2; x += 8) (x === cx - w / 2 ? c.moveTo(x, yAt(k, x)) : c.lineTo(x, yAt(k, x))); c.stroke();
  }
  const R = rng(9);
  for (let i = 0; i < 26; i++) {
    const k = Math.floor(R() * (n - 1)), x = cx - w / 2 + 40 + R() * (w - 80);
    const br = R() < broken * 1.1;
    const a = yAt(k, x), b = yAt(k + 1, x);
    c.strokeStyle = br ? COLOR.red : COLOR.yellow; c.lineWidth = 4;
    if (br) { c.beginPath(); c.moveTo(x, a); c.lineTo(x, a + (b - a) * 0.3); c.moveTo(x, b); c.lineTo(x, b - (b - a) * 0.3); c.stroke(); }
    else { c.beginPath(); c.moveTo(x, a); c.lineTo(x, b); c.stroke(); c.fillStyle = COLOR.yellow; c.beginPath(); c.arc(x, (a + b) / 2, 6, 0, Math.PI * 2); c.fill(); }
  }
  c.restore();
}

// Taco en sección con un clavo de tungsteno que perfora el hielo.
function drawStud(t, { cx, cy, s = 1, appear = 1, pen = 0, lateral = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha *= appear;
  // Hielo.
  c.fillStyle = ICE; c.globalAlpha *= 0.35; c.fillRect(-600, 0, 1200, 300); c.globalAlpha /= 0.35;
  c.strokeStyle = 'rgba(232,233,230,0.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-600, 0); c.lineTo(600, 0); c.stroke();
  // Grietas desde la punta.
  const tipY = lerp(-10, 120, ease.inOut(pen));
  if (pen > 0.3) {
    c.strokeStyle = `rgba(232,233,230,${0.7 * clamp((pen - 0.3) * 2)})`; c.lineWidth = 2;
    const R = rng(3); for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(0, tipY); let x = 0, y = tipY; for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 80; y += 16 + R() * 26; c.lineTo(x, y); } c.stroke(); }
  }
  // Taco de goma.
  const by = tipY - 130;
  rr(c, -170, by - 220, 340, 220, 18); c.fillStyle = RUBBER2; c.fill();
  // Clavo: cuerpo de acero y punta de tungsteno.
  c.fillStyle = '#8C9096'; rr(c, -26, by - 180, 52, 170, 8); c.fill();
  c.fillStyle = '#C9CDD2'; c.fillRect(-12, by - 10, 24, tipY - 8 - (by - 10));
  c.beginPath(); c.moveTo(-12, tipY - 8); c.lineTo(12, tipY - 8); c.lineTo(0, tipY + 6); c.closePath(); c.fill();
  // Fuerza lateral.
  if (lateral > 0) arrowPath([[-420, 60], [-120, 60]], ease.out(lateral), COLOR.yellow, 8, 22);
  c.restore();
  return { tipY: cy + tipY * s, by: cy + by * s };
}

// Hoja calefactada que talla un canal (punta al rojo y viruta).
function drawBlade(x, y, a = 0, hot = 1, s = 1) {
  const c = ctx;
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  c.fillStyle = '#2A2D32'; rr(c, -40, -260, 80, 180, 18); c.fill();
  c.fillStyle = COLOR.paper; c.fillRect(-10, -90, 20, 70);
  c.strokeStyle = heatCol(0.55 + 0.4 * hot); c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-20, -20); c.quadraticCurveTo(0, 18, 20, -20); c.stroke();
  c.restore();
}
