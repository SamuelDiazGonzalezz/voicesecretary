// ---------------------------------------------------------------------------
// Escenas: apertura, la física del estrangulamiento y la trampa.

// Cámara sobre la brida: centra el punto (x, r) de la pieza en (sx, sy) con escala s px/mm.
const bCam = (x, r, sx, sy, s) => ({ cx: sx - x * s, cy: sy + r * s, s });
const lerpCam = (A, B, u) => ({ cx: lerp(A.cx, B.cx, u), cy: lerp(A.cy, B.cy, u), s: lerp(A.s, B.s, u) });
const SPIN = (t) => t * 9;

function sIdent(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, 0.05, 0.7)) * (1 - ease.inOut(prog(t, s1 - 0.45, s1)));
  const w = 760, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a;
  zoomAbout(lerp(1.05, 1.0, ease.outExpo(prog(t, 0.05, 2.4))));
  ctx.drawImage(lg, W / 2 - w / 2, 350 - h / 2, w, h);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 1 - ease.inOut(prog(t, s1 - 0.45, s1));
  revealText(ctx, 'La trampa mecánica más brillante', W / 2, 770, FONT.display(800, 96), COLOR.paper, prog(t, at(0) - 0.05, at(0) + 0.7), { align: 'center', stagger: 0.012 });
  revealText(ctx, 'de la historia del automovilismo', W / 2, 878, FONT.display(800, 96), COLOR.paper, prog(t, at(0) + 1.3, at(0) + 2.0), { align: 'center', stagger: 0.012 });
  ctx.restore();
  stripesH(ctx, 936, 10, prog(t, at(0) + 1.8, at(0) + 2.5), prog(t, s1 - 0.5, s1 - 0.1), { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// «Durante casi treinta años… la trampa más sofisticada, elegante y audaz.»
function sConsensus(t, s0, s1) {
  bg(); dots(0.03);
  const n = Math.round(30 * ease.outExpo(prog(t, s0 + 0.2, s0 + 1.6)));
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.3));
  counter(n, M - 8, 520, 300, COLOR.paper, 'left', 2); ctx.restore();
  label(ctx, 'años', M + 380, 520, DIM, prog(t, s0 + 0.8, s0 + 1.3), { size: 64, spacing: 0, weight: 700 });
  tag(t, 'UN CONSENSO UNÁNIME', M, 240, at(4, 0.2));
  label(ctx, 'ingenieros · pilotos · directores de equipo', M, 620, DIM, prog(t, at(5, 0), at(5, 0.5)), { size: 38, spacing: 0, weight: 600 });
  const words = [['Sofisticada', at(6, -0.4)], ['Elegante', at(6, 0.2)], ['Audaz', at(6, 0.7)]];
  ctx.save(); ctx.font = FONT.display(800, 96); let xx = M;
  const xs = words.map(([w]) => { const x0 = xx; xx += ctx.measureText(w).width + 80; return x0; }); ctx.restore();
  words.forEach(([w, t0], i) => revealText(ctx, w, xs[i], 860, FONT.display(800, 96), i === 2 ? COLOR.yellow : COLOR.paper, prog(t, t0, t0 + 0.6), { stagger: 0.02 }));
}

// «No utilizó electrónica oculta, ni software reprogramable, ni combustibles exóticos.»
function sNoElec(t, s0, s1) {
  bg(); dots(0.03);
  const items = [['Electrónica oculta', at(7, 0.3)], ['Software reprogramable', at(8, 0.2)], ['Combustibles exóticos', at(9, 0.2)]];
  items.forEach(([w, t0], i) => {
    const y = 420 + i * 170;
    revealText(ctx, w, M, y, FONT.display(700, 96), COLOR.paper, prog(t, t0 - 0.3, t0 + 0.3), { stagger: 0.012 });
    const sp = ease.inOut(prog(t, t0 + 0.5, t0 + 0.9));
    if (sp > 0) {
      ctx.save(); ctx.font = FONT.display(700, 96); const wd = ctx.measureText(w).width;
      ctx.fillStyle = COLOR.red; ctx.fillRect(M - 10, y - 36, (wd + 20) * sp, 10); ctx.restore();
    }
  });
  tag(t, 'NO UTILIZÓ', M, 260, s0 + 0.1);
}

// El Celica ST205: dibujo que se traza y se rellena.
function sHeroCelica(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = camAt(1270, 0, lerp(1000, 1040, u), 860, lerp(0.34, 0.36, u));
  const d = prog(t, s0 + 0.1, s0 + 1.8);
  if (d < 1) drawCelica(t, o, { mode: 'wire', draw: ease.inOut(d) });
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 1.4, s0 + 2.2)); drawCelica(t, o, { mode: 'solid' }); ctx.restore();
  tag(t, 'TOYOTA CELICA GT-FOUR · 1995', M, 210, s0 + 0.4);
  lines(t, ['Puro ingenio mecánico'], M, 320, 104, 100, s0 + 0.5, { maxW: 1200 });
  label(ctx, 'suizo-alemán', M, 400, DIM, prog(t, s0 + 1.4, s0 + 1.9), { size: 40, spacing: 0, weight: 600 });
}

// Teaser del mecanismo: la brida retrocede 5 mm y vuelve en cuanto se toca.
function sTeaser(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-10, 0, 1180, 730, 4.4);
  const back = at(12, 0.3);
  const sl = t < back ? ease.inOut(prog(t, s0 + 1.2, s0 + 2.6)) : 1 - ease.outExpo(prog(t, back + 1.4, back + 1.7));
  const hose = t < back + 1.2 ? 1 : 1 - ease.inOut(prog(t, back + 1.2, back + 1.5));
  drawBrida(t, o, { slide: sl, hose, flow: 0.8, extra: 1, spin: SPIN(t), seal: 0.9 });
  const [x0, y0] = bP(o, -24, 30), [x1] = bP(o, -24 + 5 * sl, 30);
  if (sl > 0.02) { dimLine(x0, x1, y0 - 120, ease.out(prog(t, s0 + 1.4, s0 + 1.9)), COLOR.red, `${(5 * sl).toFixed(0)} MM`); }
  tag(t, 'MUELLES INVISIBLES', M, 200, s0 + 0.2);
  if (t < back) lines(t, ['La brida retrocede', 'cinco milímetros'], M, 300, 96, 92, s0 + 0.4, { exit: [back - 0.4, back], maxW: 900 });
  else lines(t, ['Y vuelve a su', 'posición legal'], M, 300, 96, 92, back + 0.05, { maxW: 900, colors: [COLOR.paper, COLOR.yellow] });
}

// Grupo B prohibido en 1986: llega el Grupo A.
function sEras(t, s0, s1) {
  bg(); dots(0.03);
  const y = 620, x0 = M, x1 = W - M;
  const p = ease.inOut(prog(t, s0 + 0.2, s0 + 1.6));
  ctx.fillStyle = 'rgba(232,233,230,0.25)'; ctx.fillRect(x0, y, (x1 - x0) * p, 3);
  const mk = (x, str, sub, t0, col) => {
    const a = ease.outExpo(prog(t, t0, t0 + 0.5)); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y + 1, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    label(ctx, str, x, y - 50, col, a, { size: 64, spacing: 0, weight: 800, align: 'center' });
    label(ctx, sub, x, y + 70, DIM, a, { size: 26, spacing: 6, weight: 700, align: 'center' });
  };
  mk(x0 + 260, 'Grupo B', 'EL SALVAJE', s0 + 0.4, COLOR.paper);
  mk(W / 2, '1986', 'PROHIBIDO', at(16, 1.2), COLOR.red);
  mk(x1 - 260, 'Grupo A', 'NUEVA ERA', at(17, 0.8), COLOR.yellow);
  tag(t, 'EL MUNDIAL DE RALLYS', M, 250, s0 + 0.1);
}

// 600 CV ingobernables: la brida pone el techo.
function s600(t, s0, s1) {
  bg(); dots(0.03);
  const x0 = M, w = W - 2 * M, y = 640, h = 80;
  const p = ease.out(prog(t, s0 + 0.3, s0 + 1.8));
  ctx.fillStyle = 'rgba(232,233,230,0.1)'; ctx.fillRect(x0, y, w, h);
  ctx.fillStyle = COLOR.red; ctx.fillRect(x0, y, w * p, h);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.6, s0 + 1.2)); counter(600 * p, x0, y - 40, 150, COLOR.paper); ctx.restore();
  label(ctx, 'CV', x0 + 300, y - 40, DIM, prog(t, s0 + 1.0, s0 + 1.4), { size: 48, spacing: 0, weight: 700 });
  // La regla de hierro: un tope de acero corta la barra.
  const cap = ease.outExpo(prog(t, at(19, 0.2), at(19, 0.8)));
  if (cap > 0) {
    const xc = x0 + w * 0.5;
    ctx.save(); ctx.globalAlpha = cap; ctx.fillStyle = 'rgba(11,12,14,0.8)'; ctx.fillRect(xc, y - 10, x0 + w - xc, h + 20);
    ctx.fillStyle = COLOR.yellow; ctx.fillRect(xc - 6, y - 60 + (1 - cap) * -80, 12, h + 120); ctx.restore();
    label(ctx, 'BRIDA RESTRICTORA', xc + 24, y - 30, COLOR.yellow, cap, { size: 24, spacing: 7, weight: 800 });
  }
  tag(t, 'PARA EVITARLO', M, 260, s0 + 0.1);
  lines(t, ['Potencias ingobernables'], M, 370, 96, 92, s0 + 0.2, { maxW: 1400 });
}

// Todo el aire pasa por la brida, justo delante del compresor.
function sAirPath(t, s0, s1) {
  bg(); dots(0.03);
  const y = 600;
  const nodes = [[260, 'FILTRO'], [620, 'BRIDA'], [960, 'COMPRESOR'], [1320, 'INTERCOOLER'], [1680, 'MOTOR']];
  const p = prog(t, s0 + 0.2, s0 + 3.0);
  ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(140, y); ctx.lineTo(lerp(140, 1800, ease.inOut(p)), y); ctx.stroke(); ctx.restore();
  flowLine(poly([[140, y], [1800, y]]), t, { color: COLOR.blue, width: 8, amount: ease.out(prog(t, s0 + 1.0, s0 + 2.0)), speed: 0.7 });
  nodes.forEach(([x, nm], i) => {
    const a = ease.outExpo(prog(t, s0 + 0.3 + i * 0.35, s0 + 0.8 + i * 0.35));
    const hl = i === 1;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = hl ? COLOR.yellow : COLOR.ink2; ctx.strokeStyle = hl ? COLOR.yellow : COLOR.paper; ctx.lineWidth = 3;
    if (i === 2) { ctx.beginPath(); ctx.arc(x, y, 70, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); drawWheel(SPIN(t), 0, x, y, 54, a, { housing: false, blades: 10 }); }
    else if (hl) { rr(ctx, x - 22, y - 80, 44, 160, 8); ctx.fill(); }
    else { rr(ctx, x - 90, y - 60, 180, 120, 12); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    label(ctx, nm, x, y + 130, hl ? COLOR.yellow : DIM, a, { size: 22, spacing: 6, weight: 800, align: 'center' });
  });
  tag(t, 'LA REGLA DE HIERRO', M, 230, s0 + 0.1);
  lines(t, ['Todo el aire, por la brida'], M, 330, 96, 92, s0 + 0.3, { maxW: 1500 });
}

// De 38 a 34 mm: el agujero se cierra.
function s3834(t, s0, s1) {
  bg(); dots(0.03);
  const cx = 1300, cy = 580, k = 9;
  const sh = ease.inOut(prog(t, at(23, 1.2), at(23, 3.0)));
  const D = lerp(38, 34, sh);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.5));
  ctx.fillStyle = '#3A3D42'; ctx.beginPath(); ctx.arc(cx, cy, 300, 0, Math.PI * 2); ctx.fill();
  hatch(ctx, () => { ctx.beginPath(); ctx.arc(cx, cy, 300, 0, Math.PI * 2); ctx.arc(cx, cy, D / 2 * k, 0, Math.PI * 2, true); }, 14, 0.14);
  ctx.fillStyle = COLOR.ink; ctx.beginPath(); ctx.arc(cx, cy, D / 2 * k, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, D / 2 * k, 0, Math.PI * 2); ctx.stroke();
  if (sh > 0) { ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(232,233,230,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 19 * k, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
  dimLine(cx - D / 2 * k, cx + D / 2 * k, cy + 340, ease.out(prog(t, s0 + 0.4, s0 + 0.9)), COLOR.yellow, `Ø ${D.toFixed(0)} MM`);
  tag(t, '1995 · LA FIA ENDURECE LA NORMA', M, 380, s0 + 0.1);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.3, s0 + 0.8)); ctx.font = FONT.display(800, 190); ctx.fillStyle = COLOR.paper; ctx.fillText(`${D.toFixed(0)}`, M - 8, 600); ctx.restore();
  label(ctx, 'milímetros de diámetro interior', M, 680, DIM, prog(t, s0 + 0.6, s0 + 1.1), { size: 38, spacing: 0, weight: 600 });
  label(ctx, 'apenas cuatro menos', M, 750, COLOR.red, prog(t, at(24, -0.6), at(24, -0.1)), { size: 44, spacing: 0, weight: 700 });
}

// Flujo estrangulado: Mach 1 en la garganta.
function sChoke(t, s0, s1) {
  bg(); dots(0.03);
  const mach = ease.inOut(prog(t, s0 + 0.5, s0 + 3.0));
  const { throatX } = drawNozzle(t, { cx: 1180, cy: 600, L: 1100, Rin: 200, Rt: 80, mach, k: 1 + mach, a: ease.out(prog(t, s0, s0 + 0.5)) });
  const mp = prog(t, s0 + 2.6, s0 + 3.1);
  label(ctx, 'MACH 1', throatX, 360, COLOR.yellow, mp, { size: 34, spacing: 8, weight: 800, align: 'center' });
  label(ctx, 'GARGANTA DE 34 MM', throatX, 860, DIM, prog(t, s0 + 1.0, s0 + 1.5), { size: 22, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'DINÁMICA DE FLUIDOS', M, 180, s0 + 0.1);
  lines(t, ['Flujo estrangulado'], M, 280, 96, 92, at(26, 0.2), { maxW: 1300 });
  label(ctx, 'choked flow', M, 350, DIM, prog(t, at(26, 2.6), at(26, 3.1)), { size: 40, spacing: 0, weight: 600 });
}

// Caudal frente a presión del turbo: la curva se aplana en Mach 1.
function sChokeGraph(t, s0, s1) {
  bg(); dots(0.03);
  const x = 860, y = 300, w = 900, h = 480;
  axes(x, y, w, h, prog(t, s0 + 0.1, s0 + 0.6), { xl: 'PRESIÓN DEL TURBO · REVOLUCIONES', yl: 'CAUDAL DE AIRE' });
  const f = (u) => 0.82 * (1 - Math.exp(-u * 5.5)) / (1 - Math.exp(-5.5 * 0.45)) * (u < 0.45 ? 1 : 0) + (u >= 0.45 ? 0.82 : 0);
  const ideal = (u) => clamp(u * 1.9 * 0.82 / 0.9);
  plot(x, y, w, h, ideal, prog(t, s0 + 0.6, s0 + 2.0), 'rgba(232,233,230,0.35)', 4, { dash: [10, 10] });
  plot(x, y, w, h, f, prog(t, s0 + 0.8, s0 + 2.6), COLOR.yellow, 6);
  refLine(x, y + h * 0.18, x + w, y + h * 0.18, prog(t, s0 + 2.4, s0 + 2.9), COLOR.red, 'NI UNA MOLÉCULA MÁS', { size: 22, align: 'right', dx: -10, dy: -14 });
  side(t, 'MACH 1 EN EL CUELLO DE BOTELLA', ['Da igual cuánto', 'aumentes la presión'], s0 + 0.3, { y: 460, size: 80, maxW: 640 });
}

// El calibre pasa / no pasa entra en la brida de 34 mm.
function sGauge(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-20, 0, 1180, 720, 4.6);
  const g = lerp(-190, -6, ease.inOut(prog(t, s0 + 0.8, s0 + 3.0)));
  drawBrida(t, o, { hose: 0, gauge: g, seal: 1, spin: 0 });
  pin(t, ...bP(o, g - 20, 16.9), bP(o, g - 20, 16.9)[0], 420, 'PASA', s0 + 1.6, COLOR.paper, 'center');
  pin(t, ...bP(o, g - 55, -17.4), bP(o, g - 55, -17.4)[0], 1010, 'NO PASA', s0 + 1.9, COLOR.paper, 'center');
  tag(t, 'EN CADA VERIFICACIÓN', M, 200, s0 + 0.1);
  lines(t, ['Calibre pasa-no pasa'], M, 300, 96, 92, s0 + 0.3, { maxW: 1200 });
}

// «Haciendo que el aire rodeara la brida por fuera.»
function sAround(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(10, 0, 1120, 730, 4.4);
  drawBrida(t, o, { slide: 1, flow: 0.35, extra: ease.out(prog(t, s0 + 0.4, s0 + 1.2)), spin: SPIN(t) });
  tag(t, 'LA RESPUESTA', M, 200, s0 + 0.1);
  lines(t, ['Que el aire rodeara', 'la brida por fuera'], M, 300, 96, 92, s0 + 0.2, { maxW: 1000, colors: [COLOR.paper, COLOR.red] });
}

// A simple vista: carcasa estándar, brida de 34 mm soldada y precintada.
function sLegal(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = lerpCam(bCam(0, 0, 1120, 730, 4.2), bCam(-10, 0, 1180, 740, 4.9), u);
  drawBrida(t, o, { slide: 0, flow: 0.6, seal: ease.out(prog(t, at(41, 2.6), at(41, 3.4))), spin: SPIN(t) });
  pin(t, ...bP(o, -8, 17), bP(o, -8, 17)[0] - 220, 430, 'BRIDA DE 34 MM', at(41, 1.6), COLOR.yellow, 'right');
  pin(t, ...bP(o, 0, 50), bP(o, 0, 50)[0] + 220, 400, 'PRECINTO DE LA FIA', at(41, 3.4), COLOR.paper, 'left');
  tag(t, 'A SIMPLE VISTA', M, 170, s0 + 0.1);
  lines(t, ['Una carcasa de admisión estándar'], M, 270, 90, 86, s0 + 0.3, { maxW: 1500 });
}

// Tolerancia micrométrica: el soporte de la brida puede deslizar axialmente.
function sMachining(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(14, 27, 1150, 730, 11);
  const sl = 0.5 + 0.5 * Math.sin((t - s0) * 1.6 - Math.PI / 2);
  drawBrida(t, o, { slide: sl * ease.out(prog(t, s0 + 0.6, s0 + 1.4)), spin: 0 });
  // Holgura entre casquillo y carcasa, acotada.
  const [x, y0] = bP(o, 4, BR.sleeveOut), [, y1] = bP(o, 4, BR.bore);
  dimV(x, y1, y0, ease.out(prog(t, s0 + 1.2, s0 + 1.8)), 'TOLERANCIA MICROMÉTRICA');
  arrowPath([[1500, 1000], [1700, 1000]], ease.out(prog(t, s0 + 1.8, s0 + 2.4)), COLOR.yellow, 5, 18);
  label(ctx, 'DESLIZA HACIA ATRÁS', 1500, 1050, COLOR.yellow, prog(t, s0 + 2.0, s0 + 2.5), { size: 22, spacing: 6, weight: 800 });
  tag(t, 'SIN EMBARGO', M, 170, s0 + 0.1);
  lines(t, ['Mecanizado por dentro'], M, 270, 96, 92, s0 + 0.3, { maxW: 1200 });
}

// Muelles Belleville: arandela cónica, pila de tres y curva fuerza–deformación.
function sBelleville(t, s0, s1) {
  bg(); dots(0.03);
  const h = 0.5 + 0.5 * Math.sin((t - s0) * 1.4 - Math.PI / 2);
  for (let i = 0; i < 3; i++) drawBelleville(t, { cx: 560, cy: 640 - i * 70 * (1 - 0.45 * h), R: 190, r: 80, h, a: ease.out(prog(t, s0 + 0.2 + i * 0.2, s0 + 0.7 + i * 0.2)) });
  const x = 1100, y = 360, w = 640, hh = 400;
  axes(x, y, w, hh, prog(t, at(46, 0), at(46, 0.5)), { xl: 'APLASTAMIENTO', yl: 'FUERZA' });
  plot(x, y, w, hh, bellevilleF, prog(t, at(46, 0.3), at(46, 1.6)), COLOR.yellow, 6);
  const [px, py] = [x + h * w, y + hh - bellevilleF(h) * hh];
  if (t > at(46, 1.6)) { ctx.fillStyle = COLOR.red; ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill(); }
  tag(t, 'ARANDELAS ELÁSTICAS DE ALTA PRECISIÓN', M, 200, s0 + 0.1);
  lines(t, ['Muelles Belleville'], M, 300, 96, 92, at(46, -0.2), { maxW: 1200 });
  label(ctx, 'calibrados con una tensión exacta', x, y + hh + 110, DIM, prog(t, at(47, 0), at(47, 0.5)), { size: 36, spacing: 0, weight: 600 });
}

// En el parque de asistencia, sin manguera: la brida, adelante y sellada.
function sParc(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(10, 0, 1150, 730, 4.4);
  drawBrida(t, o, { slide: 0, hose: 0, seal: 1, washersHL: ease.out(prog(t, at(49, 0), at(49, 0.6))), spin: 0 });
  arrowPath([[...bP(o, 64, 40)], [...bP(o, 30, 40)]], ease.out(prog(t, at(49, 0.4), at(49, 1.0))), COLOR.red, 5, 18);
  label(ctx, 'LOS MUELLES EMPUJAN', bP(o, 47, 40)[0], bP(o, 40, 40)[1] - 24, COLOR.red, prog(t, at(49, 0.6), at(49, 1.1)), { size: 22, spacing: 6, weight: 800, align: 'center' });
  const [a0, b0] = bP(o, -24, -17), [a1] = bP(o, -24, 17);
  dimV(bP(o, -6, 0)[0] - 90, bP(o, -6, 17)[1], bP(o, -6, -17)[1], ease.out(prog(t, at(51, 1.4), at(51, 2.0))), 'Ø 34 MM EXACTOS', 'right');
  void a0; void b0; void a1;
  tag(t, 'EN EL PARQUE DE ASISTENCIA', M, 170, s0 + 0.1);
  lines(t, ['Sellada contra su asiento'], M, 270, 96, 92, at(50, -0.2), { maxW: 1300 });
  label(ctx, 'precintos intactos', M, 340, DIM, prog(t, at(51, 0.2), at(51, 0.7)), { size: 40, spacing: 0, weight: 600 });
}

// Se monta la manguera, se aprieta la abrazadera: el borde rígido empuja el conjunto 5 mm.
function sClampOn(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = lerpCam(bCam(-30, 0, 1080, 730, 4.2), bCam(-15, 0, 1060, 740, 4.9), u);
  const hose = ease.inOut(prog(t, s0 + 0.4, s0 + 2.2));
  const cl = ease.inOut(prog(t, at(52, 3.2), at(53, 1.6)));
  const sl = ease.inOut(prog(t, at(53, 0.4), at(55, 1.2)));
  drawBrida(t, o, { slide: sl, hose, clamp: cl, washersHL: sl, spin: SPIN(t) });
  const [x0, y0] = bP(o, -24, 31);
  if (sl > 0.02) dimLine(x0, bP(o, -24 + 5 * sl, 31)[0], y0 - 110, 1, COLOR.red, `${(5 * sl).toFixed(1).replace('.', ',')} MM`);
  pin(t, ...bP(o, -17 + 5 * sl, 54), bP(o, -17, 54)[0] - 160, 390, 'ABRAZADERA', at(52, 3.0), COLOR.paper, 'right');
  tag(t, 'ANTES DE SALIR A TRAMO', M, 170, s0 + 0.1);
  if (t < at(55, -0.3)) lines(t, ['El borde rígido empuja'], M, 270, 90, 86, at(53, 0), { exit: [at(55, -0.7), at(55, -0.3)], maxW: 1500 });
  else lines(t, ['La brida retrocede 5 mm'], M, 270, 90, 86, at(55, -0.2), { maxW: 1500, colors: [COLOR.red] });
}

// La ranura anular: zoom al hueco que se abre y al aire que lo atraviesa.
function sGap(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = lerpCam(bCam(-22, 30, 1000, 740, 10), bCam(10, 10, 1050, 760, 6.5), u);
  drawBrida(t, o, { slide: 1, flow: ease.out(prog(t, at(58, 0), at(58, 0.8))), extra: ease.out(prog(t, at(59, 0), at(59, 1.0))), spin: SPIN(t) });
  tag(t, 'AL DESPLAZARSE HACIA ATRÁS', M, 170, s0 + 0.1);
  if (t < at(59, -0.2)) lines(t, ['Una ranura anular'], M, 270, 96, 92, at(57, 0), { exit: [at(59, -0.6), at(59, -0.2)], maxW: 1300 });
  else lines(t, ['Aire extra por fuera'], M, 270, 96, 92, at(59, -0.1), { maxW: 1300, colors: [COLOR.red] });
  label(ctx, 'burlando el límite sónico', M, 340, DIM, prog(t, at(60, 0.2), at(60, 0.7)), { size: 40, spacing: 0, weight: 600 });
}
