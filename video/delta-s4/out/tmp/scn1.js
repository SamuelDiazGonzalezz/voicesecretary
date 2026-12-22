// ---------------------------------------------------------------------------
// Escenas 2D: entrada, el dilema de la sobrealimentación, Fiorio y Lombardi.

function sIdent(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, 0.05, 0.7)) * (1 - ease.inOut(prog(t, s1 - 0.45, s1)));
  const w = 700, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a;
  zoomAbout(lerp(1.05, 1.0, ease.outExpo(prog(t, 0.05, 2.4))));
  ctx.drawImage(lg, W / 2 - w / 2, 320 - h / 2, w, h);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 1 - ease.inOut(prog(t, s1 - 0.45, s1));
  revealText(ctx, 'El motor más loco del Grupo B:', W / 2, 752, FONT.display(800, 82), COLOR.paper, prog(t, at(0) - 0.05, at(0) + 0.7), { align: 'center', stagger: 0.012 });
  revealText(ctx, 'así funcionaba el twincharger del Lancia Delta S4', W / 2, 852, FONT.display(800, 66), COLOR.paper, prog(t, at(1) - 0.1, at(1) + 0.6), { align: 'center', stagger: 0.01 });
  ctx.restore();
  stripesH(ctx, 916, 10, prog(t, at(1) + 1.4, at(1) + 2.1), prog(t, s1 - 0.5, s1 - 0.1), { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// ---------------------------------------------------------------------------
// El Delta S4 en el estudio: se encienden los faros y la cámara lo rodea.
const sCar = k3D({
  bloom: 0.2, off: [0.05, 0.09],
  car: (t, s0) => { const on = ease.inOut(prog(t, s0 + 0.5, s0 + 1.1)); return { lights: on, expo: lerp(0.05, 0.55, ease.inOut(prog(t, s0 + 0.7, s0 + 2.4))), ap: 3 }; },
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [-46, -14, 12], -1.25, 0.06, 120, 30), ok(s0 + 2.2, [-20, -8, 6], -0.95, 0.12, 200, 30), ok(s1 + 0.4, [2, -3, 0], -0.55, 0.2, 300, 30)]),
  over: (t, s0) => {
    tag(t, 'EN LA HISTORIA DEL MUNDIAL DE RALLYS', M, 150, s0 + 0.2);
    lines(t, ['Una contradicción física'], M, 246, 0, 84, at(3, 0.9), { maxW: 1200 });
    label(ctx, 'Lancia Delta S4', W - M, 975, COLOR.paper, prog(t, at(3, 3.3), at(3, 3.8)), { size: 60, spacing: 0, weight: 800, align: 'right' });
  },
});
// La carrocería se vuelve transparente y la cámara entra hasta el motor, detrás de los asientos.
const sXray = k3D({
  car: (t, s0, s1) => { const x = ease.inOut(prog(t, s0 + 0.5, s0 + 1.8)); return { xray: x, expo: 0.72, ap: 3, engine: x > 0.01 ? { crank: t * 5, tb: t * 8, heat: 0.6 } : null }; },
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [4, -4, 0], 0.35, 0.2, 280, 30), ok(s0 + 1.6, [16, -6, 0], 0.62, 0.3, 230, 30), ok(s1 + 0.35, [50, -12, 0], 0.7, 0.36, 92, 30)]),
  over: (t, s0) => { tag(t, 'MOTOR CENTRAL, DETRÁS DE LOS ASIENTOS', M, 150, s0 + 0.4); lines(t, ['Un sistema twincharger'], M, 246, 0, 84, s0 + 0.7, { maxW: 1200 }); },
});

// Cilindrada contenida: la cifra y las cuatro bocas de los cilindros.
function sDisplacement(t, s0, s1) {
  bg();
  const u = span(t, s0, s1);
  ctx.save(); zoomAbout(lerp(1.0, 1.03, ease.inOut(u)));
  tag(t, 'LOS INGENIEROS DE ABARTH Y LANCIA', M, 300, s0 + 0.15);
  lines(t, ['Un motor de', 'cilindrada contenida'], M, 410, 100, 92, s0 + 0.5, { maxW: 900 });
  const tv = at(6, 4.2);
  ctx.globalAlpha = ease.out(prog(t, tv, tv + 0.2));
  ctx.save(); ctx.font = FONT.display(900, 230); ctx.fillStyle = COLOR.yellow; ctx.textAlign = 'left'; ctx.fillText(fmt(lerp(1000, 1759, ease.outExpo(prog(t, tv, tv + 1.4)))), M - 8, 840); const wN = ctx.measureText('1.759').width; ctx.restore();
  ctx.globalAlpha = 1;
  label(ctx, 'cm³', M + wN + 30, 840, COLOR.paper, prog(t, tv + 0.9, tv + 1.4), { size: 72, spacing: 0, weight: 800 });
  label(ctx, 'APENAS', M, 590, DIM, prog(t, tv - 0.3, tv + 0.2), { size: 26, spacing: 6, weight: 700 });
  // Cuatro cilindros vistos desde arriba, en línea.
  for (let i = 0; i < 4; i++) {
    const p = ease.outExpo(prog(t, s0 + 0.9 + i * 0.12, s0 + 1.8 + i * 0.12));
    const cx = 1250 + i * 150, cy = 560;
    ctx.save(); ctx.globalAlpha = p; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 62 * p, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = p * 0.35; ctx.beginPath(); ctx.arc(cx, cy, 48 * p, 0, Math.PI * 2); ctx.stroke();
    // Cuatro válvulas por cilindro.
    ctx.globalAlpha = p * 0.8; ctx.fillStyle = COLOR.yellow;
    for (const [dx, dy] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 11 * ease.outExpo(prog(t, at(6, 4.2) + i * 0.08, at(6, 4.8) + i * 0.08)), 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 1.4, s0 + 2.0)); ctx.strokeStyle = COLOR.faint; ctx.lineWidth = 2;
  rr(ctx, 1160, 470, 630, 180, 26); ctx.stroke(); ctx.restore();
  label(ctx, '4 CILINDROS EN LÍNEA', 1160, 710, DIM, prog(t, s0 + 1.8, s0 + 2.3), { size: 24, spacing: 6, weight: 700 });
  ctx.restore();
}

// Coche 3D visto desde arriba, colocado en un punto de la pantalla (escala: anchura de mundo por píxel).
function topCar(x, y, ang, k, alpha = 1, t = 0, dist = 900) {
  if (alpha <= 0) return;
  G.off = null;
  const fov = 24, c = (2 * dist * Math.tan((fov * Math.PI) / 360)) / H;
  rigCar({ floor: false, expo: 0.8, ap: 0, pos: [(x - W / 2) * c, (y - H / 2) * c], rot: Math.PI - ang, roll: 0 });
  G.carRoot.scale.setScalar(G.car.k * k); G.carRoot.position.y = -20;
  setCam([0, dist, 0.01], [0, 0, 0], fov);
  ctx.save(); ctx.globalAlpha *= alpha; draw3D({ bloom: 0 }); ctx.restore();
  G.carRoot.scale.setScalar(G.car.k);
}
// La horquilla y la recta: respuesta inmediata y, tres segundos después, avalancha de potencia.
function sHairpin(t, s0, s1) {
  bg();
  const u = span(t, s0, s1);
  // Trazado: horquilla abajo a la izquierda y recta que sale hacia la derecha.
  const road = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI * 0.5 + (i / 24) * Math.PI; road.push([520 + 170 * Math.cos(a), 700 + 170 * Math.sin(a)]); }
  const P = poly([[960, 870], [700, 870], ...road, [700, 530], [1760, 530]]);
  const d = ease.inOut(prog(t, s0 + 0.1, s0 + 1.4));
  ctx.save();
  ctx.strokeStyle = 'rgba(232,233,230,0.12)'; ctx.lineWidth = 150; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  trace(ctx, P, d);
  ctx.strokeStyle = 'rgba(232,233,230,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([18, 16]);
  trace(ctx, P, d);
  ctx.restore();
  // El coche recorre el trazado: lento en la horquilla, explosivo en la recta.
  const tExit = at(6, 9.2), t3 = at(7, 0.0);
  const pos = (tt) => {
    const a = prog(tt, s0 + 1.2, tExit), b = prog(tt, tExit, t3 + 3.4);
    return 0.525 * ease.inOut(a) + 0.475 * (b ** 2.2);
  };
  const q = pos(t);
  const [cx, cy] = pointAt(P, q);
  const [nx, ny] = pointAt(P, Math.min(1, q + 0.004));
  const ang = Math.atan2(ny - cy, nx - cx);
  // Estela proporcional a la velocidad.
  const v = (pos(t) - pos(t - 0.1)) * 10;
  ctx.save();
  for (let k = 1; k <= 10; k++) {
    const [tx, ty] = pointAt(P, Math.max(0, q - k * v * 0.012));
    ctx.globalAlpha = 0.45 * (1 - k / 11); ctx.fillStyle = COLOR.yellow;
    ctx.beginPath(); ctx.arc(tx, ty, 12 * (1 - k / 14), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  topCar(cx, cy, ang, 0.52, ease.out(prog(t, s0 + 0.5, s0 + 1.0)), t);
  // Mensajes: uno por momento.
  tag(t, 'A LA SALIDA DE UNA HORQUILLA EN MONTECARLO', M, 200, at(6, 7.6));
  lines(t, ['Respuesta instantánea'], M, 300, 0, 88, at(6, 8.2), { exit: [t3 - 0.3, t3] });
  lines(t, ['Una avalancha', 'de caballos'], M, 300, 92, 88, t3 + 0.1, { colors: [COLOR.paper, COLOR.yellow] });
  // Cota de tres segundos sobre la recta.
  const dp = ease.inOut(prog(t, t3 - 0.2, t3 + 0.8));
  if (dp > 0) {
    ctx.save(); ctx.globalAlpha = dp;
    dimLine(820, lerp(820, 1640, dp), 420, 1, COLOR.yellow); ctx.fillStyle = COLOR.ink; ctx.fillRect(1175, 390, 110, 60); ctx.fillStyle = COLOR.yellow; ctx.font = FONT.display(800, 54); ctx.textAlign = 'center'; ctx.fillText('3 s', 1230, 439);
    ctx.restore();
  }
  void u;
}

// Gráfica sencilla: ejes, rótulos y curvas trazadas progresivamente.
function axes(t, x, y, w, h, appear, xl, yl) {
  ctx.save(); ctx.globalAlpha = appear;
  ctx.strokeStyle = 'rgba(232,233,230,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x, y); ctx.lineTo(x + w * ease.inOut(appear), y); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,233,230,0.08)';
  for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x, y - (h * i) / 4); ctx.lineTo(x + w, y - (h * i) / 4); ctx.stroke(); }
  ctx.restore();
  label(ctx, xl, x + w, y + 46, DIM, appear, { size: 22, spacing: 5, weight: 700, align: 'right' });
  label(ctx, yl, x, y - h - 22, DIM, appear, { size: 22, spacing: 5, weight: 700 });
}
function curve(x, y, w, h, fn, p, color, width = 6, dash = null) {
  if (p <= 0) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  const n = 120;
  for (let i = 0; i <= n * p; i++) { const u = i / n; const px = x + u * w, py = y - fn(u) * h; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.stroke(); ctx.restore();
  const u = p, px = x + u * w, py = y - fn(u) * h;
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, width * 1.4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// Curvas de presión de soplado frente al régimen (formas cualitativas, sin cifras inventadas).
const BOOST = {
  turbo: (u) => clamp((u - 0.45) / 0.3) ** 1.6 * 0.92,
  roots: (u) => clamp(u / 0.08) * (0.62 - 0.22 * clamp((u - 0.55) / 0.45) ** 1.4),
  twin: (u) => Math.max(BOOST.roots(u) * (1 - clamp((u - 0.5) / 0.2)), 0) + BOOST.turbo(u) * clamp((u - 0.35) / 0.2) + 0.0,
};

// Plano dividido: el componente en 3D a la izquierda y su comportamiento a la derecha.
const kSplit3 = (o) => (t, s0, s1) => {
  studio(); G.off = null;
  rig(o.state(t, s0, s1));
  o.cam(t, s0, s1);
  draw3D();
  vignette(ctx, 0, 0, W, H, 0.4);
  const gx = 1100, gy = 800, gw = 660, gh = 420;
  axes(t, gx, gy, gw, gh, ease.out(prog(t, s0 + 0.4, s0 + 1.1)), 'RÉGIMEN', o.yl ?? 'PRESIÓN DE SOPLADO');
  o.chart(t, s0, s1, gx, gy, gw, gh);
  tag(t, o.tag, M, 170, s0 + 0.15);
  lines(t, o.title, M, 270, 92, 84, o.tt ?? s0 + 0.4, { maxW: 860 });
  o.over?.(t, s0, s1);
};
const sLag = kSplit3({
  tag: 'UN TURBOCOMPRESOR GRANDE', title: ['Caudal arriba,', 'retardo abajo'], tt: at(10, 0.2),
  state: (t, s0) => ({ tb: integ(t, s0, (x) => lerp(0.5, 16, prog(x, at(10, 1.5), at(10, 4.5)) ** 2)), heat: lerp(0.2, 1, prog(t, at(10, 1.5), at(10, 4.5))), vis: { eng: false, vx: false, pipes: false, stand: false, cables: false }, floor: false, cut: { tb: lerp(60, TB.x, ease.inOut(prog(t, s0 + 1.2, s0 + 2.4))) } }),
  cam: (t, s0, s1) => orbit([TB.x, TB.y - 1, (TB.zc + TB.zt) / 2], lerp(0.75, 1.35, ease.inOut(span(t, s0, s1))), 0.2, 82, 28, -0.23, 0.13),
  chart: (t, s0, s1, x, y, w, h) => {
    curve(x, y, w, h, BOOST.turbo, ease.inOut(prog(t, s0 + 1.0, at(10, 3.5))), COLOR.fire);
    const p = ease.out(prog(t, at(10, 1.2), at(10, 1.8)));
    if (p > 0) { ctx.save(); ctx.globalAlpha = p * 0.14; ctx.fillStyle = COLOR.red; ctx.fillRect(x, y - h, w * 0.45, h); ctx.restore(); }
    label(ctx, 'RETARDO', x + 30, y - h + 40, COLOR.red, p, { size: 26, spacing: 6, weight: 800 });
  },
});
const sRootsLag = kSplit3({
  tag: 'UN COMPRESOR VOLUMÉTRICO', title: ['Responde desde', 'el ralentí'], tt: at(11, 0.3),
  state: (t, s0) => ({ crank: integ(t, s0, () => 3.4), clutch: 1, cut: { vxr: lerp(4, VX.x1 - 2.5, ease.inOut(prog(t, s0 + 0.8, s0 + 1.8))) }, floor: false, flows: { rotor: [t * 0.5, prog(t, s0 + 1.6, s0 + 2.2)], rotor2: [t * 0.5 + 0.1, prog(t, s0 + 1.6, s0 + 2.2)] },
    vis: { eng: false, tb: false, pipes: false, stand: false, cables: false } }),
  cam: (t, s0, s1) => orbit([-16, VX.cy, VX.cz], lerp(0.8, 1.35, ease.inOut(span(t, s0, s1))), 0.18, 78, 28, -0.23, 0.13),
  chart: (t, s0, s1, x, y, w, h) => {
    curve(x, y, w, h, BOOST.turbo, 1, 'rgba(238,122,30,0.3)', 4, [10, 10]);
    curve(x, y, w, h, BOOST.roots, ease.inOut(prog(t, s0 + 0.9, at(12, 2.6))), COLOR.yellow);
    const p = ease.out(prog(t, at(12, 0.8), at(12, 1.4)));
    if (p > 0) { ctx.save(); ctx.globalAlpha = p * 0.14; ctx.fillStyle = COLOR.red; ctx.fillRect(x + w * 0.6, y - h, w * 0.4, h); ctx.restore(); }
    label(ctx, 'LASTRE TÉRMICO', x + w - 20, y - h + 40, COLOR.red, p, { size: 24, spacing: 5, weight: 800, align: 'right' });
    label(ctx, 'Y MECÁNICO', x + w - 20, y - h + 74, COLOR.red, p, { size: 24, spacing: 5, weight: 800, align: 'right' });
  },
});

// Dos nombres propios: tarjetas tipográficas sobre el taller.
function sNames(t, s0, s1) {
  bg();
  const u = span(t, s0, s1);
  photo('chasisTaller', 0, 0, W, H, { zoom: lerp(1.12, 1.04, ease.out(u)), fx: 0.5, fy: 0.5 }, { dark: 0.78, vig: 0.6, gray: true });
  tag(t, 'DETRÁS DE AQUELLA LOCURA', M, 230, s0 + 0.2);
  lines(t, ['Dos nombres propios'], M, 330, 0, 92, s0 + 0.5, { exit: [at(17, -0.5), at(17, -0.1)] });
  const card = (x, name, role, t0, t1) => {
    const p = ease.outExpo(prog(t, t0, t0 + 0.7));
    if (p <= 0) return;
    ctx.save(); ctx.globalAlpha = p;
    ctx.fillStyle = COLOR.yellow; ctx.fillRect(x, 520, 8, 300 * p);
    ctx.restore();
    lines(t, name, x + 50, 620, 104, 96, t0 + 0.1, { maxW: 700 });
    label(ctx, role[0], x + 52, 790, DIM, prog(t, t1, t1 + 0.5), { size: 34, spacing: 0, weight: 600 });
    label(ctx, role[1], x + 52, 836, DIM, prog(t, t1 + 0.15, t1 + 0.65), { size: 34, spacing: 0, weight: 600 });
  };
  card(M, ['Cesare', 'Fiorio'], ['Director del', 'equipo Lancia'], at(17, -0.1), at(18, 1.4));
  card(1000, ['Claudio', 'Lombardi'], ['Director técnico', 'de Abarth'], at(19, 0.1), at(20, 0.2));
}

// 1984–1985: el 037 de tracción trasera frente al 205 T16 de tracción integral (vista en planta).
function sRivals(t, s0, s1) {
  bg();
  const tv = at(21, 5.8);
  tag(t, 'FIORIO HABÍA SUFRIDO EN 1984 Y 1985', M, 170, s0 + 0.2);
  const d1 = ease.inOut(prog(t, s0 + 0.5, s0 + 2.2)), d2 = ease.inOut(prog(t, at(21, 4.6), at(21, 6.4)));
  drawPlan(t, { cx: 520, cy: 600, scale: 0.52, rot: -Math.PI / 2, draw: d1, layout: 'lancia', drive: 'rwd', power: prog(t, at(21, 9), at(21, 10)), flow: COLOR.yellow, wing: true, dim: 0 });
  drawPlan(t, { cx: 1400, cy: 600, scale: 0.52, rot: -Math.PI / 2, draw: d2, layout: '205', drive: 'awd', power: prog(t, tv, tv + 1), flow: COLOR.red, wing: false });
  label(ctx, 'LANCIA 037', 520, 960, COLOR.paper, prog(t, s0 + 1.2, s0 + 1.7), { size: 34, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'TRACCIÓN TRASERA', 520, 1006, DIM, prog(t, at(21, 10.4), at(21, 11)), { size: 24, spacing: 5, weight: 700, align: 'center' });
  label(ctx, 'PEUGEOT 205 T16', 1400, 960, COLOR.paper, prog(t, at(21, 5.0), at(21, 5.5)), { size: 34, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'TRACCIÓN INTEGRAL', 1400, 1006, COLOR.red, prog(t, at(22, 0.4), at(22, 1.0)), { size: 24, spacing: 5, weight: 700, align: 'center' });
  lines(t, ['Cuestión de supervivencia'], M, 300, 0, 84, at(23, 0.0), { maxW: 1300 });
}

// La orden de Fiorio.
const sOrder = kPhoto3({ img: 's4Salto', tag: 'CARTA BLANCA A LOMBARDI · UNA ÚNICA ORDEN', title: ['Recuperar el trono', 'para Italia'], tt: at(25, 0.6), size: 108, fy: 0.45, dark: 0.45,
  label: 'A cualquier precio', labelT: at(25, 3.2) });
const sLombardi = kPhoto3({ img: 'culata', tag: 'CLAUDIO LOMBARDI', title: ['Un genio de', 'la termodinámica'], tt: at(27, 0.0), size: 104, fy: 0.5, dark: 0.55,
  label: 'Más tarde, motores de Fórmula 1 para Ferrari', labelT: at(27, 3.0) });

// Un paso más allá: el aire y el par.
function sBeyond(t, s0, s1) {
  bg();
  const u = span(t, s0, s1);
  ctx.save(); zoomAbout(lerp(1.0, 1.03, ease.inOut(u)));
  tag(t, 'EL ESQUEMA DE PEUGEOT O AUDI', M, 300, s0 + 0.2);
  lines(t, ['No bastaba con copiar'], M, 410, 0, 104, at(28, 0.5), { exit: [at(29, -0.4), at(29, -0.05)] });
  lines(t, ['Un paso más allá'], M, 410, 0, 104, at(29, 0.0));
  const col = (x, a, b, t0) => {
    const p = ease.outExpo(prog(t, t0, t0 + 0.7));
    ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = COLOR.yellow; ctx.fillRect(x, 560, 300 * p, 6); ctx.restore();
    label(ctx, a, x, 650, DIM, prog(t, t0 + 0.1, t0 + 0.6), { size: 28, spacing: 6, weight: 700 });
    lines(t, [b], x, 760, 0, 96, t0 + 0.2, { maxW: 700 });
  };
  col(M, 'LA GESTIÓN DEL', 'Aire', at(29, 1.5));
  col(900, 'LA ENTREGA DE', 'Par', at(29, 2.9));
  ctx.restore();
}
