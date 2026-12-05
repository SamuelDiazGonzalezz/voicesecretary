// ---------------------------------------------------------------------------
// Escenas: apertura, la norma de las 200 unidades, la apuesta de Lancia y el chasis.

// Silueta mínima del 037 (para rejillas de unidades). x, y: esquina inferior izquierda; w: ancho en px.
function carIcon(x, y, w, { fill = COLOR.paper, a = 1, stroke = null, ghost = false } = {}) {
  if (a <= 0) return;
  const s = w / 4000;
  const o = { cx: x + 500 * s, gy: y, s };
  ctx.save(); ctx.globalAlpha *= a;
  mmPath(o, L037);
  if (ghost) { ctx.strokeStyle = fill; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]); ctx.stroke(); }
  else { ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); } }
  if (!ghost) {
    ctx.fillStyle = COLOR.ink;
    for (const xx of [0, WB]) { ctx.beginPath(); ctx.arc(tX(o, xx), tY(o, TR), TR * s * 0.95, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}

// Página de reglamento genérica: cabecera, artículos y líneas de texto abstractas; `hl` resalta una línea real.
function rulePage(t, x, y, w, h, { a = 1, head = 'REGLAMENTO TÉCNICO', art = 'GRUPO B', hl = null, hlT = 0, seed = 5, lines = 18 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  c.fillStyle = '#E8E6DF'; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(0,0,0,0.05)'; c.fillRect(x, y + h - 6, w, 6);
  label(ctx, head, x + 48, y + 72, '#1A1C20', 1, { size: 22, spacing: 6, weight: 800 });
  label(ctx, art, x + w - 48, y + 72, COLOR.red, 1, { size: 22, spacing: 6, weight: 800, align: 'right' });
  c.fillStyle = '#1A1C20'; c.fillRect(x + 48, y + 92, w - 96, 3);
  const R = rng(seed);
  let yy = y + 140;
  for (let i = 0; i < lines && yy < y + h - 40; i++) {
    const art2 = i % 6 === 0;
    if (art2) { c.fillStyle = 'rgba(26,28,32,0.85)'; c.fillRect(x + 48, yy - 12, 120 + R() * 60, 12); yy += 30; }
    const lw = (w - 96) * (0.55 + 0.45 * R());
    c.fillStyle = 'rgba(26,28,32,0.28)'; c.fillRect(x + 48, yy - 9, lw, 9);
    yy += 26;
    if (hl && i === hl.line) {
      const p = ease.out(prog(t, hlT, hlT + 0.6));
      c.fillStyle = 'rgba(233,168,37,0.9)'; c.fillRect(x + 40, yy - 34, (w - 80) * p, 46);
      label(ctx, hl.text, x + 56, yy - 1, '#121417', clamp(p * 1.6), { size: 26, spacing: 1, weight: 800 });
      yy += 30;
    }
  }
  c.restore();
}

// Logotipo + título en dos líneas, centrado. La voz lee el título justo después.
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
  revealText(ctx, 'Cómo Lancia engañó', W / 2, 770, FONT.display(800, 104), COLOR.paper, prog(t, at(0) - 0.05, at(0) + 0.7), { align: 'center', stagger: 0.014 });
  revealText(ctx, 'a la FIA en el Grupo B', W / 2, 884, FONT.display(800, 104), COLOR.paper, prog(t, at(0) + 0.9, at(0) + 1.6), { align: 'center', stagger: 0.014 });
  ctx.restore();
  stripesH(ctx, 940, 10, prog(t, at(0) + 1.4, at(0) + 2.1), prog(t, s1 - 0.5, s1 - 0.1), { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// «Su verdadero rival suele estar escrito en las páginas de un reglamento técnico.»
function sRulebook(t, s0, s1) {
  bg(); dots(0.03);
  const u = ease.inOut(span(t, s0, s1));
  // Tres páginas en abanico que se asientan; la de delante subraya la norma.
  const pages = [[-0.07, -60, 40], [0.045, 40, 20], [0, 0, 0]];
  pages.forEach(([r, dx, dy], i) => {
    const p = ease.outExpo(prog(t, s0 + 0.1 + i * 0.18, s0 + 0.9 + i * 0.18));
    ctx.save();
    ctx.translate(1340 + dx, 560 + dy + (1 - p) * 140);
    ctx.rotate(r * (1 - 0.3 * u));
    ctx.scale(lerp(1.02, 0.98, u), lerp(1.02, 0.98, u));
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
    rulePage(t, -330, -430, 660, 860, { a: p, seed: 11 + i, hl: i === 2 ? { line: 7, text: '200 unidades idénticas' } : null, hlT: at(3, 1.6) });
    ctx.restore();
  });
  side(t, 'EL VERDADERO RIVAL', ['El reglamento', 'técnico'], s0 + 0.35, { y: 520, size: 112, maxW: 760 });
}

// «En 1982, la FIA creó la categoría Grupo B…»
function s1982(t, s0, s1) {
  bg(); dots(0.03);
  const p = ease.outExpo(prog(t, s0 + 0.05, s0 + 1.1));
  const yr = Math.round(lerp(1976, 1982, p));
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.3));
  counter(yr, W / 2, 560, 300, COLOR.paper, 'center', 4);
  ctx.restore();
  stripesH(ctx, 640, 12, prog(t, s0 + 0.9, s0 + 1.6), 0, { x0: W / 2 - 330, x1: W / 2 + 330 });
  const g = at(5, 0.9);
  label(ctx, 'LA FIA CREA EL', W / 2, 760, DIM, prog(t, g - 0.3, g + 0.2), { size: 30, spacing: 10, weight: 700, align: 'center' });
  revealText(ctx, 'Grupo B', W / 2, 880, FONT.display(800, 120), COLOR.paper, prog(t, g, g + 0.6), { align: 'center', stagger: 0.03 });
}

// «…producir al menos 200 unidades idénticas homologadas para circular por la calle.»
function s200(t, s0, s1) {
  bg(); dots(0.03);
  const cols = 20, rows = 10, cw = 82, chh = 24;
  const x0 = M + 4, y0 = 470;
  const fill = prog(t, at(7, 0.2), at(7, 3.6));
  const n = Math.round(200 * ease.inOut(fill));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i;
    const on = k < n;
    const app = ease.out(prog(t, s0 + 0.2 + k * 0.004, s0 + 0.6 + k * 0.004));
    carIcon(x0 + i * cw, y0 + j * 54 + chh, 70, { fill: on ? COLOR.paper : 'rgba(232,233,230,0.16)', a: app });
  }
  tag(t, 'LA NORMA', M, 170, s0 + 0.2);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.3, s0 + 0.7));
  counter(n, M - 8, 380, 200, COLOR.paper, 'left', 3);
  ctx.restore();
  label(ctx, 'unidades idénticas', M + 420, 300, COLOR.paper, prog(t, at(7, 0.6), at(7, 1.1)), { size: 52, spacing: 0, weight: 700 });
  label(ctx, 'homologadas para circular por la calle', M + 420, 370, DIM, prog(t, at(7, 2.4), at(7, 2.9)), { size: 40, spacing: 0, weight: 600 });
}

// Plantas: Audi Quattro (tracción total) frente al 037 (propulsión trasera).
function sPlanVs(t, s0, s1) {
  bg(); dots(0.03);
  const ap = (d) => ease.outExpo(prog(t, s0 + d, s0 + d + 0.8));
  const pw = clamp((t - at(11, 2.6)) / 1.2);
  ctx.save(); ctx.translate((1 - ap(0.1)) * -200, 0); ctx.globalAlpha = ap(0.1);
  drawPlanCar(t, planT(820, 400, 0.16), { kind: 'audi', power: clamp((t - at(11, 4.4)) / 1.2) });
  ctx.restore();
  ctx.save(); ctx.translate((1 - ap(0.35)) * 200, 0); ctx.globalAlpha = ap(0.35);
  drawPlanCar(t, planT(860, 760, 0.16), { kind: 'lancia', power: pw });
  ctx.restore();
  label(ctx, 'AUDI QUATTRO', 1500, 380, COLOR.paper, ap(0.4), { size: 26, spacing: 7, weight: 800 });
  label(ctx, 'tracción total', 1500, 426, COLOR.blue, prog(t, at(11, 4.4), at(11, 4.9)), { size: 30, spacing: 0, weight: 700 });
  label(ctx, 'LANCIA', 1500, 740, COLOR.paper, ap(0.6), { size: 26, spacing: 7, weight: 800 });
  label(ctx, 'propulsión trasera', 1500, 786, COLOR.red, prog(t, at(11, 2.6), at(11, 3.1)), { size: 30, spacing: 0, weight: 700 });
  side(t, 'PARA LANCIA', ['Presupuesto', 'limitado'], s0 + 0.4, { y: 230, size: 80, maxW: 560 });
}

// «…aquella norma era una sentencia de muerte… a menos que reescribieran las reglas del juego.»
function sSentence(t, s0, s1) {
  bg(); dots(0.03);
  const t2 = at(13, -0.1);
  lines(t, ['Una sentencia', 'de muerte…'], M, 500, 150, 150, s0 + 0.3, { exit: [t2 - 0.35, t2] });
  if (t >= t2 - 0.1) {
    lines(t, ['…a menos que', 'reescribieran', 'las reglas'], M, 400, 150, 150, t2 + 0.05, { colors: [COLOR.paper, COLOR.paper, COLOR.yellow] });
    // Trazo de lápiz que «reescribe»: subraya «las reglas».
    stripesH(ctx, 760, 10, prog(t, t2 + 1.0, t2 + 1.8), 0, { x0: M, x1: M + 700 });
  }
}

// Las entrañas: corte técnico del cliente en 3D.
// El coche de las 200 unidades fantasma: el 037 se dibuja, se rellena y deja copias fantasma detrás.
function sHero(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const sc = lerp(0.3, 0.33, u);
  const o = camAt(1500, 0, lerp(1010, 1050, u), 830, sc);
  const ghosts = ease.out(prog(t, at(15, 0.9), at(15, 2.6)));
  for (let k = 5; k >= 1; k--) {
    const g = clamp(ghosts * 5 - (5 - k));
    if (g <= 0) continue;
    const og = { ...o, cx: o.cx + k * 120 * g, gy: o.gy - k * 46 * g };
    drawL037(t, og, { mode: 'wire', draw: 1, color: `rgba(232,233,230,${0.32 - k * 0.045})`, lw: 2, wheelsA: 0.6 });
  }
  const d = prog(t, s0 + 0.1, s0 + 1.6);
  if (d < 1) drawL037(t, o, { mode: 'wire', draw: ease.inOut(d) });
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 1.3, s0 + 2.0));
  drawL037(t, o, { mode: 'solid', livery: 'martini' });
  ctx.restore();
  tag(t, 'LANCIA RALLY 037', M, 210, s0 + 0.5);
  lines(t, ['El coche de las 200', 'unidades fantasma'], M, 320, 104, 100, at(15, 0.2), { maxW: 1100 });
}

// «A principios de los años 80… Audi había demostrado que la tracción total era el futuro.»
function sAWD(t, s0, s1) {
  bg(); dots(0.03);
  const P = planT(960, 560, 0.2);
  drawPlanCar(t, P, { kind: 'audi', power: clamp((t - s0 - 0.6) / 1.4), a: ease.out(prog(t, s0, s0 + 0.6)) });
  // Agarre disponible: cuatro ruedas frente a dos.
  const y = 900, x0 = 880;
  const g4 = ease.out(prog(t, s0 + 1.2, s0 + 2.4)), g2 = ease.out(prog(t, at(19, 0.2), at(19, 1.4)));
  meter(t, x0, y - 80, 760, g4, ease.out(prog(t, s0 + 1.0, s0 + 1.4)), 'CUATRO RUEDAS MOTRICES', COLOR.blue);
  meter(t, x0, y, 760, g2 * 0.55, ease.out(prog(t, at(19, 0), at(19, 0.4))), 'DOS RUEDAS MOTRICES', 'rgba(232,233,230,0.6)');
  side(t, 'AUDI', ['La tracción total', 'era el futuro'], s0 + 0.3, { y: 300, size: 88, maxW: 640 });
}

// «En Turín, Cesare Fiorio y el brillante ingeniero Sergio Limone…»
// «…desarrollar un sistema de tracción a las cuatro ruedas fiable desde cero llevaría años…»
function sYears(t, s0, s1) {
  bg(); dots(0.03);
  const x0 = M, x1 = W - M, y = 800;
  const ap = ease.out(prog(t, s0 + 0.1, s0 + 0.6));
  ctx.save(); ctx.globalAlpha = ap;
  ctx.fillStyle = 'rgba(232,233,230,0.25)'; ctx.fillRect(x0, y, x1 - x0, 2);
  ctx.restore();
  // Tracción total fiable desde cero: un desarrollo largo (años).
  const pL = ease.inOut(prog(t, s0 + 0.4, s0 + 3.2));
  ctx.fillStyle = COLOR.blue; ctx.fillRect(x0, y - 120, (x1 - x0) * pL, 44);
  label(ctx, 'TRACCIÓN TOTAL FIABLE DESDE CERO', x0, y - 146, DIM, ap, { size: 24, spacing: 6, weight: 700 });
  label(ctx, 'años', x0 + (x1 - x0) * pL - 16, y - 88, COLOR.ink, prog(t, s0 + 2.6, s0 + 3.1), { size: 30, spacing: 0, weight: 800, align: 'right' });
  // Lancia: ganar ya.
  const pS = ease.outExpo(prog(t, at(22, 0), at(22, 0.6)));
  ctx.fillStyle = COLOR.red; ctx.fillRect(x0, y + 76, 60 * pS, 44);
  label(ctx, 'LANCIA', x0, y + 50, DIM, prog(t, at(22, -0.2), at(22, 0.2)), { size: 24, spacing: 6, weight: 700 });
  label(ctx, 'ganar de inmediato', x0 + 84, y + 110, COLOR.paper, prog(t, at(22, 0.2), at(22, 0.7)), { size: 34, spacing: 0, weight: 700 });
  tag(t, 'TURÍN', M, 250, s0 + 0.1);
  lines(t, ['Desarrollar un 4×4', 'llevaría años'], M, 360, 100, 96, s0 + 0.25, { maxW: 1200 });
}

// Motor central, ligero, reparto de pesos y propulsión trasera: radiografía lateral del 037.
function sMidEngine(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1220, 0, 940, 860, 0.4);
  const eng = ease.out(prog(t, s0 + 0.2, s0 + 0.8));
  drawL037(t, o, { mode: 'xray', bodyA: 0.14, internals: () => {
    drawTubes(o, CAGE, 1, { lw: 2, color: 'rgba(232,233,230,0.35)' });
    drawEngineSide(t, o, { a: eng, hot: 0.55 * eng, hl: 'engine', volumex: 0.5, gearbox: 0.6 });
  } });
  pin(t, tX(o, 340), tY(o, 380), tX(o, 340) - 120, 260, 'MOTOR CENTRAL', s0 + 0.5, COLOR.paper, 'right');
  // Reparto de pesos: el centro de gravedad cae entre ejes y una balanza se nivela.
  const bal = at(26, 0.1);
  const bp = ease.out(prog(t, bal, bal + 0.6));
  if (bp > 0) {
    const cgx = tX(o, 1220 - 80), y = 960;
    const tilt = 0.22 * (1 - ease.inOut(prog(t, bal + 0.3, bal + 1.6)));
    ctx.save(); ctx.globalAlpha = bp; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cgx - 28, y + 40); ctx.lineTo(cgx, y); ctx.lineTo(cgx + 28, y + 40); ctx.closePath(); ctx.stroke();
    ctx.translate(cgx, y); ctx.rotate(tilt);
    ctx.fillStyle = COLOR.yellow; ctx.fillRect(-tX(o, 1220) + tX(o, 0), -5, (tX(o, WB) - tX(o, 0)), 10);
    ctx.restore();
    label(ctx, 'REPARTO DE PESOS', cgx, y + 84, COLOR.yellow, prog(t, bal + 0.4, bal + 0.9), { size: 24, spacing: 7, weight: 800, align: 'center' });
  }
  // Propulsión trasera: la rueda trasera se enciende.
  const rw = ease.out(prog(t, at(26, 1.5), at(26, 2.1)));
  if (rw > 0) {
    ctx.save(); ctx.globalAlpha = rw; ctx.strokeStyle = COLOR.red; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(tX(o, 0), tY(o, TR), TR * o.s + 8, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    label(ctx, 'TRACCIÓN TRASERA', tX(o, 0), tY(o, TR) - TR * o.s - 40, COLOR.red, rw, { size: 24, spacing: 7, weight: 800, align: 'center' });
  }
  label(ctx, 'ligero como una pluma', W - M, 240, DIM, prog(t, at(25, 0), at(25, 0.5)), { size: 40, spacing: 0, weight: 600, align: 'right' });
}

// Ficha de homologación: requisito de las 200 Stradale.
function sFicha(t, s0, s1) {
  bg(); dots(0.03);
  const u = ease.inOut(span(t, s0, s1));
  ctx.save();
  ctx.translate(1350, 560); ctx.rotate(lerp(-0.04, -0.015, u)); ctx.scale(lerp(1.04, 1.0, u), lerp(1.04, 1.0, u));
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20;
  const im = A.ficha, h = 900, w = h * im.width / im.height;
  ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.6));
  ctx.drawImage(im, -w / 2, -h / 2, w, h);
  ctx.restore();
  tag(t, 'FICHA DE HOMOLOGACIÓN · GRUPO B', M, 330, s0 + 0.2);
  lines(t, ['200 unidades', 'Stradale'], M, 450, 120, 120, s0 + 0.4, { maxW: 700 });
  label(ctx, 'ya fabricadas', M, 640, COLOR.paper, prog(t, at(29, 5.4), at(29, 5.9)), { size: 40, spacing: 0, weight: 700 });
  label(ctx, 'e inspeccionadas por la FIA', M, 700, DIM, prog(t, at(29, 6.4), at(29, 6.9)), { size: 40, spacing: 0, weight: 600 });
}

// «El reglamento permitía partir de un coche existente o construir un vehículo desde cero.»
function sTwoPaths(t, s0, s1) {
  bg(); dots(0.03);
  const cx = [560, 1360], y = 560;
  const pa = ease.outExpo(prog(t, s0 + 0.2, s0 + 0.9)), pb = ease.outExpo(prog(t, at(31, 3.0), at(31, 3.7)));
  // Coche existente: perfil de serie sólido.
  ctx.save(); ctx.globalAlpha = pa; ctx.translate(0, (1 - pa) * 60);
  drawMontecarlo(t, camAt(1150, 0, cx[0], y + 120, 0.17), {});
  ctx.restore();
  label(ctx, 'COCHE EXISTENTE', cx[0], y + 230, COLOR.paper, pa, { size: 28, spacing: 8, weight: 800, align: 'center' });
  // Desde cero: plano en blanco con retícula que traza un coche.
  ctx.save(); ctx.globalAlpha = pb; ctx.translate(0, (1 - pb) * 60);
  ctx.strokeStyle = 'rgba(127,180,221,0.25)'; ctx.lineWidth = 1;
  for (let x = cx[1] - 320; x <= cx[1] + 320; x += 40) { ctx.beginPath(); ctx.moveTo(x, y - 140); ctx.lineTo(x, y + 140); ctx.stroke(); }
  for (let yy = y - 140; yy <= y + 140; yy += 40) { ctx.beginPath(); ctx.moveTo(cx[1] - 320, yy); ctx.lineTo(cx[1] + 320, yy); ctx.stroke(); }
  drawL037(t, camAt(1500, 0, cx[1], y + 120, 0.15), { mode: 'wire', draw: ease.inOut(prog(t, at(31, 3.4), at(31, 5.4))), color: COLOR.blue, lw: 2 });
  ctx.restore();
  label(ctx, 'DESDE CERO', cx[1], y + 230, COLOR.paper, pb, { size: 28, spacing: 8, weight: 800, align: 'center' });
  label(ctx, 'o', W / 2, y + 20, DIM, pb, { size: 48, spacing: 0, weight: 600, align: 'center' });
  tag(t, 'EL REGLAMENTO PERMITÍA', W / 2, 250, s0 + 0.1, COLOR.yellow, { align: 'center' });
}

// El Beta Montecarlo: se conserva la célula central y se amputan las secciones delantera y trasera.
function sAmputate(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1150, 0, 980, 860, 0.36);
  const cell = ease.out(prog(t, at(32, 3.2), at(32, 4.0)));
  const cut = prog(t, at(33, -0.4), at(33, 0.6));
  const sep = 700 * ease.inOut(prog(t, at(33, 0.9), at(33, 2.4)));
  const fall = 600 * ease.inExpo(prog(t, at(33, 2.0), at(33, 3.4)));
  drawMontecarlo(t, o, { cut, sep, fall, cellHi: cell * (1 - prog(t, at(33, 0.6), at(33, 1.2))) });
  tag(t, 'LANCIA BETA MONTECARLO · DE SERIE', M, 200, s0 + 0.2);
  if (t < at(33, -0.3)) lines(t, ['Solo la célula central'], M, 300, 96, 88, at(32, 3.4), { exit: [at(33, -0.7), at(33, -0.3)] });
  else lines(t, ['Delante y detrás:', 'amputado'], M, 300, 96, 88, at(33, -0.2), { colors: [COLOR.paper, COLOR.red] });
}

// Dos subchasis tubulares de acero soldados a la célula.
function sFrames(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = camAt(1300, 0, 1000, 900, lerp(0.4, 0.43, u));
  // Célula central conservada (silueta del habitáculo del Montecarlo).
  ctx.save(); ctx.beginPath(); ctx.rect(tX(o, CELL_X0 + 170), 0, (CELL_X1 - CELL_X0 + 300) * o.s, H); ctx.clip();
  drawL037(t, o, { mode: 'xray', bodyA: 0.12, wheelsA: 0 });
  ctx.restore();
  const pr = prog(t, s0 + 0.5, at(35, 4.0)), pf = prog(t, s0 + 1.0, at(35, 4.6));
  drawTubes(o, FRAME_R, pr, { steel: true, lw: 6, weld: 1 });
  drawTubes(o, FRAME_F, pf, { steel: true, lw: 6, weld: 1 });
  drawNodes(o, FRAME_R, ease.out(prog(t, at(35, 4.0), at(35, 4.6))));
  drawNodes(o, FRAME_F, ease.out(prog(t, at(35, 4.6), at(35, 5.2))));
  tag(t, 'EN SU LUGAR', M, 200, s0 + 0.2);
  lines(t, ['Dos subchasis tubulares', 'de acero'], M, 300, 96, 88, s0 + 0.4, { maxW: 1300 });
}

// Doble triángulo con recorridos gigantescos (vista frontal).
function sWishbone(t, s0, s1) {
  bg(); dots(0.03);
  const ap = ease.out(prog(t, s0, s0 + 0.5));
  const ph = Math.max(0, t - s0 - 0.6);
  const travel = 120 * Math.sin(ph * 2.2) * ease.inOut(clamp(ph / 1.2));
  drawWishbone(t, { cx: 1180, cy: 600, s: 0.85, travel, a: ap, arcs: ease.out(prog(t, s0 + 0.8, s0 + 1.6)) });
  dimV(1560, 600 - 160 * 0.85, 600 + 160 * 0.85, ease.out(prog(t, s0 + 1.2, s0 + 1.8)), 'RECORRIDO');
  tag(t, 'SUSPENSIÓN', M, 400, s0 + 0.15);
  lines(t, ['Doble', 'triángulo'], M, 520, 120, 120, s0 + 0.3, { maxW: 600 });
  label(ctx, 'recorridos gigantescos', M, 700, DIM, prog(t, s0 + 1.0, s0 + 1.5), { size: 40, spacing: 0, weight: 600 });
}

// Motor: de transversal (Montecarlo) a longitudinal (037), en planta.
function sEngineRot(t, s0, s1) {
  bg(); dots(0.03);
  const P = planT(1080, 560, 0.24);
  const rot = 1 - ease.inOut(prog(t, s0 + 0.5, s0 + 2.0));
  drawPlanCar(t, P, { kind: 'lancia', livery: false, engineRot: rot, hl: 1, a: ease.out(prog(t, s0, s0 + 0.5)) });
  const lon = t > s0 + 1.4;
  tag(t, 'MOTOR', M, 260, s0 + 0.1);
  label(ctx, lon ? 'longitudinal' : 'transversal', M, 360, lon ? COLOR.paper : DIM, 1, { size: 64, spacing: 0, weight: 800 });
  label(ctx, 'no transversal como en el original', M, 430, DIM, prog(t, at(36, 0.1), at(36, 0.6)), { size: 34, spacing: 0, weight: 600 });
}

// Pininfarina: fibra de vidrio reforzada con Kevlar.
function sKevlar(t, s0, s1) {
  bg();
  drawWeave(t, { x: 980, y: 0, w: 940, h: H, p: prog(t, s0 + 0.1, s0 + 2.6), cell: 46 });
  const g = ctx.createLinearGradient(980, 0, 1260, 0);
  g.addColorStop(0, 'rgba(11,12,14,1)'); g.addColorStop(1, 'rgba(11,12,14,0)');
  ctx.fillStyle = g; ctx.fillRect(980, 0, 280, H);
  tag(t, 'CARROCERÍA DE PININFARINA', M, 430, s0 + 0.1);
  lines(t, ['Fibra de vidrio', 'y Kevlar'], M, 550, 120, 116, s0 + 0.3, { maxW: 800 });
  label(ctx, 'reforzada con Kevlar', M, 740, DIM, prog(t, at(38, 1.6), at(38, 2.1)), { size: 40, spacing: 0, weight: 600 });
}

// La cáscara en tres piezas: delantera, central y trasera se levantan y descubren el prototipo.
function sExplode(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1220, 0, 1000, 960, 0.36);
  const ex = ease.inOut(prog(t, s0 + 1.0, s0 + 2.8));
  // Debajo: el prototipo de carreras (bastidor, motor, caja).
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 1.2, s0 + 2.2));
  drawTubes(o, FRAME_R, 1, { steel: true, lw: 5 });
  drawTubes(o, FRAME_F, 1, { steel: true, lw: 5 });
  drawTubes(o, CAGE, 1, { lw: 3, color: 'rgba(232,233,230,0.55)' });
  drawEngineSide(t, o, { volumex: 1, gearbox: 1 });
  drawCabinSide(o, 0.8);
  ctx.restore();
  wheelsMM(o, {});
  // Tres piezas de carrocería: cortes en x = 560 y x = 2110.
  const parts = [[-700, 560, -260, 260], [560, 2110, 0, 360], [2110, 3700, 260, 260]];
  parts.forEach(([x0, x1, dx, dy], i) => {
    const k = clamp(ex * 1.25 - i * 0.12);
    ctx.save();
    ctx.translate(dx * k * o.s, -dy * k * o.s);
    ctx.beginPath(); ctx.rect(tX(o, x0), 0, (x1 - x0) * o.s, H); ctx.clip();
    ctx.globalAlpha = lerp(1, 0.9, k);
    drawL037(t, o, { mode: 'solid', livery: 'martini', shadow: 1 - k, wheelsA: 0 });
    ctx.restore();
  });
  // Etiquetas de las piezas.
  const lp = prog(t, s0 + 2.6, s0 + 3.2);
  label(ctx, 'TRASERA', tX(o, -70 - 260), tY(o, 1014 + 260 + 110), COLOR.yellow, lp, { size: 22, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'CENTRAL', tX(o, 1335), tY(o, 1172 + 360 + 110), COLOR.yellow, lp, { size: 22, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'DELANTERA', tX(o, 2950 + 260), tY(o, 812 + 260 + 110), COLOR.yellow, lp, { size: 22, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'UNA CÁSCARA DESMONTABLE', M, 170, s0 + 0.2);
  lines(t, ['En tres piezas'], M, 270, 96, 88, s0 + 0.4);
}
