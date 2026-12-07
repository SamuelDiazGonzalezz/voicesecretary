// ---------------------------------------------------------------------------
// Escenas: los números, la inspección, Cataluña, París y el cierre.

// Área de un círculo de 34 mm: π · 17² = 907,9 mm².
function sArea(t, s0, s1) {
  bg(); dots(0.03);
  const cx = 1340, cy = 580, k = 13;
  const p = ease.out(prog(t, s0 + 0.2, s0 + 1.2));
  ctx.save(); ctx.globalAlpha = p;
  ctx.fillStyle = 'rgba(127,180,221,0.35)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 17 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ease.inOut(prog(t, s0 + 0.6, s0 + 2.4))); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 17 * k, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 17 * k, cy); ctx.stroke();
  ctx.restore();
  label(ctx, 'r = 17 mm', cx + 17 * k / 2, cy - 18, COLOR.yellow, prog(t, s0 + 0.8, s0 + 1.3), { size: 26, spacing: 2, weight: 800, align: 'center' });
  tag(t, 'UN CÍRCULO DE 34 MM', M, 380, s0 + 0.1);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 1.0, s0 + 1.5)); ctx.font = FONT.display(700, 64); ctx.fillStyle = DIM; ctx.fillText('π · 17²', M, 480); ctx.restore();
  const v = 907.9 * ease.outExpo(prog(t, at(62, 3.0), at(62, 4.6)));
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(62, 2.8), at(62, 3.2))); ctx.font = FONT.display(800, 190); ctx.fillStyle = COLOR.paper;
  ctx.fillText(v.toFixed(1).replace('.', ','), M - 8, 680); ctx.restore();
  label(ctx, 'milímetros cuadrados', M, 760, DIM, prog(t, at(62, 4.0), at(62, 4.5)), { size: 44, spacing: 0, weight: 600 });
}

// Con la brida 5 mm atrás: +25 % de área efectiva, como una brida de casi 39 o 40 mm.
function sArea2(t, s0, s1) {
  bg(); dots(0.03);
  const cx = 1340, cy = 580, k = 11;
  const ring = ease.inOut(prog(t, at(63, 3.0), at(64, 2.0)));
  const rOut = Math.sqrt(17 * 17 * (1 + 0.25 * ring));
  ctx.save();
  ctx.fillStyle = 'rgba(215,38,45,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, rOut * k, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(127,180,221,0.45)'; ctx.beginPath(); ctx.arc(cx, cy, 17 * k, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 17 * k, 0, Math.PI * 2); ctx.stroke();
  // Equivalente: círculo discontinuo de 39–40 mm.
  const eq = ease.out(prog(t, at(65, 0.4), at(65, 1.4)));
  if (eq > 0) { ctx.globalAlpha = eq; ctx.setLineDash([10, 8]); ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 19.75 * k, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
  label(ctx, 'BRIDA DE 34 MM', cx, cy + 8, COLOR.ink, prog(t, s0 + 0.3, s0 + 0.8), { size: 20, spacing: 5, weight: 800, align: 'center' });
  label(ctx, 'RANURA ANULAR', cx, cy - rOut * k - 26, COLOR.red, prog(t, at(64, 0), at(64, 0.5)), { size: 22, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'ÁREA EFECTIVA HACIA EL COMPRESOR', M, 380, s0 + 0.1);
  const pc = Math.round(25 * ring);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(64, 0.2), at(64, 0.6))); ctx.font = FONT.display(800, 200); ctx.fillStyle = COLOR.red; ctx.fillText(`+${pc} %`, M - 8, 600); ctx.restore();
  label(ctx, 'más de un 25 por ciento', M, 680, DIM, prog(t, at(64, 4.2), at(64, 4.7)), { size: 40, spacing: 0, weight: 600 });
  label(ctx, 'como una brida de casi 39 o 40 mm', M, 760, COLOR.yellow, prog(t, at(65, 1.0), at(65, 1.5)), { size: 44, spacing: 0, weight: 700 });
}

// Presión de soplado frente a régimen: con 34 mm cae arriba; con la trampa se mantiene.
function sBoost(t, s0, s1) {
  bg(); dots(0.03);
  const x = 860, y = 300, w = 900, h = 480;
  axes(x, y, w, h, prog(t, s0 + 0.1, s0 + 0.6), { xl: 'RÉGIMEN DEL MOTOR', yl: 'PRESIÓN DE SOPLADO' });
  const legal = (u) => u < 0.4 ? 0.1 + 0.7 * ease.inOut(u / 0.4) : 0.8 - 0.42 * ease.inOut((u - 0.4) / 0.6);
  const trick = (u) => u < 0.4 ? 0.1 + 0.7 * ease.inOut(u / 0.4) : 0.8 - 0.06 * ease.inOut((u - 0.4) / 0.6);
  plot(x, y, w, h, legal, prog(t, s0 + 0.6, s0 + 2.4), 'rgba(232,233,230,0.55)', 5, { dash: [12, 10] });
  plot(x, y, w, h, trick, prog(t, s0 + 1.4, s0 + 3.2), COLOR.red, 6);
  // Zona media-alta sombreada.
  const zp = ease.out(prog(t, s0 + 2.6, s0 + 3.2));
  ctx.save(); ctx.globalAlpha = zp * 0.08; ctx.fillStyle = COLOR.paper; ctx.fillRect(x + w * 0.45, y, w * 0.55, h); ctx.restore();
  label(ctx, 'ZONA MEDIA Y ALTA', x + w * 0.72, y + 34, DIM, zp, { size: 20, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'CON LA BRIDA OCULTA', x + w - 10, y + h * 0.2 - 16, COLOR.red, prog(t, s0 + 3.0, s0 + 3.5), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'LOS RIVALES', x + w - 10, y + h * 0.62 + 40, DIM, prog(t, s0 + 2.2, s0 + 2.7), { size: 22, spacing: 6, weight: 800, align: 'right' });
  side(t, 'MÁS CAUDAL DE OXÍGENO', ['Presión alta', 'hasta arriba'], s0 + 0.3, { y: 460, size: 88, maxW: 600 });
}

// Unos 50 CV más y un par brutal.
function sPower50(t, s0, s1) {
  bg(); dots(0.03);
  const g = ease.outExpo(prog(t, at(69, 3.4), at(69, 4.6)));
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(69, 3.2), at(69, 3.6))); ctx.font = FONT.display(800, 300); ctx.fillStyle = COLOR.paper;
  ctx.fillText(`+${Math.round(50 * g)}`, M - 12, 640); ctx.restore();
  label(ctx, 'CV de potencia extra', M, 740, COLOR.paper, prog(t, at(69, 4.2), at(69, 4.7)), { size: 52, spacing: 0, weight: 700 });
  label(ctx, 'y un incremento brutal del par motor', M, 810, DIM, prog(t, at(69, 6.6), at(69, 7.1)), { size: 40, spacing: 0, weight: 600 });
  tag(t, 'CELICA ST205 · CÁLCULOS DE LA ÉPOCA', M, 330, s0 + 0.1);
  // Par motor: curva que se hincha.
  const x = 1100, y = 360, w = 680, h = 380;
  axes(x, y, w, h, prog(t, at(69, 6.0), at(69, 6.5)), { xl: 'RÉGIMEN', yl: 'PAR' });
  const base = (u) => 0.15 + 0.55 * Math.sin(Math.PI * clamp(u * 0.9 + 0.05)) * (1 - 0.35 * u);
  const more = (u) => base(u) + 0.2 * Math.sin(Math.PI * clamp(u * 0.9 + 0.05)) * clamp(u * 1.6);
  plot(x, y, w, h, base, prog(t, at(69, 6.2), at(69, 7.2)), 'rgba(232,233,230,0.5)', 4, { dash: [10, 8] });
  plot(x, y, w, h, more, prog(t, at(69, 6.8), at(69, 8.0)), COLOR.red, 5, { fill: 0.12 });
}

// La brida sigue delante del compresor: la depresión en la admisión parece normal.
function sDepression(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(20, 0, 1140, 740, 4.2);
  drawBrida(t, o, { slide: 1, flow: 0.8, extra: 0.8, spin: SPIN(t) });
  // Manómetro de depresión: aguja en zona normal (verde-gris).
  const gx = 1720, gy = 230;
  arcGauge(t, gx, gy, 80, 0.42 + 0.03 * Math.sin(t * 2), 1, ease.out(prog(t, at(72, 0), at(72, 0.5))), 8, COLOR.paper);
  label(ctx, 'DEPRESIÓN EN LA ADMISIÓN', gx - 100, gy + 120, DIM, prog(t, at(72, 0.2), at(72, 0.7)), { size: 20, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'Y LO MÁS BRILLANTE DE TODO', M, 170, s0 + 0.1);
  lines(t, ['Delante del compresor'], M, 270, 96, 92, at(71, 0), { maxW: 1100 });
  label(ctx, 'los sensores no levantaban sospechas', M, 340, DIM, prog(t, at(73, 1.0), at(73, 1.5)), { size: 40, spacing: 0, weight: 600 });
}

// El protocolo: aflojar la abrazadera, retirar el tubo, introducir el calibre. Y la brida vuelve con un clic.
function sProtocol(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-30, 0, 1160, 740, 4.4);
  const T1 = at(76, 1.0), T2 = at(77, 0), T3 = at(77, 2.4);
  const cl = 1 - ease.inOut(prog(t, T1, T1 + 1.4));
  const hose = 1 - ease.inOut(prog(t, T2, T2 + 1.6));
  const sl = hose >= 0.999 ? 1 : 1 - ease.outExpo(prog(t, T2 + 0.15, T2 + 0.35));
  const g = t < T3 ? null : lerp(-190, -6, ease.inOut(prog(t, T3, T3 + 1.6)));
  drawBrida(t, o, { slide: sl, hose, clamp: cl, gauge: g, seal: 1, spin: 0 });
  const steps = [['1', 'Aflojar la abrazadera', T1 - 0.2], ['2', 'Retirar el tubo de goma', T2 - 0.2], ['3', 'Introducir el calibre', T3 - 0.2]];
  steps.forEach(([n, s, t0], i) => {
    const a = ease.out(prog(t, t0, t0 + 0.4)), on = t >= t0 && (i === 2 || t < steps[i + 1][2]);
    label(ctx, n, M, 230 + i * 70, on ? COLOR.yellow : DIM, a, { size: 34, spacing: 0, weight: 800 });
    label(ctx, s, M + 50, 230 + i * 70, on ? COLOR.paper : DIM, a, { size: 34, spacing: 0, weight: 700 });
  });
  tag(t, 'EL PROTOCOLO DE LOS COMISARIOS', M, 150, s0 + 0.1);
}
function sClick(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-20, 20, 1080, 740, 9);
  const T = at(79, 0.6);
  const sl = 1 - ease.outExpo(prog(t, T, T + 0.25));
  const hose = 1 - ease.inOut(prog(t, s0 + 0.2, T));
  drawBrida(t, o, { slide: hose > 0.97 ? 1 : sl, hose: Math.max(hose, 0), clamp: 0, seal: 1, washersHL: 1 - sl, spin: 0 });
  // «Clic»: anillo que se expande en el asiento.
  const k = prog(t, T + 0.2, T + 0.9);
  if (k > 0 && k < 1) { const [x, y] = bP(o, -24, 28); ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 20 + 120 * k, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  label(ctx, 'CLIC', bP(o, -24, 28)[0] + 60, bP(o, -24, 28)[1] - 90, COLOR.yellow, prog(t, T + 0.2, T + 0.5) * (1 - prog(t, T + 2.2, T + 2.6)), { size: 40, spacing: 10, weight: 800 });
  tag(t, 'EN EL MISMÍSIMO INSTANTE', M, 170, s0 + 0.1);
  lines(t, ['Todo sellado y dentro de la ley'], M, 270, 90, 86, at(80, -0.2), { maxW: 1500 });
}

// Velocidad punta inexplicable en las rectas (sospecha 1).
function sSpeed(t, s0, s1) {
  bg(); dots(0.03);
  const rows = [['TOYOTA', 1.0, COLOR.red], ['SUBARU', 0.86, 'rgba(232,233,230,0.6)'], ['MITSUBISHI', 0.85, 'rgba(232,233,230,0.6)']];
  rows.forEach(([n, v, col], i) => meter(t, M, 520 + i * 140, 1100, v * ease.outExpo(prog(t, s0 + 0.6 + i * 0.2, s0 + 1.8 + i * 0.2)), ease.out(prog(t, s0 + 0.4 + i * 0.2, s0 + 0.8 + i * 0.2)), n, col, { h: 46 }));
  tag(t, 'POR UN LADO', M, 220, s0 + 0.1);
  lines(t, ['Velocidad punta inexplicable'], M, 320, 96, 92, at(92, 0), { maxW: 1600 });
  label(ctx, 'en las rectas', M, 390, DIM, prog(t, at(92, 2.0), at(92, 2.5)), { size: 40, spacing: 0, weight: 600 });
}

// Desgaste: el muelle no retorna del todo y queda una holgura visible.
function sWear(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-20, 22, 1100, 740, 9);
  const T = at(95, 0.8);
  const hose = 1 - ease.inOut(prog(t, s0 + 0.4, T));
  const sl = hose > 0.97 ? 1 : 1 - 0.8 * ease.inOut(prog(t, T, T + 2.4));   // vuelve despacio y no del todo
  drawBrida(t, o, { slide: sl, hose: Math.max(0, hose), clamp: 0, seal: 1, spin: 0 });
  const hp = ease.out(prog(t, at(97, 0.4), at(97, 1.0)));
  if (hp > 0) { const [x0, y] = bP(o, -24, 30), [x1] = bP(o, -24 + 5 * sl, 30); dimLine(x0, x1, y - 60, hp, COLOR.red, 'HOLGURA'); }
  tag(t, 'POR OTRO', M, 170, s0 + 0.1);
  lines(t, ['Vibración, temperatura', 'y desgaste'], M, 270, 96, 92, at(94, 0), { maxW: 1300 });
}

// El comisario empuja la carcasa con la mano y la brida cede hacia atrás.
function sPush(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-20, 10, 1120, 740, 6);
  const p = ease.inOut(prog(t, at(99, 0.4), at(99, 1.8)));
  drawBrida(t, o, { slide: p, hose: 0, clamp: 0, seal: 1, washersHL: p, spin: 0 });
  const [x, y] = bP(o, -40 + 5 * p, 0);
  arrowPath([[x - 260, y], [x - 30, y]], ease.out(prog(t, at(98, 1.6), at(98, 2.4))), COLOR.yellow, 8, 26);
  label(ctx, 'PRESIÓN MANUAL', x - 260, y - 30, COLOR.yellow, prog(t, at(98, 1.8), at(98, 2.3)), { size: 22, spacing: 6, weight: 800 });
  tag(t, 'CON EL TUBO QUITADO', M, 170, s0 + 0.1);
  lines(t, ['La brida cedía hacia atrás'], M, 270, 96, 92, at(99, 0.6), { maxW: 1500, colors: [COLOR.red] });
}

// 3 de noviembre de 1995, París: el Consejo Mundial del Deporte Motor.
function sParis(t, s0, s1) {
  bg(); dots(0.03);
  const p = ease.outExpo(prog(t, s0 + 0.2, s0 + 1.0));
  ctx.save(); ctx.globalAlpha = p; ctx.font = FONT.display(800, 280); ctx.fillStyle = COLOR.paper; ctx.fillText('3', M - 10, 620); ctx.restore();
  label(ctx, 'de noviembre de 1995', M + 180, 540, COLOR.paper, prog(t, s0 + 0.5, s0 + 1.0), { size: 64, spacing: 0, weight: 700 });
  label(ctx, 'PARÍS', M + 180, 610, COLOR.yellow, prog(t, at(102, 3.6), at(102, 4.1)), { size: 28, spacing: 10, weight: 800 });
  stripesH(ctx, 700, 10, prog(t, s0 + 0.8, s0 + 1.6), 0, { x0: M, x1: M + 700 });
  label(ctx, 'Consejo Mundial del Deporte Motor de la FIA', M, 800, DIM, prog(t, at(102, 0.4), at(102, 0.9)), { size: 44, spacing: 0, weight: 600 });
}

// La pieza desmontada sobre la mesa: despiece.
function sExploded(t, s0, s1) {
  bg(); dots(0.025);
  const ex = ease.inOut(prog(t, s0 + 0.4, s0 + 2.6));
  const o = bCam(-40, 0, 1000, 730, 3.6);
  drawBrida(t, o, { explode: ex, hose: 0, seal: 1, spin: 0 });
  const lp = prog(t, s0 + 2.4, s0 + 3.0);
  label(ctx, 'MANGUERA Y BORDE RÍGIDO', bP(o, -200, 0)[0], bP(o, 0, -60)[1], DIM, lp, { size: 20, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'CASQUILLO Y BRIDA', bP(o, -40, 0)[0], bP(o, 0, -46)[1], COLOR.yellow, lp, { size: 20, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'BELLEVILLE', bP(o, 120, 0)[0], bP(o, 0, -40)[1], COLOR.red, lp, { size: 20, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'SOBRE LA MESA', M, 170, s0 + 0.1);
  lines(t, ['Una calidad de fabricación', 'que dejó atónitos'], M, 270, 96, 92, at(104, 0.4), { maxW: 1400 });
}

// La sanción: 1995 descalificada, 1996 expulsada.
function sSanction(t, s0, s1) {
  bg(); dots(0.03);
  const y = 620, x0 = M, x1 = W - M;
  ctx.fillStyle = 'rgba(232,233,230,0.25)'; ctx.fillRect(x0, y, (x1 - x0) * ease.inOut(prog(t, s0 + 0.2, s0 + 1.4)), 3);
  const blk = (xa, xb, t0, str, sub, col) => {
    const a = ease.outExpo(prog(t, t0, t0 + 0.6)); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(xa, y - 40, (xb - xa) * a, 80); ctx.restore();
    label(ctx, str, xa, y - 80, COLOR.paper, a, { size: 72, spacing: 0, weight: 800 });
    sub.forEach((ln, k) => label(ctx, ln, xa, y + 110 + k * 46, k ? DIM : COLOR.paper, prog(t, t0 + 0.4 + k * 0.3, t0 + 0.9 + k * 0.3), { size: 34, spacing: 0, weight: k ? 600 : 700 }));
  };
  blk(x0, W / 2 - 20, at(110, 0.6), '1995', ['Descalificada', 'sin puntos de pilotos ni constructores'], COLOR.red);
  blk(W / 2 + 20, x1, at(112, 0.6), '1996', ['Expulsada', 'toda la temporada'], 'rgba(232,233,230,0.35)');
  tag(t, 'EL REGLAMENTO ERA IMPLACABLE', M, 250, at(109, 0));
}

// Tolerancias micrométricas, muelles de disco y pura astucia física.
function sThree(t, s0, s1) {
  bg(); dots(0.03);
  const words = [['Tolerancias micrométricas', at(119, -0.4)], ['Muelles de disco', at(119, 1.0)], ['Pura astucia física', at(119, 2.0)]];
  words.forEach(([w, t0], i) => revealText(ctx, w, M, 560 + i * 130, FONT.display(800, 96), i === 2 ? COLOR.yellow : COLOR.paper, prog(t, t0, t0 + 0.6), { stagger: 0.012 }));
  tag(t, 'SIN ORDENADORES QUE GOBERNARAN EL MOTOR', M, 230, s0 + 0.1);
  lines(t, ['Un problema de dinámica', 'de fluidos resuelto con'], M, 330, 80, 72, at(118, 0), { maxW: 1500, color: DIM });
}

// Cierre: radiografía del Celica con la brida en su sitio y el aire extra.
function sMonument(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = camAt(1270, 0, lerp(980, 1020, u), 880, 0.34);
  drawCelica(t, o, { mode: 'xray', internals: () => drawCelInternals(t, o, { hl: 'turbo', flow: 1, extra: ease.out(prog(t, s0 + 1.0, s0 + 2.0)) }) });
  tag(t, 'LA BRIDA RETRÁCTIL · 1995', M, 200, s0 + 0.2);
  lines(t, ['Un monumento', 'a la creatividad'], M, 310, 104, 100, at(116, 0), { maxW: 1100 });
}

function sChannel(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, s0 + 0.1, s0 + 0.8));
  const w = 480, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a; zoomAbout(lerp(1.04, 1, ease.outExpo(prog(t, s0, s0 + 2.5))));
  ctx.drawImage(lg, W / 2 - w / 2, 290 - h / 2, w, h); ctx.restore();
  pill(t, 'Suscríbete', W / 2, 590, at(124, -0.1), { press: at(124, 0.5) });
  label(ctx, '¿Qué otra obra maestra oculta de la ingeniería', W / 2, 800, COLOR.paper, prog(t, at(126, 0), at(126, 0.6)), { size: 46, spacing: 0, weight: 700, align: 'center' });
  label(ctx, 'de competición quieres que analicemos?', W / 2, 864, COLOR.paper, prog(t, at(126, 0.4), at(126, 1.0)), { size: 46, spacing: 0, weight: 700, align: 'center' });
  label(ctx, 'Nos vemos en el próximo tramo', W / 2, 960, DIM, prog(t, at(127, 0), at(127, 0.6)), { size: 34, spacing: 0, weight: 600, align: 'center' });
}
