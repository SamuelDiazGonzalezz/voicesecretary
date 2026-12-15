// ---------------------------------------------------------------------------
// Escenas (1/2): entrada, la prohibición de las activas y el dilema de la suspensión.

function sIdent(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, 0.05, 0.7)) * (1 - ease.inOut(prog(t, s1 - 0.45, s1)));
  const w = 720, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a;
  zoomAbout(lerp(1.05, 1.0, ease.outExpo(prog(t, 0.05, 2.4))));
  ctx.drawImage(lg, W / 2 - w / 2, 330 - h / 2, w, h);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 1 - ease.inOut(prog(t, s1 - 0.45, s1));
  revealText(ctx, 'El secreto hidráulico oculto bajo', W / 2, 760, FONT.display(800, 92), COLOR.paper, prog(t, at(0) - 0.05, at(0) + 0.7), { align: 'center', stagger: 0.012 });
  revealText(ctx, 'el invencible Citroën Xsara WRC', W / 2, 866, FONT.display(800, 92), COLOR.paper, prog(t, at(0) + 1.6, at(0) + 2.3), { align: 'center', stagger: 0.012 });
  ctx.restore();
  stripesH(ctx, 930, 10, prog(t, at(0) + 2.2, at(0) + 2.9), prog(t, s1 - 0.5, s1 - 0.1), { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// Iconos de línea (sensor, ordenador, motor eléctrico, cable), para tachar lo que el sistema no usa.
function icon(kind, cx, cy, r, color = COLOR.paper, a = 1) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
  if (kind === 'sensor') {
    c.beginPath(); c.arc(cx, cy + r * 0.25, r * 0.22, 0, Math.PI * 2); c.fill();
    for (const k of [0.5, 0.8]) { c.beginPath(); c.arc(cx, cy + r * 0.25, r * k, -Math.PI * 0.8, -Math.PI * 0.2); c.stroke(); }
  } else if (kind === 'ecu') {
    rr(c, cx - r * 0.55, cy - r * 0.55, r * 1.1, r * 1.1, 10); c.stroke();
    rr(c, cx - r * 0.25, cy - r * 0.25, r * 0.5, r * 0.5, 4); c.stroke();
    for (let k = -2; k <= 2; k++) { const d = k * r * 0.2; c.beginPath(); c.moveTo(cx + d, cy - r * 0.55); c.lineTo(cx + d, cy - r * 0.8); c.moveTo(cx + d, cy + r * 0.55); c.lineTo(cx + d, cy + r * 0.8); c.moveTo(cx - r * 0.55, cy + d); c.lineTo(cx - r * 0.8, cy + d); c.moveTo(cx + r * 0.55, cy + d); c.lineTo(cx + r * 0.8, cy + d); c.stroke(); }
  } else if (kind === 'motor') {
    c.beginPath(); c.arc(cx, cy, r * 0.6, 0, Math.PI * 2); c.stroke();
    c.font = FONT.display(800, r * 0.6); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', cx, cy + 2);
    c.beginPath(); c.moveTo(cx + r * 0.6, cy); c.lineTo(cx + r * 0.95, cy); c.stroke();
    c.beginPath(); c.arc(cx, cy, r * 0.8, -0.9, -0.2); c.stroke();
  } else if (kind === 'cable') {
    c.beginPath(); c.moveTo(cx - r * 0.8, cy + r * 0.3); c.bezierCurveTo(cx - r * 0.3, cy - r * 0.8, cx + r * 0.3, cy + r * 0.8, cx + r * 0.8, cy - r * 0.3); c.stroke();
    rr(c, cx + r * 0.65, cy - r * 0.48, r * 0.3, r * 0.3, 4); c.fill();
  }
  c.restore();
}
function strike(cx, cy, r, p) {
  if (p <= 0) return;
  const c = ctx; c.save(); c.strokeStyle = COLOR.red; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(cx - r, cy - r); c.lineTo(lerp(cx - r, cx + r, ease.inOut(p)), lerp(cy - r, cy + r, ease.inOut(p))); c.stroke(); c.restore();
}

// «…que la propia física del fluido trabaje por ellos.» Un conducto con su corriente de aceite.
const FLUID_PATH = [[-80, 760], [300, 760], [520, 760], [700, 620], [900, 600], [1100, 600], [1300, 780], [1500, 800], [2000, 800]];
function sFluid(t, s0, s1) {
  bg(); dots(0.025);
  const P = poly(catmull(FLUID_PATH, false, 10));
  const d = ease.inOut(prog(t, s0 + 0.1, s0 + 1.6));
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = '#25282C'; ctx.lineWidth = 120; trace(ctx, P, d);
  ctx.strokeStyle = OIL_D; ctx.lineWidth = 104; trace(ctx, P, d);
  ctx.restore();
  if (d >= 1) {
    for (const [off, w, sp] of [[-30, 4, 0.9], [0, 6, 1.0], [30, 4, 0.9], [-15, 3, 1.1], [15, 3, 1.1]]) {
      const Q = poly(P.pts.map(([x, y], i, arr) => { const [x2, y2] = arr[Math.min(i + 1, arr.length - 1)], [x1, y1] = arr[Math.max(i - 1, 0)]; const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1; return [x - dy / L * off, y + dx / L * off]; }));
      flowLine(Q, t, { color: off === 0 ? '#FFD27A' : 'rgba(255,210,122,0.55)', width: w, speed: sp * 0.8, amount: ease.out(prog(t, s0 + 1.4, s0 + 2.2)), dash: [40, 34], offset: off * 7 });
    }
  }
  // Una rama al acumulador: el fluido trabaja contra el gas.
  const ap = ease.outExpo(prog(t, at(4, 1.0), at(4, 2.0)));
  if (ap > 0) {
    ctx.save(); ctx.globalAlpha = ap; ctx.strokeStyle = '#25282C'; ctx.lineWidth = 46; ctx.beginPath(); ctx.moveTo(1000, 600); ctx.lineTo(1000, 470); ctx.stroke(); ctx.strokeStyle = OIL_D; ctx.lineWidth = 34; ctx.stroke(); ctx.restore();
    drawAccum(t, 1000, 380, 110 * ap, { mem: 0.35 + 0.25 * Math.sin(t * 2.2), a: ap });
  }
  tag(t, 'LOS MEJORES INGENIEROS NO BAJAN LOS BRAZOS', M, 200, s0 + 0.2);
  lines(t, ['Que la física del fluido', 'trabaje por ellos'], M, 300, 96, 88, at(4, 0), { maxW: 1100 });
}

// «A principios de los años 2000, Citroën Sport escondió bajo la carrocería del Xsara WRC un sistema hidráulico…»
function sXsaraReveal(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1300, 0, 1000, 960, 0.36);
  const xr = ease.inOut(prog(t, at(6, 3.2), at(6, 4.4)));
  const slide = ease.outExpo(prog(t, s0, s0 + 1.4));
  ctx.save(); ctx.translate((1 - slide) * 260, 0); ctx.globalAlpha = slide;
  if (xr < 1) { ctx.save(); ctx.globalAlpha *= 1 - xr; drawXsara(t, o, { mode: 'solid' }); ctx.restore(); }
  if (xr > 0) { ctx.save(); ctx.globalAlpha *= xr; drawXsara(t, o, { mode: 'xray', internals: () => drawSideNet(t, o, { draw: ease.inOut(prog(t, at(6, 4.0), at(6, 6.4))), flow: 0.6 * Math.sin(t * 1.2), comp: [0.4 + 0.1 * Math.sin(t * 1.2), 0.4 - 0.1 * Math.sin(t * 1.2)], acc: [0.3 + 0.2 * Math.sin(t * 1.2), 0.3 - 0.2 * Math.sin(t * 1.2)] }) }); ctx.restore(); }
  ctx.restore();
  const swap = prog(t, at(6, 3.0), at(6, 3.4));
  ctx.save(); ctx.globalAlpha = 1 - swap;
  tag(t, 'PRINCIPIOS DE LOS AÑOS 2000 · CITROËN SPORT', M, 200, s0 + 0.3);
  lines(t, ['Citroën Xsara WRC'], M, 300, 96, 96, at(5, 0.4), { maxW: 1200 });
  ctx.restore();
  if (swap > 0) {
    tag(t, 'BAJO LA CARROCERÍA', M, 200, at(6, 3.3));
    lines(t, ['Un sistema hidráulico', 'interconectado'], M, 300, 92, 88, at(6, 3.5), { maxW: 1100, colors: [COLOR.paper, OIL] });
  }
}

// «…sin usar un solo sensor electrónico ni un actuador motorizado.»
function sNoSensor(t, s0, s1) {
  bg(); dots(0.025);
  const items = [['sensor', 'SENSOR ELECTRÓNICO', at(7, 0.9)], ['ecu', 'ORDENADOR', at(7, 1.6)], ['motor', 'ACTUADOR MOTORIZADO', at(7, 2.6)]];
  items.forEach(([k, name, t0], i) => {
    const cx = 480 + i * 480, cy = 660;
    const a = ease.out(prog(t, s0 + 0.2 + i * 0.15, s0 + 0.8 + i * 0.15));
    icon(k, cx, cy, 95, COLOR.paper, a * (1 - 0.5 * prog(t, t0 + 0.3, t0 + 0.8)));
    label(ctx, name, cx, cy + 190, DIM, a, { size: 24, spacing: 6, weight: 800, align: 'center' });
    strike(cx, cy, 120, prog(t, t0, t0 + 0.45));
  });
  tag(t, 'NI UNO SOLO', M, 200, s0 + 0.1, COLOR.red);
  lines(t, ['Sin sensores ni actuadores'], M, 300, 96, 92, s0 + 0.25, { maxW: 1400 });
}

// «…al menos hasta que la FIA decidió cerrar el grifo.» Una llave de paso que se cierra y corta el flujo.
function sTap(t, s0, s1) {
  bg(); dots(0.025);
  const close = ease.inOut(prog(t, at(10, 1.2), at(10, 2.2)));
  const cy = 720, cx = 960;
  const L = poly([[-40, cy], [cx - 70, cy]]), R = poly([[cx + 70, cy], [W + 40, cy]]);
  ctx.save(); ctx.lineCap = 'butt';
  for (const P of [L, R]) { ctx.strokeStyle = '#25282C'; ctx.lineWidth = 92; trace(ctx, P, 1); ctx.strokeStyle = OIL_D; ctx.lineWidth = 76; trace(ctx, P, 1); }
  ctx.restore();
  flowLine(L, t, { color: '#FFD27A', width: 8, speed: 1 - close * 0.95, amount: 1 - 0.6 * close, dash: [40, 34] });
  flowLine(R, t, { color: '#FFD27A', width: 8, speed: 1, amount: 1 - close, dash: [40, 34] });
  // Cuerpo de la llave y maneta.
  ctx.fillStyle = '#2B2E33'; rr(ctx, cx - 90, cy - 80, 180, 160, 24); ctx.fill(); ctx.strokeStyle = STEEL_L; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-close * Math.PI / 2);
  ctx.fillStyle = OIL_D; ctx.fillRect(-12, -60, 24, 120); ctx.restore();
  ctx.fillStyle = '#3A3E44'; ctx.fillRect(cx - 12, cy - 160, 24, 80);
  ctx.save(); ctx.translate(cx, cy - 165); ctx.rotate(-close * Math.PI / 2);
  ctx.fillStyle = COLOR.red; rr(ctx, -16, -16, 260, 32, 16); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#3A3E44'; ctx.beginPath(); ctx.arc(cx, cy - 165, 26, 0, Math.PI * 2); ctx.fill();
  tag(t, 'AL MENOS HASTA QUE…', M, 200, s0 + 0.1);
  lines(t, ['La FIA cerró el grifo'], M, 300, 96, 96, at(10, 0.6), { maxW: 1300 });
}

// «En los primeros años 90, los sistemas activos computerizados permitían variar la dureza, la altura y la actitud
// del coche en milisegundos según la velocidad, el ángulo de giro o la frenada.»
function sActive90(t, s0, s1) {
  bg(); dots(0.025);
  const cx = 960, cy = 690;
  const ea = ease.outExpo(prog(t, s0 + 0.3, s0 + 1.1));
  ctx.save(); ctx.globalAlpha = ea; icon('ecu', cx, cy, 110, COLOR.paper); ctx.restore();
  label(ctx, 'ORDENADOR', cx, cy + 170, DIM, ea, { size: 22, spacing: 6, weight: 800, align: 'center' });
  const outs = [['DUREZA', at(15, 2.0)], ['ALTURA', at(16, 0.2)], ['ACTITUD', at(16, 0.9)]];
  const ins = [['VELOCIDAD', at(16, 3.6)], ['ÁNGULO DE GIRO', at(17, 0.1)], ['FRENADA', at(17, 1.0)]];
  ins.forEach(([n, t0], i) => {
    const y = cy - 170 + i * 170, p = ease.inOut(prog(t, t0, t0 + 0.6));
    arrowPath([[560, y], [cx - 150, lerp(y, cy, 0.6)]], p, COLOR.gas, 4, 14);
    label(ctx, n, 530, y + 8, COLOR.gas, prog(t, t0, t0 + 0.4), { size: 26, spacing: 5, weight: 800, align: 'right' });
  });
  outs.forEach(([n, t0], i) => {
    const y = cy - 170 + i * 170, p = ease.inOut(prog(t, t0, t0 + 0.6));
    arrowPath([[cx + 150, lerp(y, cy, 0.6)], [1300, y]], p, COLOR.yellow, 4, 14);
    label(ctx, n, 1330, y + 8, COLOR.yellow, prog(t, t0 + 0.2, t0 + 0.6), { size: 26, spacing: 5, weight: 800 });
    // Barra que se mueve sin parar: el sistema corrige en milisegundos.
    const v = 0.5 + 0.35 * Math.sin(t * (5 + i * 1.7) + i);
    meter(t, 1330, y + 30, 260, v * prog(t, t0 + 0.3, t0 + 0.9), prog(t, t0 + 0.3, t0 + 0.9), '', COLOR.yellow, { h: 10, valueStr: '' });
  });
  const ms = ease.out(prog(t, at(16, 2.0), at(16, 2.6)));
  label(ctx, 'EN MILISEGUNDOS', cx, cy - 210, COLOR.paper, ms, { size: 24, spacing: 8, weight: 800, align: 'center' });
  tag(t, 'PRIMEROS AÑOS 90', M, 200, s0 + 0.1);
  lines(t, ['Suspensiones activas', 'computerizadas'], M, 300, 92, 88, s0 + 0.25, { maxW: 1000 });
}

// «Era extraordinariamente eficaz, pero disparaba los costes de desarrollo y alejaba los World Rally Cars de la base
// técnica de los coches de serie.»
function sCost(t, s0, s1) {
  bg(); dots(0.025);
  const x = 200, y = 480, w = 720, h = 420;
  const pa = prog(t, at(19, 0.2), at(19, 1.0));
  axes(x, y, w, h, pa, { xl: 'DESARROLLO', yl: 'COSTES' });
  plot(x, y, w, h, (u) => 0.08 + 0.9 * Math.pow(u, 3.2), ease.inOut(prog(t, at(19, 0.8), at(19, 2.6))), COLOR.red, 6);
  // Serie frente a WRC: dos barras que se separan.
  const sep = ease.inOut(prog(t, at(19, 3.0), at(19, 4.6)));
  const bx = 1120, by = 560;
  label(ctx, 'COCHE DE SERIE', bx, by - 20, DIM, prog(t, at(19, 2.8), at(19, 3.3)), { size: 22, spacing: 6, weight: 800 });
  label(ctx, 'WORLD RALLY CAR', bx, by + 180, COLOR.paper, prog(t, at(19, 2.8), at(19, 3.3)), { size: 22, spacing: 6, weight: 800 });
  ctx.save(); ctx.globalAlpha = prog(t, at(19, 2.8), at(19, 3.3));
  ctx.fillStyle = 'rgba(232,233,230,0.5)'; ctx.fillRect(bx, by, 300, 26);
  ctx.fillStyle = COLOR.paper; ctx.fillRect(bx + sep * 260, by + 200, 300, 26);
  ctx.strokeStyle = COLOR.red; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(bx + 300, by + 13); ctx.lineTo(bx + 300, by + 213); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  if (sep > 0.3) dimLine(bx + 300, bx + 300 + sep * 260, by + 290, prog(t, at(19, 4.0), at(19, 4.6)), COLOR.red, 'SE ALEJABA');
  const swap = prog(t, at(19, -0.2), at(19, 0.2));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'ERA', M, 200, s0 + 0.1); lines(t, ['Extraordinariamente eficaz'], M, 300, 96, 92, at(18, 0), { maxW: 1500 }); ctx.restore();
  if (swap > 0) { tag(t, 'PERO', M, 200, at(19, 0)); lines(t, ['Disparaba los costes'], M, 300, 96, 92, at(19, 0.1), { maxW: 1400, colors: [COLOR.paper] }); }
}

// «…el compromiso inevitable entre confort/absorción de baches y control del balanceo y el cabeceo.»
function sDilemma(t, s0, s1) {
  bg(); dots(0.025);
  const cx = 960, cy = 700;
  const ap = ease.outExpo(prog(t, s0 + 0.3, s0 + 1.2));
  // Balanza: el fiel se inclina de un lado a otro; nunca se llenan los dos platos a la vez.
  const tilt = 0.16 * Math.sin((t - s0) * 0.9) * ease.out(prog(t, at(22, 0.5), at(22, 1.5)));
  ctx.save(); ctx.globalAlpha = ap;
  ctx.fillStyle = '#2B2E33'; ctx.beginPath(); ctx.moveTo(cx - 60, cy + 180); ctx.lineTo(cx + 60, cy + 180); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
  ctx.translate(cx, cy); ctx.rotate(tilt);
  ctx.fillStyle = COLOR.paper; ctx.fillRect(-520, -6, 1040, 12);
  for (const sd of [-1, 1]) { ctx.fillStyle = sd < 0 ? COLOR.gas : COLOR.yellow; ctx.beginPath(); ctx.arc(sd * 520, 0, 16, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  const lp = prog(t, at(22, 1.0), at(22, 1.6)), rp = prog(t, at(22, 3.0), at(22, 3.6));
  const ly = cy - 520 * Math.sin(tilt), ry = cy + 520 * Math.sin(tilt);
  label(ctx, 'CONFORT', cx - 520, ly - 90, COLOR.gas, lp, { size: 34, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'ABSORCIÓN DE BACHES', cx - 520, ly - 48, DIM, lp, { size: 22, spacing: 6, weight: 700, align: 'center' });
  label(ctx, 'CONTROL', cx + 520, ry - 90, COLOR.yellow, rp, { size: 34, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'DE BALANCEO Y CABECEO', cx + 520, ry - 48, DIM, rp, { size: 22, spacing: 6, weight: 700, align: 'center' });
  tag(t, 'LOS INGENIEROS SE ENCONTRARON CON', M, 200, s0 + 0.1);
  lines(t, ['Un dilema clásico'], M, 300, 96, 96, at(21, 0.6), { maxW: 1300 });
}

// Carretera rota que avanza: altura del suelo (mm) en la posición x del coche.
const ROAD = (x, t, amp = 1) => amp * (150 * Math.max(0, Math.sin((x + t * 2600) / 520)) ** 6 + 60 * Math.sin((x + t * 2600) / 210 + 1.3) ** 8);
function drawRoad(o, t, amp, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.beginPath();
  for (let X = -40; X <= W + 40; X += 8) { const x = (X - o.cx) / o.s; const y = tY(o, ROAD(x, t, amp)); X === -40 ? ctx.moveTo(X, y) : ctx.lineTo(X, y); }
  ctx.lineTo(W + 40, H); ctx.lineTo(-40, H); ctx.closePath();
  ctx.fillStyle = '#16181C'; ctx.fill(); ctx.strokeStyle = 'rgba(232,233,230,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
}
function contactMark(o, x, ok, p) {
  if (p <= 0) return;
  const X = tX(o, x), Y = o.gy + 34;
  ctx.save(); ctx.globalAlpha *= p; ctx.fillStyle = ok ? COLOR.yellow : COLOR.red;
  rr(ctx, X - 46, Y - 5, 92, 10, 5); ctx.fill(); ctx.restore();
}

// «Si pones muelles y amortiguadores muy duros… pierdes tracción y comodidad en baches rotos.»
function sStiff(t, s0, s1) {
  bg(); dots(0.02);
  const o = camAt(1300, 0, 960, 900, 0.34);
  const amp = ease.inOut(prog(t, at(24, -0.6), at(24, 0.4)));
  drawRoad(o, t, amp);
  // Rígido: la carrocería sigue el punto más alto bajo cada eje y la otra rueda queda en el aire.
  const hr = ROAD(0, t, amp), hf = ROAD(WB, t, amp), lift = Math.max(hr, hf);
  const dy = [lift - hr, lift - hf];
  ctx.save(); ctx.translate(0, -lift * o.s);
  drawXsara(t, o, { mode: 'solid', rot: t * 9, shadow: 0 });
  ctx.restore();
  contactMark(o, 0, dy[0] < 8, 1); contactMark(o, WB, dy[1] < 8, 1);
  label(ctx, 'CONTACTO CON EL SUELO', 960, 1010, DIM, prog(t, at(24, 0.2), at(24, 0.8)), { size: 22, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'MUELLES Y AMORTIGUADORES MUY DUROS', M, 200, s0 + 0.1);
  lines(t, ['No se inclina,', 'pero pierde tracción'], M, 300, 92, 88, at(23, 0.6), { maxW: 1100, colors: [COLOR.paper, COLOR.red] });
}

// «Si los haces blandos para copiar el terreno en tierra, el coche balancea y cabecea en exceso.»
function sSoft(t, s0, s1) {
  bg(); dots(0.02);
  const o = camAt(1300, 0, 960, 900, 0.34);
  drawRoad(o, t, 1);
  const hr = ROAD(0, t), hf = ROAD(WB, t);
  // Blando: las ruedas copian el suelo y la carrocería cabecea con retraso y demasiado.
  const pit = (0.05 * Math.sin(t * 2.4) + 0.025 * Math.sin(t * 3.7 + 1)) * ease.out(prog(t, at(26, -0.4), at(26, 0.6)));
  ctx.save();
  drawXsara(t, o, { mode: 'solid', rot: t * 9, shadow: 0, wdy: [hr, hf], pitch: pit, bdy: (hr + hf) / 2 - 30 });
  ctx.restore();
  contactMark(o, 0, true, 1); contactMark(o, WB, true, 1);
  // Indicador de cabeceo.
  const gx = 1640, gy = 560, ga = prog(t, at(26, 0), at(26, 0.6));
  if (ga > 0) {
    ctx.save(); ctx.globalAlpha = ga; ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx - 120, gy); ctx.lineTo(gx + 120, gy); ctx.stroke();
    ctx.translate(gx, gy); ctx.rotate(-pit * 3); ctx.strokeStyle = COLOR.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-120, 0); ctx.lineTo(120, 0); ctx.stroke(); ctx.restore();
    label(ctx, 'CABECEO', gx, gy + 60, COLOR.red, ga, { size: 22, spacing: 6, weight: 800, align: 'center' });
  }
  tag(t, 'BLANDOS PARA COPIAR EL TERRENO', M, 200, s0 + 0.1);
  lines(t, ['Balancea y cabecea', 'en exceso'], M, 300, 92, 88, at(26, -0.2), { maxW: 1100, colors: [COLOR.paper, COLOR.red] });
}
