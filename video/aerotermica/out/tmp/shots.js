
// ---------------------------------------------------------------------------
// Planos. Radiador: borde inferior en el morro; tumbado ~55° hacia atrás en el Rally1.
const RAD = { pivot: [1930, 240], L: 470, th: 60 };
const TILT = 0.95;
const IC = { pivot: [2070, 250], L: 300, th: 46, ang: 0.25 };
const OILC = { pivot: [1620, 236], L: 170, th: 40, ang: 1.45 };
const camAt = (x, y, sx, sy, s) => ({ cx: sx - x * s, gy: sy + y * s, s });
// Flujo por el radiador tumbado: entra por la parrilla, lo atraviesa y sube hacia las lamas del capó.
const AIR_IN = [[2700, 400], [2400, 405], [2150, 410], [1840, 430]];
const AIR_UP = [[1740, 380], [1600, 430], [1490, 580], [1460, 760], [1450, 940], [1420, 1080]];
const AIR_UP2 = [[1700, 300], [1540, 370], [1380, 560], [1330, 760], [1300, 900], [1260, 1020]];
const AIR_UP3 = [[1800, 470], [1660, 560], [1580, 700], [1560, 860], [1540, 990]];
// Con el radiador vertical, el aire caliente choca con el motor y vuelve hacia delante.
const BOUNCE = [[[1925, 470], [1650, 480], [1420, 520], [1450, 640], [1680, 660], [1890, 600]], [[1925, 330], [1640, 330], [1420, 380], [1470, 300], [1700, 270], [1880, 300]]];

function noseRadiator(t, o, ang, { heat = 0.65, hole = 0, ic = 0, oil = 0, engine = 1 } = {}) {
  drawInternals(t, o, { engine, gearbox: engine * 0.8, cabin: 0 });
  if (ic > 0) drawCoreMM(t, o, { ...IC, heat: 0.4, appear: ic, tubes: 9, color: '#4A4F56' });
  if (oil > 0) drawCoreMM(t, o, { ...OILC, heat: 0.5, appear: oil, tubes: 5 });
  return drawCoreMM(t, o, { ...RAD, ang, heat, hole });
}

// Rótulos de pantalla sobre la imagen (tag + titular) a la izquierda, con velo.
function leftScrim(w = 900, a = 0.92) { scrim(w, a); }

// ---------------------------------------------------------------------------
// Apertura.
function sIdent(t) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, 0.05, 0.6));
  const w = 600, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a;
  zoomAbout(lerp(1.05, 1.0, ease.outExpo(prog(t, 0.05, 2.2))));
  ctx.drawImage(lg, W / 2 - w / 2, 320 - h / 2, w, h);
  ctx.restore();
  revealText(ctx, 'La ingeniería aerodinámica', W / 2, 750, FONT.display(800, 96), COLOR.paper, prog(t, 0.55, 1.3), { align: 'center', stagger: 0.014 });
  revealText(ctx, 'y térmica oculta en el rally', W / 2, 856, FONT.display(800, 96), COLOR.paper, prog(t, 0.75, 1.5), { align: 'center', stagger: 0.014 });
  stripesH(ctx, 910, 10, prog(t, 1.05, 1.75), 0, { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// La potencia se evapora: la barra de 500 CV pierde su extremo, que sube convertido en calor.
function sEvaporate(t, s0, s1) {
  bg(); dots(0.03);
  const x0 = M, x1 = W - M, y = 720, h = 64;
  const ap = ease.out(prog(t, s0 + 0.1, s0 + 0.7));
  const loss = 0.24 * ease.inOut(prog(t, s0 + 0.9, s1 - 0.2));
  const xe = lerp(x0, x1, 1 - loss);
  ctx.save(); ctx.globalAlpha = ap;
  ctx.fillStyle = 'rgba(232,233,230,0.08)'; ctx.fillRect(x0, y, x1 - x0, h);
  ctx.fillStyle = COLOR.yellow; ctx.fillRect(x0, y, (x1 - x0) * ease.out(prog(t, s0 + 0.1, s0 + 0.8)) - (x1 - xe), h);
  ctx.restore();
  // Fragmentos que se desprenden y suben como bruma de calor.
  const R = rng(17);
  for (let i = 0; i < 90; i++) {
    const fx = R(), born = s0 + 0.9 + (1 - fx) * (s1 - s0 - 1.1);
    const xx = lerp(x0, x1, 1 - 0.24 * fx);
    if (xx < xe || t < born) continue;
    const u = clamp((t - born) / 1.8);
    const yy = y + R() * h - u * 380 - R() * 40;
    const sw = Math.sin(u * 6 + i) * 18 * u;
    ctx.save(); ctx.globalAlpha = (1 - u) * 0.9;
    ctx.fillStyle = u < 0.25 ? COLOR.yellow : u < 0.6 ? COLOR.fire : COLOR.red;
    const sz = lerp(10, 3, u);
    ctx.fillRect(xx + sw, yy, sz, sz * 1.6);
    ctx.restore();
  }
  heatHaze(t, xe - 40, x1, y, 420, ease.out(prog(t, s0 + 1.2, s0 + 2.2)) * 0.6, 7);
  label(ctx, 'POTENCIA', x0, y - 26, DIM, ap, { size: 22, spacing: 6, weight: 700 });
  label(ctx, '500 CV', x0, y + h + 56, COLOR.paper, ap, { size: 34, spacing: 2, weight: 800 });
  side(t, 'POR CULPA DE LA TERMODINÁMICA', ['Se evapora'], at(2) + 0.1, { y: 330, size: 140, maxW: 1200 });
}

// 500 caballos, tierra y más de 30 grados.
function sConditions(t, s0, s1) {
  photo3D('yarisPolvo', t, s0, s1, { fx: 0.55, fy: 0.5, yaw: [-0.05, 0.02], zoom: [1.12, 1.03], dark: 0.45 });
  scrim(1000, 0.94);
  tag(t, 'CUANDO UN COCHE DE RALLY EXPRIME', M, 250, at(3) + 0.1);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(3, 0.6), at(3, 1.0)));
  counter(lerp(0, 500, ease.out(prog(t, at(3, 0.6), at(3, 1.8)))), M - 6, 470, 200, COLOR.paper, 'left', 3);
  ctx.restore();
  label(ctx, 'CABALLOS TÉRMICOS E HÍBRIDOS', M, 540, COLOR.yellow, prog(t, at(3, 1.4), at(3, 1.9)), { size: 26, spacing: 6, weight: 800 });
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(3, 3.6), at(3, 4.0)));
  ctx.font = FONT.display(800, 200); ctx.fillStyle = COLOR.fire; ctx.fillText('+30 °C', M - 6, 800); ctx.restore();
  label(ctx, 'GRADOS AMBIENTALES, EN UN TRAMO DE TIERRA', M, 870, COLOR.paper, prog(t, at(3, 4.0), at(3, 4.5)), { size: 26, spacing: 6, weight: 800 });
}

// Un grado de más: la centralita recorta la potencia.
function sDerate(t, s0) {
  bg(); dots(0.03);
  side(t, 'UN GRADO DE MÁS', ['Reducción automática', 'de potencia'], at(5, 3.4), { y: 250, size: 84, maxW: 760 });
  label(ctx, 'por software', M, 410, COLOR.yellow, prog(t, at(5, 4.4), at(5, 4.9)), { size: 40, spacing: 0, weight: 700 });
  const ap = ease.out(prog(t, s0 + 0.1, s0 + 0.7));
  const tb = lerp(0.62, 0.86, ease.inOut(prog(t, at(5, 0.4), at(5, 2.0))));
  const td = lerp(0.6, 0.85, ease.inOut(prog(t, at(5, 1.4), at(5, 3.0))));
  thermo(t, 260, 930, 380, tb, ap, 'BATERÍA HÍBRIDA', { thr: 0.8, valueStr: tb > 0.8 ? '+1 °C' : null });
  thermo(t, 680, 930, 380, td, ap, 'ACEITE DEL DIFERENCIAL', { thr: 0.8, valueStr: td > 0.8 ? '+1 °C' : null });
  // Potencia frente al tiempo: escalón de recorte cuando se supera el umbral.
  const gx = 980, gy = 330, gw = 800, gh = 470;
  const p = prog(t, s0 + 0.3, at(5, 6.0));
  axes(gx, gy, gw, gh, ease.out(prog(t, s0 + 0.2, s0 + 1.0)), { xl: 'TIEMPO', yl: 'POTENCIA' });
  const cutU = 0.45;
  const f = (u) => (u < cutU ? 0.86 : lerp(0.86, 0.46, ease.inOut(clamp((u - cutU) / 0.1))));
  plot(gx, gy, gw, gh, f, p, COLOR.yellow, 6);
  if (p > cutU) {
    refLine(gx + gw * cutU, gy, gx + gw * cutU, gy + gh, prog(t, at(5, 3.0), at(5, 3.6)), COLOR.red, 'CORTE POR SOFTWARE', { dy: -14 });
  }
  label(ctx, 'para evitar un incendio o una fusión catastrófica', gx, gy + gh + 110, DIM, prog(t, at(5, 6.6), at(5, 7.2)), { size: 34, spacing: 0, weight: 600 });
}

// No consiste solo en un radiador grande.
function sBigRad(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1120, gy: 900, s: 0.3 };
  const grow = ease.inOut(prog(t, s0 + 0.6, s1 - 0.4));
  drawRally1(t, { ...o, mode: 'xray', parts: () => { drawInternals(t, o, { engine: 1, gearbox: 0.8 }); drawCoreMM(t, o, { pivot: [1930, 240], L: lerp(470, 560, grow), th: lerp(60, 100, grow), ang: 0, heat: 0.6 }); } });
  side(t, 'LA GESTIÓN TÉRMICA EN EL WRC', ['No consiste solo en', 'un radiador grande'], at(6) + 0.2, { y: 250, size: 84, maxW: 900 });
}

// La guerra: más aire para refrigerar es menos carga aerodinámica.
function sWar(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1080, gy: 930, s: 0.29, wheelRot: -spinRot(t, s0, 0.6) };
  const open = 0.5 + 0.38 * Math.sin(Math.PI * 2 * ease.inOut(prog(t, at(7, 1.5), at(7, 7.5))));
  for (let k = 0; k < 6; k++) drawStream(t, o, streamline(70 + k * 115), { color: COLD, width: 2.5, appear: 0.55 * ease.out(prog(t, s0, s0 + 0.8)), speed: 1.2, phase: k * 13 });
  drawRally1(t, { ...o, mode: 'solid' });
  // Boca de la parrilla: crece con la demanda de refrigeración.
  const { X, Y } = carT(o);
  ctx.save(); ctx.fillStyle = `rgba(127,180,221,${0.25 + 0.5 * open})`; ctx.beginPath(); ctx.ellipse(X(2170), Y(370), 18, 60 * (0.5 + open), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // Carga aerodinámica: flechas hacia abajo sobre el alerón y el morro.
  const df = 1 - open * 0.8;
  for (const [x, y, k] of [[-1800, 1430, 1.2], [-600, 1320, 0.7], [1700, 830, 0.8]]) {
    const L = 160 * k * df + 20;
    arrowPath([[X(x), Y(y) - L - 30], [X(x), Y(y) - 20]], ease.out(prog(t, at(7, 0.8), at(7, 1.6))), COLOR.yellow, 7, 18);
  }
  meter(t, 1240, 200, 540, 0.25 + 0.7 * open, ease.out(prog(t, at(7, 0.6), at(7, 1.2))), 'REFRIGERACIÓN', COLD);
  meter(t, 1240, 300, 540, 0.15 + 0.8 * df, ease.out(prog(t, at(7, 0.8), at(7, 1.4))), 'CARGA AERODINÁMICA', COLOR.yellow);
  side(t, 'UNA GUERRA', ['Geométrica', 'y aerodinámica'], at(7) - 0.1, { y: 250, size: 92, maxW: 760 });
  label(ctx, 'sin destruir la carga que mantiene el coche pegado al suelo', M, 440, DIM, prog(t, at(7, 5.0), at(7, 5.5)), { size: 34, spacing: 0, weight: 600 });
}

// Rayos X: el barrido descubre el interior.
function allInternals(t, o, f = {}) {
  drawInternals(t, o, { engine: 1, gearbox: 0.8, cabin: 1, hybrid: 1, inverter: 1, diff: 1, ...f });
  drawCoreMM(t, o, { ...RAD, ang: TILT, heat: 0.6 });
  drawCoreMM(t, o, { ...IC, heat: 0.4, tubes: 9, color: '#4A4F56', appear: f.ic ?? 1 });
}
function sXray(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 960, gy: 880, s: 0.36, wheelRot: -spinRot(t, s0, 0.5) };
  const sx = lerp(-200, W + 200, ease.inOut(prog(t, s0 + 0.2, s1 - 0.3)));
  ctx.save(); ctx.beginPath(); ctx.rect(sx, 0, W, H); ctx.clip();
  drawRally1(t, { ...o, mode: 'solid' });
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, sx, H); ctx.clip();
  drawRally1(t, { ...o, mode: 'xray', parts: () => allInternals(t, o) });
  ctx.restore();
  ctx.save(); ctx.fillStyle = COLOR.yellow; ctx.fillRect(sx - 2, 0, 4, H); ctx.restore();
  tag(t, 'LOS COCHES DE RALLY MÁS AVANZADOS DEL PLANETA', M, 200, s0 + 0.2);
}

// ---------------------------------------------------------------------------
// Capítulo 1: el radiador inclinado.
function sStreetRad(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1500, 520, 1240, 640, 0.56);
  drawRally1(t, { ...o, mode: 'xray', street: true, parts: () => noseRadiator(t, o, 0, { heat: 0.55 }) });
  const air = ease.out(prog(t, at(11, 0.0), at(11, 0.8)));
  for (const y of [320, 450, 580]) flowMM(t, o, [[2900, y], [2400, y], [2000, y]], { color: COLD, width: 9, p: air, appear: air });
  if (air > 0) { const { X, Y } = carT(o); for (const y of [320, 450, 580]) shock(X(1995), Y(y), prog(t, at(11, 0.6), at(11, 1.3)), 70); }
  scrim(820, 0.9);
  side(t, 'UN COCHE DE CALLE O DE CIRCUITOS', ['Radiador vertical', 'frente al motor'], at(10) - 0.2, { y: 250, size: 84, maxW: 700 });
  label(ctx, 'recibe el impacto directo del aire frontal', M, 470, DIM, prog(t, at(11, 0.2), at(11, 0.7)), { size: 34, spacing: 0, weight: 600 });
}

function sTilt(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1550, 520, 1260, 620, 0.6);
  const ang = TILT * ease.inOut(prog(t, at(14, 0.6), at(14, 2.4)));
  let G;
  drawRally1(t, { ...o, mode: 'xray', parts: () => { G = noseRadiator(t, o, ang, { heat: 0.55 }); } });
  // Arco del ángulo de inclinación.
  const { X, Y } = carT(o);
  const px = X(RAD.pivot[0]), py = Y(RAD.pivot[1]);
  const ap = ease.out(prog(t, at(14, 0.6), at(14, 1.2)));
  ctx.save(); ctx.globalAlpha = ap; ctx.strokeStyle = 'rgba(232,233,230,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 360); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px, py, 240, -Math.PI / 2 - ang, -Math.PI / 2); ctx.stroke(); ctx.restore();
  scrim(820, 0.9);
  side(t, 'LOS INGENIEROS LO INCLINAN', ['Drásticamente', 'hacia atrás'], at(14) + 0.1, { y: 250, size: 92, maxW: 700 });
  label(ctx, 'por dos razones fundamentales', M, 470, COLOR.yellow, prog(t, at(14, 3.4), at(14, 3.9)), { size: 40, spacing: 0, weight: 700 });
}

// Trayectoria de una piedra con su punto de impacto (en pantalla).
function stoneFlight(t, tLaunch, tHit, from, hit, after, { rot = 6, size = 26, seed = 2 } = {}) {
  if (t < tLaunch) return;
  if (t < tHit) {
    const u = ease.inCubic ? ease.inCubic(prog(t, tLaunch, tHit)) : Math.pow(prog(t, tLaunch, tHit), 2);
    const x = lerp(from[0], hit[0], u), y = lerp(from[1], hit[1], u) - Math.sin(Math.PI * u) * 30;
    ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([6, 10]);
    ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(x, y); ctx.stroke(); ctx.restore();
    drawStone(x, y, size, u * rot, seed);
  } else if (after) {
    const u = ease.out(prog(t, tHit, tHit + 0.9));
    const x = lerp(hit[0], after[0], u), y = lerp(hit[1], after[1], u);
    ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([6, 10]);
    ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(hit[0], hit[1]); ctx.lineTo(x, y); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.globalAlpha = 1 - prog(t, tHit + 0.9, tHit + 1.6); drawStone(x, y, size, rot + u * 4, seed); ctx.restore();
  }
}

function sStone(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1700, 470, 1240, 600, 0.72);
  const tHit = at(20, 1.7);
  const hole = prog(t, tHit, tHit + 0.3);
  drawRally1(t, { ...o, mode: 'xray', parts: () => noseRadiator(t, o, 0, { heat: 0.55, hole }) });
  const { X, Y } = carT(o);
  const hit = [X(1990), Y(240 + 470 * 0.62)];
  stoneFlight(t, at(20, 0.4), tHit, [W + 60, hit[1] - 60], hit, null, { size: 28 });
  if (t >= tHit) { shock(hit[0], hit[1], prog(t, tHit, tHit + 0.6), 160); shock(hit[0], hit[1], prog(t, tHit + 0.12, tHit + 0.8), 90); }
  drips(t, tHit + 0.1, hit[0] - 20, hit[1] + 10, 1, 6);
  const level = 1 - ease.inOut(prog(t, at(21, 0.0), at(21, 3.0)));
  meter(t, 1300, 960, 480, level, ease.out(prog(t, tHit + 0.4, tHit + 1.0)), 'REFRIGERANTE', COLD, { valueStr: level < 0.2 ? 'VACÍO' : null });
  scrim(820, 0.9);
  side(t, 'SI EL RADIADOR ESTUVIERA VERTICAL', ['Perforado', 'en un segundo'], at(20, 2.0), { y: 250, size: 96, maxW: 700 });
  label(ctx, 'vaciando el circuito de refrigeración', M, 480, DIM, prog(t, at(21), at(21, 0.5)), { size: 34, spacing: 0, weight: 600 });
  label(ctx, 'en medio de un tramo', M, 530, DIM, prog(t, at(21, 0.4), at(21, 0.9)), { size: 34, spacing: 0, weight: 600 });
  pin(t, X(1960), Y(640), X(1960) - 120, Y(1000), 'PANELES DE ALUMINIO', at(20, 0.2));
}

function sDeflect(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1700, 470, 1240, 600, 0.72);
  let G;
  drawRally1(t, { ...o, mode: 'xray', parts: () => { G = noseRadiator(t, o, TILT, { heat: 0.55 }); } });
  const { X, Y } = carT(o);
  const Gm = radiatorGeom(RAD.pivot, RAD.L, RAD.th, TILT);
  const hp = Gm.P(RAD.L * 0.35, RAD.th);
  const hit = [X(hp[0]), Y(hp[1])];
  const n = Gm.n; // normal de la cara (hacia delante y arriba)
  const v = [-1, 0], d = v[0] * n[0] + v[1] * n[1];
  const r = [v[0] - 2 * d * n[0], v[1] - 2 * d * n[1]];
  const after = [hit[0] + r[0] * 520 * 0.72, hit[1] - r[1] * 520 * 0.72];
  const tHit = at(22, 1.0);
  stoneFlight(t, at(22, 0.1), tHit, [W + 60, hit[1]], hit, after, { size: 28, seed: 3 });
  if (t >= tHit) shock(hit[0], hit[1], prog(t, tHit, tHit + 0.5), 110);
  // Ángulo de incidencia.
  const ap = ease.out(prog(t, tHit, tHit + 0.5));
  if (ap > 0) { ctx.save(); ctx.globalAlpha = ap; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(hit[0], hit[1]); ctx.lineTo(hit[0] + n[0] * 200, hit[1] - n[1] * 200); ctx.stroke(); ctx.restore(); }
  meter(t, 1300, 960, 480, 1, ease.out(prog(t, s0 + 0.3, s0 + 0.9)), 'REFRIGERANTE', COLD, { valueStr: 'LLENO' });
  scrim(820, 0.9);
  side(t, 'AL INCLINARLO HACIA ATRÁS', ['Las piedras', 'rebotan'], at(22) + 0.1, { y: 250, size: 100, maxW: 700 });
  label(ctx, 'o impactan de refilón', M, 480, COLOR.yellow, prog(t, at(23, 0.6), at(23, 1.1)), { size: 40, spacing: 0, weight: 700 });
  label(ctx, 'salvando la integridad del sistema', M, 540, DIM, prog(t, at(24), at(24, 0.5)), { size: 34, spacing: 0, weight: 600 });
}

function sMassFlow(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1650, 560, 1250, 620, 0.64);
  // Ángulo: tumbado, de pie para enseñar el rebote y otra vez tumbado.
  const ang = TILT * (1 - ease.inOut(prog(t, at(26, -0.4), at(26, 0.4))) + ease.inOut(prog(t, at(28, -0.6), at(28, 0.2))));
  drawRally1(t, { ...o, mode: 'xray', parts: () => noseRadiator(t, o, ang, { heat: 0.7 }) });
  const { X, Y } = carT(o);
  // Centro de masas del radiador: baja al tumbarlo.
  const Gm = radiatorGeom(RAD.pivot, RAD.L, RAD.th, ang);
  const cm = Gm.P(RAD.L / 2, RAD.th / 2);
  const cma = ease.out(prog(t, at(25, 0.8), at(25, 1.4))) * (1 - prog(t, at(26, 0.2), at(26, 0.6)));
  if (cma > 0) {
    const x = X(cm[0]), y = Y(cm[1]);
    ctx.save(); ctx.globalAlpha = cma; ctx.fillStyle = COLOR.yellow;
    ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI / 2); ctx.lineTo(x, y); ctx.fill(); ctx.beginPath(); ctx.arc(x, y, 18, Math.PI, Math.PI * 1.5); ctx.lineTo(x, y); ctx.fill();
    ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    pin(t, x, y, x + 150, y + 180, 'CENTRO DE MASAS MÁS BAJO', at(25, 1.2), COLOR.yellow);
  }
  // Aire: con el radiador vertical rebota hacia delante; tumbado, sube limpio hacia el capó.
  const inA = ease.out(prog(t, at(26, 0.2), at(26, 0.8)));
  for (const y of [330, 470, 610]) flowMM(t, o, [[2900, y], [2450, y], [2050, y]], { color: COLD, width: 8, p: inA, appear: inA * (1 - prog(t, at(28, -0.4), at(28, 0))) });
  const bA = ease.out(prog(t, at(27, 0.4), at(27, 1.0))) * (1 - prog(t, at(28, -0.6), at(28, -0.2)));
  BOUNCE.forEach((pts) => flowMM(t, o, pts, { color: COLOR.red, width: 9, p: ease.out(prog(t, at(27, 0.4), at(27, 1.8))), appear: bA, speed: 1.6 }));
  if (bA > 0) label(ctx, 'REBOTA HACIA ADELANTE', X(1650), Y(1060), COLOR.red, bA, { size: 24, spacing: 6, weight: 800, align: 'center' });
  const uA = ease.out(prog(t, at(28, 0.2), at(28, 0.8)));
  flowMM(t, o, AIR_IN, { color: COLD, width: 9, p: uA, appear: uA });
  [AIR_UP, AIR_UP2, AIR_UP3].forEach((pts, i) => flowMM(t, o, pts, { color: HOTC, width: 9, p: ease.out(prog(t, at(28, 0.5 + i * 0.15), at(28, 2.0 + i * 0.15))), appear: uA }));
  if (uA > 0) label(ctx, 'GUIADO HACIA ARRIBA', X(1500), Y(1160), HOTC, uA, { size: 24, spacing: 6, weight: 800, align: 'center' });
  scrim(820, 0.9);
  side(t, 'LA SEGUNDA RAZÓN', ['Masas y flujo', 'de aire interno'], at(25) + 0.1, { y: 250, size: 92, maxW: 700 });
}

// ---------------------------------------------------------------------------
// Capítulo 2: las salidas del capó.
function sEscape(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1550, 600, 1240, 640, 0.58);
  drawRally1(t, { ...o, mode: 'xray', parts: () => noseRadiator(t, o, TILT, { heat: 0.7 }) });
  const a = ease.out(prog(t, s0 + 0.2, s0 + 0.8));
  flowMM(t, o, AIR_IN, { color: COLD, width: 9, p: a, appear: a });
  [AIR_UP, AIR_UP2, AIR_UP3].forEach((pts, i) => flowMM(t, o, pts.slice(0, -2), { color: HOTC, width: 9, p: ease.out(prog(t, s0 + 0.6 + i * 0.2, s0 + 2.4 + i * 0.2)), appear: a }));
  // ¿Por dónde? Interrogación bajo el capó.
  const { X, Y } = carT(o);
  const q = ease.out(prog(t, at(30, 3.6), at(30, 4.2)));
  if (q > 0) { ctx.save(); ctx.globalAlpha = q; ctx.font = FONT.display(800, 120); ctx.fillStyle = COLOR.paper; ctx.textAlign = 'center'; ctx.fillText('?', X(1350), Y(1150)); ctx.restore(); }
  scrim(820, 0.9);
  side(t, 'TODO EL AIRE QUE ATRAVIESA EL RADIADOR', ['Tiene que escapar', 'por alguna parte'], at(30) + 0.5, { y: 250, size: 86, maxW: 700 });
}

const UNDER_HOOD = [[2000, 300], [2150, 560], [1980, 770], [1500, 850], [940, 950], [860, 300]];
function sParachute(t, s0, s1) {
  bg(); dots(0.03);
  const pitch = -0.035 * ease.inOut(prog(t, at(33, 0.4), at(33, 2.0)));
  const o = { cx: 1000, gy: 900, s: 0.3, wheelRot: -spinRot(t, s0, 0.6) };
  ctx.save(); ctx.translate(o.cx + XR * o.s, o.gy); ctx.rotate(pitch); ctx.translate(-(o.cx + XR * o.s), -o.gy);
  for (let k = 0; k < 8; k++) drawStream(t, o, streamline(80 + k * 120), { color: COLD, width: 2.5, appear: 0.45, speed: 1.2, phase: k * 11 });
  drawRally1(t, { ...o, mode: 'xray', parts: () => {
    drawInternals(t, o, { engine: 1, gearbox: 0.8, cabin: 0.6 });
    drawCoreMM(t, o, { ...RAD, ang: TILT, heat: 0.75 });
    // Zona de alta presión estática bajo el capó.
    const pz = ease.out(prog(t, at(32, 0.0), at(32, 1.4)));
    if (pz > 0) {
      ctx.save(); ctx.globalAlpha = pz; fillMM(ctx, o, UNDER_HOOD, 'rgba(215,38,45,0.28)');
      const { X, Y } = carT(o);
      ctx.fillStyle = COLOR.red; ctx.font = FONT.display(800, 30); ctx.textAlign = 'center';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) ctx.fillText('+', X(1050 + i * 260 + j * 120), Y(420 + j * 230 + i * 30));
      ctx.restore();
    }
  } });
  const { X, Y } = carT(o);
  // Resistencia (paracaídas) y sustentación en el morro.
  const dA = ease.out(prog(t, at(33, 0.0), at(33, 0.8)));
  arrowPath([[X(2300), Y(600)], [X(2300) - 420 * dA, Y(600)]], dA, COLOR.red, 10, 26);
  arrowPath([[X(1700), Y(950)], [X(1700), Y(950) - 230 * dA]], prog(t, at(33, 0.6), at(33, 1.4)), COLOR.red, 10, 26);
  ctx.restore();
  label(ctx, 'FRENA EL COCHE', X(2300) - 210, Y(600) - 40, COLOR.red, prog(t, at(33, 0.4), at(33, 0.9)), { size: 24, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'LEVANTA EL MORRO', X(1700), Y(950) - 270, COLOR.red, prog(t, at(33, 1.0), at(33, 1.5)), { size: 24, spacing: 6, weight: 800, align: 'center' });
  side(t, 'SI SE QUEDARA ATRAPADO BAJO EL CAPÓ', ['Un paracaídas'], at(32, 2.4), { y: 250, size: 110, maxW: 900 });
  label(ctx, 'una zona de alta presión estática', M, 340, DIM, prog(t, at(32, 0.4), at(32, 0.9)), { size: 34, spacing: 0, weight: 600 });
}

function sVenturi(t, s0, s1) {
  bg(); dots(0.03);
  drawVenturi(t, { cx: 1000, cy: 560, w: 1500, h: 280, appear: ease.out(prog(t, s0 + 0.1, s0 + 0.7)), flow: ease.out(prog(t, s0 + 0.4, s0 + 1.0)), gauges: prog(t, at(38, 0.2), at(38, 2.0)) });
  label(ctx, 'AIRE RÁPIDO', 1000, 770, COLD, prog(t, at(37, 1.6), at(37, 2.1)), { size: 24, spacing: 6, weight: 800, align: 'center' });
  side(t, 'AIRE LIMPIO A GRAN VELOCIDAD', ['Efecto Venturi'], at(38) + 0.1, { y: 930, size: 110, maxW: 1000 });
  label(ctx, 'o de baja presión (succión)', 1080, 930, COLOR.yellow, prog(t, at(38, 1.2), at(38, 1.7)), { size: 44, spacing: 0, weight: 700 });
}

function sLouvres(t, s0, s1) {
  bg(); dots(0.03);
  drawLouvreSection(t, { cx: 960, cy: 700, w: 1640, appear: ease.out(prog(t, s0, s0 + 0.5)), outer: 1, suction: ease.inOut(prog(t, s0 + 0.5, s0 + 1.8)), press: 1 });
  label(ctx, 'BAJA PRESIÓN', W - M, 440, COLD, prog(t, s0 + 0.6, s0 + 1.1), { size: 24, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'AIRE CALIENTE DEL RADIADOR', W - M, 960, HOTC, prog(t, s0 + 0.9, s0 + 1.4), { size: 24, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'REJILLAS DEL CAPÓ', M, 780, DIM, prog(t, s0 + 0.4, s0 + 0.9), { size: 22, spacing: 6, weight: 700 });
  side(t, 'DESDE EL INTERIOR', ['Extrae el', 'aire caliente'], at(38, 4.4), { y: 230, size: 90, maxW: 900 });
}

function sPump(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 980, gy: 900, s: 0.32, wheelRot: -spinRot(t, s0, 0.6) };
  for (let k = 0; k < 8; k++) drawStream(t, o, streamline(80 + k * 120), { color: COLD, width: 2.5, appear: 0.5, speed: 1.3, phase: k * 7 });
  drawRally1(t, { ...o, mode: 'xray', louvres: HOTC, parts: () => { drawInternals(t, o, { engine: 1, gearbox: 0.8, cabin: 0.5 }); drawCoreMM(t, o, { ...RAD, ang: TILT, heat: 0.6, flow: 1 }); } });
  const a = ease.out(prog(t, s0 + 0.2, s0 + 0.8));
  flowMM(t, o, AIR_IN, { color: COLD, width: 6, p: 1, appear: a });
  [AIR_UP, AIR_UP2, AIR_UP3].forEach((pts) => flowMM(t, o, [...pts, [pts.at(-1)[0] - 500, pts.at(-1)[1] + 160]], { color: HOTC, width: 6, p: 1, appear: a }));
  side(t, 'UNA BOMBA EXTRACTORA NATURAL', ['Sin gastar', 'ni un solo caballo'], at(39, 1.2), { y: 250, size: 84, maxW: 760 });
  label(ctx, 'en ventiladores mecánicos', M, 470, DIM, prog(t, at(39, 3.6), at(39, 4.1)), { size: 36, spacing: 0, weight: 600 });
}

// ---------------------------------------------------------------------------
// Capítulo 3: la era híbrida.
const MGU = [-1080, 430, 105];
function drawMGU(o, appear, heat = 0) {
  const { X, Y } = carT(o);
  ctx.save(); ctx.globalAlpha *= appear;
  ctx.beginPath(); ctx.arc(X(MGU[0]), Y(MGU[1]), MGU[2] * o.s, 0, Math.PI * 2); ctx.fillStyle = heatCol(0.15 + 0.6 * heat); ctx.fill();
  ctx.strokeStyle = COLOR.line; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(X(MGU[0]), Y(MGU[1]), MGU[2] * o.s * 0.45, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function sHybridHeat(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(-1300, 620, 1300, 600, 0.62);
  const u = prog(t, s0, s1);
  const phase = Math.floor(u * 4) % 2; // 0 aceleración, 1 regeneración
  const heat = 0.2 + 0.7 * ease.inOut(u);
  drawRally1(t, { ...o, mode: 'xray', parts: () => { drawInternals(t, o, { hybrid: 1, inverter: 1, diff: 1, cabin: 0.4, hybridHeat: heat, invHeat: heat * 0.8 }); drawMGU(o, 1, heat * 0.9); } });
  const { X, Y } = carT(o);
  const from = [X(-1660), Y(700)], to = [X(MGU[0]), Y(MGU[1])];
  const pts = phase === 0 ? [from, [X(-1300), Y(560)], to] : [to, [X(-1300), Y(560)], from];
  flowLine(poly(catmull(pts, false, 10)), t, { color: phase === 0 ? COLOR.yellow : COLD, width: 10, speed: 1.6 });
  label(ctx, phase === 0 ? 'ACELERACIÓN' : 'FRENADA REGENERATIVA', X(-1300), Y(-80), phase === 0 ? COLOR.yellow : COLD, 1, { size: 26, spacing: 6, weight: 800, align: 'center' });
  pin(t, X(-1660), Y(870), X(-1660) - 80, Y(1100), 'BATERÍA', s0 + 0.3);
  pin(t, X(MGU[0]), Y(MGU[1] + MGU[2]), X(MGU[0]) + 120, Y(1000), 'MOTOR ELÉCTRICO', s0 + 0.5);
  heatHaze(t, X(-1850), X(-1470), Y(880), 260, heat * 0.8, 9);
  scrim(820, 0.9);
  side(t, 'UNA CANTIDAD MASIVA DE', ['Calor interno'], s0 + 0.3, { y: 250, size: 100, maxW: 700 });
}

function sNoseFull(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1700, 500, 1260, 620, 0.66);
  drawRally1(t, { ...o, mode: 'xray', parts: () => noseRadiator(t, o, TILT, { heat: 0.6, ic: ease.out(prog(t, at(44, 0.1), at(44, 0.6))), oil: ease.out(prog(t, at(44, 1.5), at(44, 2.0))) }) });
  const { X, Y } = carT(o);
  const Gm = radiatorGeom(RAD.pivot, RAD.L, RAD.th, TILT);
  const rp = Gm.P(RAD.L * 0.7, 0);
  pin(t, X(rp[0]), Y(rp[1]), X(rp[0]) - 60, Y(1150), 'RADIADOR DEL MOTOR TÉRMICO', s0 + 0.2);
  pin(t, X(2100), Y(480), X(2100) + 40, Y(1000), 'INTERCOOLERS', at(44, 0.2), COLOR.blue);
  pin(t, X(1560), Y(260), X(1560) - 60, Y(-80), 'ACEITE DE LA CAJA DE CAMBIOS', at(44, 1.6), COLOR.oil);
  scrim(760, 0.9);
  tag(t, 'RADIADOR, INTERCOOLERS Y ACEITE', M, 140, s0 + 0.1);
}

function sMoveRear(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1000, gy: 900, s: 0.33 };
  drawRally1(t, { ...o, mode: 'xray', parts: () => allInternals(t, o, { cabin: 0.5 }) });
  const { X, Y } = carT(o);
  // Un intercambiador viaja del morro a la trasera.
  const u = ease.inOut(prog(t, s0 + 0.6, s0 + 2.6));
  const x = lerp(X(1500), X(-1600), u), y = lerp(Y(700), Y(950), u) - Math.sin(Math.PI * u) * 120;
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.3, s0 + 0.7));
  ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(X(1500), Y(700)); ctx.quadraticCurveTo((X(1500) + x) / 2, Math.min(Y(700), y) - 160, x, y); ctx.stroke(); ctx.setLineDash([]);
  rr(ctx, x - 50, y - 30, 100, 60, 8); ctx.fillStyle = COLOR.yellow; ctx.fill();
  ctx.restore();
  side(t, 'LOS INGENIEROS TUVIERON QUE TRASLADAR', ['La refrigeración', 'a la retaguardia'], at(45) + 0.3, { y: 250, size: 84, maxW: 800 });
}

const SIDE_DUCT = [[-840, 700], [-1050, 760], [-1300, 900], [-1470, 930]];
const INV_DUCT = [[-840, 690], [-1000, 660], [-1180, 645]];
const FENDER_DUCT = [[-1600, 875], [-1640, 920], [-1690, 935]];
const HEX = { pivot: [-1760, 960], L: 290, th: 50, ang: -Math.PI / 2 };
function sRearDucts(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(-1250, 700, 1300, 580, 0.62);
  const d = ease.inOut(prog(t, s0 + 0.3, s0 + 2.0));
  const f = ease.out(prog(t, s0 + 1.6, s0 + 2.4));
  drawRally1(t, { ...o, mode: 'xray', sideIntake: COLD, fenderIntake: COLD, parts: () => {
    drawInternals(t, o, { hybrid: 1, inverter: 1, diff: 1, cabin: 0.4, hybridHeat: lerp(0.7, 0.35, f), invHeat: lerp(0.65, 0.3, f) });
    drawCoreMM(t, o, { ...HEX, heat: lerp(0.7, 0.4, f), tubes: 8 });
    drawDuct(t, o, smoothMM(SIDE_DUCT), { width: 80, p: d, flow: f, flowColor: COLD, hot: HOTC });
    drawDuct(t, o, smoothMM(INV_DUCT), { width: 64, p: d, flow: f, flowColor: COLD, hot: HOTC });
    drawDuct(t, o, smoothMM(FENDER_DUCT), { width: 60, p: d, flow: f, flowColor: COLD });
  } });
  const { X, Y } = carT(o);
  pin(t, X(-1060), Y(770), X(-1000), Y(1180), 'FIBRA DE CARBONO', s0 + 1.0);
  pin(t, X(-1620), Y(985), X(-1180), Y(1150), 'INTERCAMBIADOR', s0 + 2.2, COLOR.yellow);
  pin(t, X(-1660), Y(600), X(-1700), Y(-60), 'UNIDAD HÍBRIDA', s0 + 2.6);
  pin(t, X(-1300), Y(600), X(-1200), Y(-60), 'INVERSOR', s0 + 3.0);
  scrim(760, 0.9);
  side(t, 'A TRAVÉS DE', ['Conductos', 'internos'], at(48) + 0.1, { y: 250, size: 100, maxW: 620 });
  label(ctx, 'directamente hacia los intercambiadores de calor', M, 480, DIM, prog(t, at(49, 0.6), at(49, 1.1)), { size: 30, spacing: 0, weight: 600 });
}

function sThreshold(t, s0, s1) {
  bg(); dots(0.03);
  const gx = 820, gy = 330, gw = 960, gh = 500;
  axes(gx, gy, gw, gh, ease.out(prog(t, s0 + 0.2, s0 + 1.0)), { xl: 'TIEMPO', yl: 'TEMPERATURA DE LA BATERÍA' });
  const thr = 0.74;
  refLine(gx, gy + gh * (1 - thr), gx + gw, gy + gh * (1 - thr), prog(t, at(51, 0.2), at(51, 1.2)), COLOR.red, 'UMBRAL TÉRMICO CRÍTICO DE SEGURIDAD', { dy: -16 });
  const cooled = (u) => 0.18 + 0.44 * (1 - Math.exp(-u * 4)) + 0.03 * Math.sin(u * 18);
  const hot = (u) => 0.18 + 0.75 * (1 - Math.exp(-u * 2.6)) + 0.03 * Math.sin(u * 18);
  plot(gx, gy, gw, gh, hot, prog(t, at(51, 1.0), at(51, 3.2)), COLOR.red, 4, { dash: [12, 10] });
  plot(gx, gy, gw, gh, cooled, prog(t, s0 + 0.6, at(50, 3.6)), COLD, 6);
  label(ctx, 'CON REFRIGERACIÓN', gx + gw, gy + gh * (1 - cooled(1)) + 44, COLD, prog(t, at(50, 3.2), at(50, 3.7)), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'SIN ELLA', gx + gw * 0.78, gy + gh * (1 - hot(0.78)) - 26, COLOR.red, prog(t, at(51, 3.0), at(51, 3.5)), { size: 22, spacing: 6, weight: 800, align: 'right' });
  // Potencia: la centralita la recorta si se cruza el umbral.
  const dv = ease.inOut(prog(t, at(52, 1.4), at(52, 2.4)));
  meter(t, M, 720, 560, lerp(1, 0.45, dv), ease.out(prog(t, at(52, 0.2), at(52, 0.8))), 'POTENCIA', COLOR.yellow);
  label(ctx, 'REDUCCIÓN DE POTENCIA', M, 810, COLOR.red, prog(t, at(52, 2.2), at(52, 2.7)), { size: 24, spacing: 6, weight: 800 });
  label(ctx, 'POR SOBRECALENTAMIENTO', M, 846, COLOR.red, prog(t, at(52, 2.4), at(52, 2.9)), { size: 24, spacing: 6, weight: 800 });
  side(t, 'COMPONENTES DE ALTO VOLTAJE', ['Umbral', 'crítico'], at(50) + 0.2, { y: 250, size: 100, maxW: 600 });
}

// ---------------------------------------------------------------------------
// Capítulo 4: la toma de techo.
const CABIN_AIR = [[860, 260], [820, 960], [600, 1100], [200, 1265], [-1060, 1265], [-1190, 1210], [-1290, 760], [-1300, 260]];
function sPressurize(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1000, gy: 900, s: 0.34, wheelRot: -spinRot(t, s0, 0.5) };
  const pr = ease.inOut(prog(t, at(57, 0.0), at(57, 2.0)));
  // Polvo y humo de la tierra alrededor del coche (con semilla).
  const R = rng(44);
  for (let i = 0; i < 70; i++) {
    const x0 = lerp(-2600, 2600, R()), y0 = 80 + R() * 520, ph = R();
    const drift = ((t * 0.12 + ph) % 1) * 400;
    let x = x0 - drift, y = y0 + Math.sin(t + i) * 20;
    // Si el habitáculo está presurizado, el polvo no entra: se aparta de las juntas.
    const inside = x > -1250 && x < 820 && y > 230 && y < 1000;
    if (inside) y = lerp(y, 120 + (y % 80), pr);
    const { X, Y } = carT(o);
    ctx.save(); ctx.globalAlpha = 0.35 * ease.out(prog(t, s0, s0 + 0.6)); ctx.fillStyle = '#8B7A5E';
    ctx.beginPath(); ctx.arc(X(x), Y(y), 6 + R() * 10, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  drawRally1(t, { ...o, mode: 'xray', scoopEdge: COLD, parts: () => {
    drawInternals(t, o, { engine: 0.5, gearbox: 0.4, cabin: 1 });
    ctx.save(); ctx.globalAlpha = pr; fillMM(ctx, o, CABIN_AIR, 'rgba(127,180,221,0.16)'); ctx.restore();
    flowMM(t, o, [[300, 1345], [-150, 1340], [-300, 1240], [-400, 1100]], { color: COLD, width: 6, p: ease.out(prog(t, s0 + 0.3, s0 + 1.3)) });
  } });
  const { X, Y } = carT(o);
  // Presión hacia fuera en las juntas de las puertas.
  for (const [x, y] of [[850, 600], [-240, 400], [-240, 800], [-1100, 900]]) {
    const dir = x > 0 ? 1 : -1;
    arrowPath([[X(x), Y(y)], [X(x) + dir * 70 * (x === -240 ? 0 : 1), Y(y) + (x === -240 ? 70 : 0)]], ease.out(prog(t, at(57, 1.0), at(57, 1.8))), COLD, 5, 14);
  }
  pin(t, X(-240), Y(600), X(-240) + 90, Y(-40), 'JUNTAS DE LAS PUERTAS', at(57, 2.6));
  pin(t, X(-2300), Y(260), X(-2300) + 40, Y(-60), 'POLVO Y HUMO', at(57, 3.2), '#B8A37E');
  side(t, 'POR UN LADO', ['Presuriza', 'el habitáculo'], at(57) + 0.1, { y: 250, size: 96, maxW: 760 });
}

const ROOF_DUCT = [[-120, 1330], [-450, 1268], [-900, 1250], [-1150, 1160], [-1240, 950], [-1250, 720]];
const TRANS_DUCT = [[-300, 1250], [-320, 900], [-260, 420], [100, 330], [400, 360]];
const DCOOL = { pivot: [-1290, 520], L: 200, th: 50, ang: 0 };
function sRoofDuct(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1020, gy: 900, s: 0.34 };
  const d1 = ease.inOut(prog(t, at(60, 0.2), at(60, 2.2)));
  const d2 = ease.inOut(prog(t, at(60, 3.4), at(60, 5.4)));
  drawRally1(t, { ...o, mode: 'xray', scoopEdge: COLD, parts: () => {
    drawInternals(t, o, { engine: 0.6, gearbox: 1, cabin: 0.5, diff: 1, hl: d2 > 0.5 ? 'gearbox' : null, diffHeat: lerp(0.8, 0.4, d1) });
    drawCoreMM(t, o, { ...DCOOL, heat: lerp(0.8, 0.4, d1), tubes: 6, appear: ease.out(prog(t, at(60, 1.4), at(60, 2.0))) });
    drawDuct(t, o, smoothMM(ROOF_DUCT), { width: 70, p: d1, flow: ease.out(prog(t, at(60, 1.6), at(60, 2.4))) });
    drawDuct(t, o, smoothMM(TRANS_DUCT), { width: 56, p: d2, flow: ease.out(prog(t, at(60, 5.0), at(60, 5.8))) });
  } });
  const { X, Y } = carT(o);
  pin(t, X(-1290), Y(620), X(-1250), Y(-60), 'RADIADORES DEL DIFERENCIAL', at(60, 2.0), COLOR.yellow);
  pin(t, X(530), Y(400), X(530) + 60, Y(-50), 'LUBRICACIÓN DE LA TRANSMISIÓN', at(60, 5.2), COLOR.yellow);
  side(t, 'POR OTRO LADO', ['Aire fresco', 'y limpio'], at(58) + 0.1, { y: 250, size: 96, maxW: 760 });
}

// Turbulencia: remolinos con semilla que se desprenden de suelo, ruedas y carrocería.
function vortexField(t, o, region, n, seed, { color = COLOR.red, appear = 1, size = 90, drift = 900 } = {}) {
  if (appear <= 0) return;
  const R = rng(seed), { X, Y } = carT(o);
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ph = R(), y0 = lerp(region[1], region[3], R()), r = size * (0.5 + R() * 0.8), spin = (R() < 0.5 ? -1 : 1) * (3 + R() * 3);
    const u = (t * 0.45 + ph) % 1;
    const x = lerp(region[2], region[0], u) - u * drift * 0.2, y = y0 + Math.sin(u * 9 + i) * 40;
    ctx.globalAlpha = appear * Math.sin(Math.PI * u) * 0.8;
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let j = 0; j <= 30; j++) { const a = spin * t + j * 0.42; const rr_ = r * o.s * (j / 30); const px = X(x) + Math.cos(a) * rr_, py = Y(y) + Math.sin(a) * rr_; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  }
  ctx.restore();
}
function sCleanAir(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1000, gy: 900, s: 0.34, wheelRot: -spinRot(t, s0, 0.7) };
  const a = ease.out(prog(t, s0 + 0.1, s0 + 0.6));
  for (let k = 0; k < 5; k++) drawStream(t, o, streamline(120 + k * 110), { color: COLD, width: k === 0 ? 4 : 2.5, appear: a * (k === 0 ? 0.95 : 0.5), speed: 1.4, phase: k * 9 });
  vortexField(t, o, [-2600, 60, 1200, 200], 14, 3, { appear: a * ease.out(prog(t, at(62, 0.2), at(62, 0.8))), size: 80 });
  vortexField(t, o, [-200, 150, 1100, 700], 10, 5, { appear: a * ease.out(prog(t, at(63, -0.2), at(63, 0.4))), size: 110 });
  vortexField(t, o, [-3200, 300, -1950, 1300], 14, 7, { appear: a * ease.out(prog(t, at(63, 1.0), at(63, 1.6))), size: 150 });
  drawRally1(t, { ...o, mode: 'solid', scoopEdge: COLD });
  const { X, Y } = carT(o);
  pin(t, X(0), Y(1300), X(140), Y(1620), 'AIRE LIMPIO Y ESTABLE', s0 + 0.5, COLD);
  pin(t, X(300), Y(120), X(420), Y(-120), 'SUELO', at(62, 0.4), COLOR.red);
  pin(t, X(1100), Y(500), X(1250), Y(-120), 'RUEDAS DELANTERAS', at(63, -0.1), COLOR.red);
  pin(t, X(-2300), Y(700), X(-2300) + 40, Y(-120), 'REBUFO DE LA CARROCERÍA', at(63, 1.2), COLOR.red);
  side(t, 'EL AIRE DEL TECHO', ['Libre de', 'turbulencia'], s0 + 0.2, { y: 250, size: 96, maxW: 700 });
}

function sDiffCool(t, s0, s1) {
  bg(); dots(0.03);
  const fr = ease.inOut(prog(t, s0 + 0.4, s0 + 2.4));
  const cool = ease.inOut(prog(t, at(65, 4.0), at(65, 6.5)));
  drawClutchPack(t, { cx: 1250, cy: 620, s: 0.78, appear: ease.out(prog(t, s0, s0 + 0.6)), press: fr, oil: 0, torque: fr, labels: 0 });
  label(ctx, 'DISCOS DE FRICCIÓN', 1250 + 140 * 0.78, 620 + 330 * 0.78, COLOR.fire, prog(t, s0 + 0.8, s0 + 1.3), { size: 22, spacing: 6, weight: 800, align: 'center' });
  // El calor de la fricción en los discos y el aceite que lo enfría.
  const heat = fr * (1 - 0.6 * cool);
  ctx.save(); ctx.globalAlpha = heat * 0.75; ctx.fillStyle = heatCol(0.6 + 0.4 * heat); ctx.filter = 'blur(18px)'; ctx.fillRect(1250 - 0.78 * 190, 620 - 0.78 * 250, 0.78 * 470, 0.78 * 500); ctx.restore();
  for (let k = 0; k < 4; k++) arrowPath([[1060 + k * 120, 120], [1060 + k * 120, 320]], cool, COLD, 6, 18);
  label(ctx, 'AIRE DEL TECHO', 1240, 90, COLD, cool, { size: 22, spacing: 6, weight: 800, align: 'center' });
  thermo(t, 1790, 900, 420, 0.3 + 0.55 * heat, ease.out(prog(t, s0 + 0.6, s0 + 1.2)), 'ACEITE', { thr: 0.82 });
  side(t, 'DIFERENCIALES AUTOBLOCANTES', ['Fricción', 'extrema'], s0 + 0.3, { y: 250, size: 100, maxW: 600 });
  label(ctx, 'la zona más alta y estable', M, 470, DIM, prog(t, s0 + 0.3, s0 + 0.8), { size: 34, spacing: 0, weight: 600 });
  label(ctx, 'una densidad de flujo perfecta', M, 520, COLD, prog(t, at(65, 0.6), at(65, 1.1)), { size: 34, spacing: 0, weight: 600 });
}

// ---------------------------------------------------------------------------
// Capítulo 5: los frenos.
function sDisc800(t, s0, s1) {
  bg();
  const h = ease.inOut(prog(t, s0, s1 - 0.3));
  drawDiscFront(1300, 540, 360, { rot: spinRot(t, s0, 0.4), heat: 0.25 + 0.75 * h, vanes: 0 });
  drawCaliperFront(1300, 540, 360, -0.75, { heat: h * 0.3 });
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.3));
  counter(lerp(0, 800, ease.out(prog(t, s0, s1 - 0.2))), M - 6, 620, 240, heatCol(0.4 + 0.6 * h), 'left', 3);
  ctx.restore();
  label(ctx, 'GRADOS CENTÍGRADOS', M, 700, COLOR.paper, prog(t, s0 + 0.3, s0 + 0.8), { size: 30, spacing: 6, weight: 800 });
}

function sFade(t, s0, s1) {
  bg(); dots(0.03);
  const k = ease.inOut(prog(t, s0 + 0.6, s1 - 1.0));
  drawSection(t, { cx: 1320, cy: 560, s: 1.0, clamp: 1, heat: 0.5 + 0.45 * k, padHeat: 0.4 + 0.5 * k, fluidHeat: k, boil: prog(t, at(68, 1.2), at(68, 3.4)), heatPath: k, labels: prog(t, s0 + 0.5, s0 + 1.5) });
  side(t, 'FATIGA TÉRMICA DE LOS FRENOS', ['Brake fade'], at(68) + 0.3, { y: 250, size: 120, maxW: 700 });
  label(ctx, 'que el líquido de frenos hierva', M, 400, DIM, prog(t, at(68, 0.8), at(68, 1.3)), { size: 34, spacing: 0, weight: 600 });
  label(ctx, 'y las pastillas sufran fatiga térmica', M, 450, DIM, prog(t, at(68, 2.0), at(68, 2.5)), { size: 34, spacing: 0, weight: 600 });
}

function sBrakeDuct(t, s0, s1) {
  bg(); dots(0.03);
  const d = ease.inOut(prog(t, s0 + 0.4, s0 + 2.4));
  drawPlanNose(t, { cx: 1180, cy: 610, s: 0.5, appear: ease.out(prog(t, s0, s0 + 0.5)), ducts: d, flow: ease.out(prog(t, s0 + 2.0, s0 + 2.8)), heat: lerp(0.8, 0.45, ease.inOut(prog(t, s0 + 3.0, s1))) });
  pin(t, 1180 + 520 * 0.5, 610 - 650 * 0.5, 1560, 190, 'TOMAS FRONTALES', s0 + 0.6, COLD);
  pin(t, 1180 + 640 * 0.5, 610 - 160 * 0.5, 1660, 520, 'CONDUCTOS', s0 + 1.6);
  pin(t, 1180 + 700 * 0.5, 610 + 260 * 0.5, 1660, 900, 'CUBOS', s0 + 2.6, COLOR.yellow);
  side(t, 'EL AIRE FRÍO ES CAPTURADO', ['Del parachoques', 'a los cubos'], s0 + 0.2, { y: 250, size: 88, maxW: 700 });
}

function sVanes(t, s0, s1) {
  bg(); dots(0.03);
  drawVanedDisc(t, { cx: 1260, cy: 560, R: 380, rot: spinRot(t, s0, 0.12), heat: 0.7, cutaway: ease.inOut(prog(t, s0 + 0.4, s0 + 1.6)), flow: ease.out(prog(t, at(72) - 0.4, at(72) + 0.6)), appear: ease.out(prog(t, s0, s0 + 0.5)) });
  label(ctx, 'ALETAS INTERNAS', 1260 + 300, 560 + 440, DIM, prog(t, s0 + 1.4, s0 + 1.9), { size: 22, spacing: 6, weight: 800 });
  side(t, 'EL AIRE GOLPEA EL CENTRO DEL DISCO', ['Fuerza', 'centrífuga'], at(72) - 0.2, { y: 250, size: 110, maxW: 600 });
  label(ctx, 'sale disparado hacia el exterior', M, 500, COLD, prog(t, at(72, 1.6), at(72, 2.1)), { size: 34, spacing: 0, weight: 600 });
}

function sShields(t, s0, s1) {
  bg(); dots(0.03);
  const sh = prog(t, at(73, 1.6), at(73, 2.6));
  drawShieldScene(t, { cx: 1340, cy: 600, s: 0.92, heat: 0.95, shield: sh, waves: ease.out(prog(t, s0 + 0.2, s0 + 0.8)) });
  const P = (x, y) => [1340 + x * 0.92, 600 + y * 0.92];
  pin(t, ...P(-585, -330), P(-585, -440)[0], P(-585, -440)[1], 'DISCO', s0 + 0.4, COLOR.fire);
  pin(t, ...P(-110, 300), P(-110, 420)[0], P(-110, 420)[1], 'TITANIO Y FIBRA DE CARBONO', at(73, 2.4), COLOR.paper);
  pin(t, ...P(200, -260), P(160, -400)[0], P(160, -400)[1], 'PINZA DE ALUMINIO-LITIO', at(73, 3.4), COLOR.red);
  pin(t, ...P(115, 50), P(420, 300)[0], P(420, 300)[1], 'PISTONES', at(74, 1.6));
  label(ctx, 'sin arruinar el tacto hidráulico del pedal', M, 470, COLD, prog(t, at(74, 3.6), at(74, 4.1)), { size: 30, spacing: 0, weight: 600 });
  side(t, 'A ESTO SE LE SUMAN', ['Escudos', 'térmicos'], at(73, 1.0), { y: 250, size: 104, maxW: 560 });
}

// ---------------------------------------------------------------------------
// Cierre.
function sMission(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1000, gy: 950, s: 0.33 };
  drawRally1(t, { ...o, mode: 'wire', draw: ease.inOut(prog(t, s0 - 0.2, s0 + 1.5)), wheelA: 0.5 });
  // Regla milimétrica a lo largo del coche.
  const { X } = carT(o);
  const p = ease.out(prog(t, s0, s0 + 1.8));
  ctx.save(); ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 2;
  for (let x = -1950; x <= 2190; x += 50) {
    if ((x + 1950) / 4140 > p) break;
    const big = x % 500 === 0;
    ctx.beginPath(); ctx.moveTo(X(x), 1030); ctx.lineTo(X(x), 1030 - (big ? 26 : 12)); ctx.stroke();
  }
  ctx.restore();
  side(t, 'CADA MILÍMETRO TIENE', ['Una misión', 'termodinámica'], s0 + 0.05, { y: 250, size: 96, maxW: 900, colors: [COLOR.paper, COLOR.yellow] });
}

function sRecap(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 980, gy: 900, s: 0.37, wheelRot: -spinRot(t, s0, 0.5) };
  const h1 = ease.out(prog(t, at(77), at(77, 0.5))), h2 = ease.out(prog(t, at(78), at(78, 0.5))), h3 = ease.out(prog(t, at(79, 0.2), at(79, 0.7))), h4 = ease.out(prog(t, at(79, 1.6), at(79, 2.1)));
  drawRally1(t, { ...o, mode: 'xray', louvres: h2 > 0 ? HOTC : null, sideIntake: h3 > 0 ? COLD : null, fenderIntake: h3 > 0 ? COLD : null, scoopEdge: h4 > 0 ? COLD : null, parts: () => {
    drawInternals(t, o, { engine: 0.6, gearbox: 0.5, cabin: 0.4, hybrid: 0.6, diff: 0.6 });
    drawCoreMM(t, o, { ...RAD, ang: TILT, heat: 0.6, appear: 0.35 + 0.65 * h1 });
    if (h2 > 0) [AIR_UP, AIR_UP2].forEach((pts) => flowMM(t, o, pts, { color: HOTC, width: 6, appear: h2 }));
    drawDuct(t, o, smoothMM(SIDE_DUCT), { width: 70, p: h3, flow: h3 });
    drawDuct(t, o, smoothMM(ROOF_DUCT), { width: 64, p: h4, flow: h4 });
  } });
  const { X, Y } = carT(o);
  pin(t, X(1750), Y(380), X(1750) - 60, Y(-80), 'RADIADORES INCLINADOS', at(77), COLOR.yellow);
  pin(t, X(1450), Y(880), X(1450) - 60, Y(1500), 'SALIDAS EN EL CAPÓ', at(78), HOTC);
  pin(t, X(-1620), Y(880), X(-1620) + 60, Y(1600), 'TOMAS EN LAS ALETAS', at(79, 0.2), COLD);
  pin(t, X(-200), Y(1370), X(-200) + 40, Y(1700), 'CONDUCTOS DE TECHO', at(79, 1.6), COLD);
  tag(t, 'LA AERODINÁMICA NO BUSCA SOLO GENERAR AGARRE', M, 980 + 40, at(79, 3.6));
}

function sHero(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 960 + lerp(40, -40, prog(t, s0, s1)), gy: 860, s: 0.36, wheelRot: -spinRot(t, s0, 0.7) };
  const a = ease.out(prog(t, s0, s0 + 0.6));
  for (let k = 0; k < 10; k++) drawStream(t, o, streamline(60 + k * 110), { color: k < 2 ? COLOR.yellow : COLD, width: k < 2 ? 3.5 : 2.5, appear: a * 0.7, speed: 1.4, phase: k * 5, reveal: ease.inOut(prog(t, s0, s0 + 1.6)) });
  drawRally1(t, { ...o, mode: 'solid', louvres: HOTC, sideIntake: COLD, fenderIntake: COLD, scoopEdge: COLD });
  heatHaze(t, carT(o).X(1250), carT(o).X(1650), carT(o).Y(860), 180, a * 0.5, 13);
}

function sChannel(t, s0) {
  bg();
  const lg = A.logo;
  const la = ease.out(prog(t, s0 + 0.1, s0 + 0.8));
  const w = 720, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = la; ctx.drawImage(lg, W / 2 - w / 2, 360 - h / 2, w, h); ctx.restore();
  pill(t, 'Suscríbete', W / 2, 740, at(82) - 0.3, { press: at(82) + 0.4, color: COLOR.red, size: 42 });
  label(ctx, '¿Qué otro sistema oculto del WRC quieres que diseccionemos?', W / 2, 880, DIM, prog(t, at(84) + 0.2, at(84) + 0.7), { size: 40, spacing: 0, weight: 600, align: 'center' });
  label(ctx, 'Nos vemos en el próximo tramo', W / 2, 960, COLOR.paper, prog(t, at(85), at(85) + 0.5), { size: 44, spacing: 0, weight: 700, align: 'center' });
}

// ---------------------------------------------------------------------------
// Lista de montaje: [inicio, plano, transición de entrada].

const SHOTS = [
  [0, sIdent],
  [2.5, kClip({ seg: 'cos', from: 0.0, speed: 0.82, z: [1.0, 1.06], tag: 'EN EL AUTOMOVILISMO DE COMPETICIÓN', tagT: at(0) + 0.3, title: ['La potencia', 'no se pierde solo'], tt: at(1) + 0.2, size: 110, label: 'por falta de gasolina o por un fallo mecánico', labelT: at(1, 1.8) }), 'dissolve'],
  [at(2, -0.25), sEvaporate, 'whip'],
  [cut(3), sConditions, 'cube'],
  [cut(4), kType({ tag: 'EL CALOR SE CONVIERTE EN', tagT: at(4) + 0.1, title: ['El enemigo número uno', 'de la fiabilidad'], tt: at(4) + 0.6, size: 120, extra: (t, s0, s1) => heatHaze(t, 300, 1620, 1080, 600, 0.45 * ease.out(prog(t, s0, s0 + 0.8)), 21) }), 'slices'],
  [cut(5), sDerate, 'cube'],
  [cut(6), sBigRad, 'dissolve'],
  [cut(7), sWar, 'whip'],
  [cut(8), kPhoto3({ img: 'yarisNoche', fx: 0.5, fy: 0.55, yaw: [-0.05, 0.03], dark: 0.42, tag: 'HOY VAMOS A ABRIR', tagT: at(8) + 0.1, title: ['Las entrañas', 'de la refrigeración'], tt: at(8) + 0.9, size: 110, label: 'oculta en los coches de rally', labelT: at(8, 2.2) }), 'wipe'],
  [at(8, 3.0), sXray, 'dissolve'],
  [cut(9), sStreetRad, 'wipe'],
  [cut(12), kClip({ seg: 'p306', from: 0.0, speed: 0.9, tag: 'EN EL WRC, ESA CONFIGURACIÓN CLÁSICA ESTÁ', tagT: at(12) + 0.1, title: ['Prohibida por la', 'física del terreno'], tt: at(13) + 0.6, size: 104 }), 'whip'],
  [cut(14), sTilt, 'cube'],
  [cut(15), kPhoto3({ img: 'pumaPolvo', fx: 0.4, fy: 0.5, yaw: [0.05, -0.02], dark: 0.42, tag: 'LA PRIMERA RAZÓN', tagT: at(15) + 0.1, title: ['Protección', 'contra impactos'], tt: at(15) + 0.6, size: 120, label: 'rocas, montículos y terraplenes', labelT: at(17, 0.8) }), 'slices'],
  [cut(19), sStone, 'cube'],
  [cut(22), sDeflect, 'dissolve'],
  [cut(25), sMassFlow, 'cubeV'],
  [cut(29), kClip({ seg: 'sierra', from: 0.0, speed: 1, tag: 'AQUÍ ES DONDE', tagT: at(29) + 0.1, title: ['Aerodinámica y', 'termodinámica'], tt: at(29) + 0.5, size: 110, label: 'se dan la mano', labelT: at(29, 2.4) }), 'wipe'],
  [cut(30), sEscape, 'whip'],
  [cut(31), sParachute, 'cube'],
  [cut(34), kSplit({ img: 'rejillasCapo', side: 'right', fx: 0.5, fy: 0.5, z: [1.08, 1.0], tag: 'LA SOLUCIÓN DE LOS INGENIEROS', tagT: at(34) + 0.1, title: ['Salidas de aire', 'extractoras'], tt: at(34) + 0.6, size: 92, label: 'situadas sobre el capó', labelT: at(34, 3.6) }), 'slices'],
  [cut(35), kPhoto3({ img: 'cfd', fx: 0.5, fy: 0.5, yaw: [-0.05, 0.03], dark: 0.4, tag: 'NO SON SIMPLES AGUJEROS', tagT: at(35) + 0.1, title: ['Diseñadas', 'milimétricamente'], tt: at(36) + 0.1, size: 120, label: 'aprovechando la velocidad del aire exterior', labelT: at(36, 2.4) }), 'cube'],
  [cut(37), sVenturi, 'dissolve'],
  [at(38, 3.6), sLouvres, 'whip'],
  [cut(39), sPump, 'cube'],
  [cut(40), kClip({ seg: 'puma', from: 0.0, speed: 0.74, tag: 'LA ERA HÍBRIDA · 2022', tagT: at(40) + 0.1, title: ['El problema térmico', 'se multiplicó'], tt: at(41) + 0.1, size: 104 }), 'wipe'],
  [cut(42), kSplit({ img: 'bateria', side: 'right', fx: 0.5, fy: 0.55, z: [1.04, 1.0], tag: 'SUMINISTRADA POR COMPACT DYNAMICS', tagT: at(42, 1.6), title: ['Batería', 'de 3,9 kWh'], tt: at(42) + 0.2, size: 110 }), 'slices'],
  [at(42, 5.8), sHybridHeat, 'cube'],
  [cut(43), kPhoto3({ img: 'vanoMotor', fx: 0.5, fy: 0.5, yaw: [-0.05, 0.03], dark: 0.35, tag: 'EL MORRO DEL COCHE YA ESTÁ', tagT: at(43) + 0.1, title: ['Saturado'], tt: at(43) + 0.5, size: 150 }), 'whip'],
  [at(43, 2.5), sNoseFull, 'dissolve'],
  [cut(45), sMoveRear, 'cube'],
  [cut(46), kPhoto3({ img: 'pumaLateral', fx: 0.45, fy: 0.5, yaw: [0.05, -0.02], dark: 0.4, tag: 'LATERALES Y ALETAS TRASERAS DE LOS RALLY1', tagT: at(46) + 0.1, title: ['Pequeñas tomas', 'de aire discretas'], tt: at(47) + 0.1, size: 110 }), 'slices'],
  [cut(48), sRearDucts, 'cube'],
  [at(49, 3.4), kPhoto3({ img: 'yarisTrasera', fx: 0.4, fy: 0.45, yaw: [-0.05, 0.03], dark: 0.4, tag: 'INTERCAMBIADORES DE CALOR', tagT: at(49, 3.6), title: ['Unidad híbrida', 'e inversor'], tt: at(49, 3.9), size: 110 }), 'dissolve'],
  [cut(50), sThreshold, 'wipe'],
  [cut(53), kPhoto3({ img: 'tomaTecho', fx: 0.5, fy: 0.4, yaw: [-0.05, 0.03], dark: 0.4, tag: 'ESA CARACTERÍSTICA TOMA DE AIRE', tagT: at(53) + 0.1, title: ['En el techo'], tt: at(53) + 1.4, size: 140, label: 'que muchos confunden con una simple ventilación', labelT: at(54, 0.8) }), 'wipe'],
  [cut(55), kType({ tag: 'CUMPLE EN REALIDAD UNA', tagT: at(55) + 0.0, title: ['Doble función'], tt: at(55) + 0.4, size: 180, label: 'de ingeniería crítica', labelT: at(55, 1.6), stripes: true }), 'slices'],
  [cut(56), sPressurize, 'cube'],
  [cut(58), sRoofDuct, 'dissolve'],
  [cut(61), kClip({ seg: 'skoda', from: 2.2, speed: 0.9, tag: 'EL AIRE DEL TECHO ES', tagT: at(61) + 0.1, title: ['El más limpio', 'del coche'], tt: at(61) + 0.4, size: 120 }), 'whip'],
  [at(62, 0.7), sCleanAir, 'cube'],
  [cut(64), sDiffCool, 'dissolve'],
  [cut(66), kClip({ seg: 'noche', from: 0.0, speed: 0.8, tag: 'EL SISTEMA DE FRENOS VIVE EN', tagT: at(66, 1.6), title: ['Un infierno', 'constante'], tt: at(67) + 0.1, size: 130 }), 'wipe'],
  [at(67, 1.6), sDisc800, 'whip'],
  [cut(68), sFade, 'cube'],
  [cut(69), kPhoto3({ img: 'ductoFreno', fx: 0.3, fy: 0.5, yaw: [0.05, -0.02], dark: 0.4, tag: 'LOS INGENIEROS DISEÑAN', tagT: at(69) + 0.1, title: ['Una canalización', 'invisible'], tt: at(69) + 0.8, size: 110, label: 'desde el exterior', labelT: at(69, 2.8) }), 'slices'],
  [at(70, 0.1), sBrakeDuct, 'cube'],
  [at(70, 6.6), kPhoto3({ img: 'ductoManguera', fx: 0.4, fy: 0.5, yaw: [-0.05, 0.03], dark: 0.4, tag: 'CONDUCTOS DEDICADOS EXCLUSIVAMENTE', tagT: at(70, 6.8), title: ['A los cubos', 'de las ruedas'], tt: at(70, 7.0), size: 110 }), 'dissolve'],
  [cut(71), sVanes, 'whip'],
  [cut(73), sShields, 'cube'],
  [cut(75), kPhoto3({ img: 'alerones', fx: 0.5, fy: 0.4, yaw: [-0.05, 0.03], dark: 0.4, tag: 'EN EL WRC', tagT: at(75) + 0.1, title: ['Cada milímetro', 'de la carrocería'], tt: at(76) - 0.1, size: 120 }), 'wipe'],
  [at(76, 1.6), sMission, 'dissolve'],
  [cut(77), sRecap, 'dissolve'],
  [cut(80), kClip({ seg: 'bmw', from: 0.0, speed: 0.92, tag: 'SINO GOBERNAR', tagT: at(80) + 0.1, title: ['El flujo de aire', 'invisible'], tt: at(80, 0.9), size: 120, label: 'para mantener vivos los 500 caballos del motor', labelT: at(80, 3.2) }), 'whip'],
  [cut(81), sHero, 'dissolve'],
  [cut(82), sChannel, 'wipe'],
];

// Ventanas de uso de cada tramo de vídeo: para cargar sus fotogramas y para que la mezcla
// coloque el sonido real del coche (y baje la música) mientras se ven.
export const CLIP_USE = (() => {
  const out = [];
  SHOTS.forEach(([s0, fn], i) => {
    const s1 = SHOTS[i + 1]?.[0] ?? DURATION;
    if (fn.seg) out.push([s0 - 0.6, s1 + 0.6, fn.seg, s0, s1, fn.from ?? 0, fn.speed ?? 1]);
  });
  return out;
})();
