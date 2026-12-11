// ---------------------------------------------------------------------------
// Escenas del documental del depósito del Focus RS WRC 03.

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
  revealText(ctx, 'El tanque secreto que Ford', W / 2, 770, FONT.display(800, 100), COLOR.paper, prog(t, at(0) - 0.05, at(0) + 0.7), { align: 'center', stagger: 0.012 });
  revealText(ctx, 'escondió en el Focus RS', W / 2, 882, FONT.display(800, 100), COLOR.paper, prog(t, at(0) + 1.1, at(0) + 1.8), { align: 'center', stagger: 0.012 });
  ctx.restore();
  stripesH(ctx, 940, 10, prog(t, at(0) + 1.6, at(0) + 2.3), prog(t, s1 - 0.5, s1 - 0.1), { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// «…siempre buscan la forma de almacenar energía donde nadie mira.» El coche en sombra y un hueco que se ilumina.
function sStore(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1380, 0, 1060, 960, 0.34);
  drawFocus(t, o, { mode: 'xray', bodyA: 0.1, wheelsA: 0.6 });
  const p = ease.out(prog(t, at(3, 0.6), at(3, 1.6)));
  if (p > 0) {
    ctx.save(); ctx.globalAlpha = p; mmPath(o, TANK); ctx.fillStyle = 'rgba(233,168,37,0.85)'; ctx.fill(); ctx.restore();
    const [x, y] = [tX(o, -585), tY(o, 420)];
    ctx.save(); ctx.globalAlpha = p * (1 - prog(t, at(3, 1.6), at(3, 3.0))); ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 40 + 120 * prog(t, at(3, 1.0), at(3, 3.0)), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  }
  tag(t, 'CUANDO SE TOPAN CON UN MURO', M, 200, s0 + 0.1);
  lines(t, ['Almacenar energía', 'donde nadie mira'], M, 300, 96, 92, at(3, 0), { maxW: 1100 });
}

// 2003: el Focus RS WRC 03 se dibuja; la radiografía descubre el secreto de la trasera.
function sFocus03(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = camAt(1380, 0, lerp(1020, 1050, u), 960, lerp(0.33, 0.345, u));
  const d = prog(t, s0 + 0.1, s0 + 1.8);
  const xr = ease.inOut(prog(t, at(5, 5.6), at(5, 6.6)));
  if (d < 1) drawFocus(t, o, { mode: 'wire', draw: ease.inOut(d) });
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 1.4, s0 + 2.2)) * (1 - xr); drawFocus(t, o, { mode: 'solid' }); ctx.restore();
  if (xr > 0) {
    ctx.save(); ctx.globalAlpha = xr;
    drawFocus(t, o, { mode: 'xray', internals: () => drawSystem(t, o, { hl: 'tank', fill: 0.5, pipeA: 0 }) });
    ctx.restore();
    pin(t, tX(o, -590), tY(o, 380), tX(o, -590) + 40, tY(o, 380) + 150, 'LA PARTE TRASERA', at(5, 6.6), COLOR.yellow, 'left');
  }
  tag(t, '2003 · FORD FOCUS RS WRC 03', M, 200, s0 + 0.3);
  if (t < at(5, 5.4)) lines(t, ['Un rediseño aerodinámico'], M, 300, 96, 92, at(5, 2.0), { exit: [at(5, 5.0), at(5, 5.4)], maxW: 1300 });
  else lines(t, ['Y un secreto mecánico'], M, 300, 96, 92, at(5, 5.5), { maxW: 1300, colors: [COLOR.yellow] });
}

// Depósito de aire a presión, de titanio.
function sTankReveal(t, s0, s1) {
  bg(); dots(0.03);
  const u = ease.inOut(span(t, s0, s1));
  const ap = ease.outExpo(prog(t, s0, s0 + 0.8));
  ctx.save(); ctx.globalAlpha = ap; ctx.translate(0, (1 - ap) * 60);
  drawTankBox(t, { cx: 1240, cy: 640, s: lerp(0.92, 1.0, u), seams: ease.out(prog(t, s0 + 0.6, s0 + 1.4)), cut: ease.out(prog(t, s0 + 1.4, s0 + 2.2)), fill: ease.inOut(prog(t, s0 + 1.4, s1)) });
  ctx.restore();
  tag(t, 'DE GRAN CAPACIDAD', M, 220, s0 + 0.1);
  lines(t, ['Un depósito de aire', 'a presión'], M, 330, 96, 92, s0 + 0.2, { maxW: 900 });
  label(ctx, 'fabricado en titanio', M, 500, DIM, prog(t, s0 + 1.6, s0 + 2.1), { size: 40, spacing: 0, weight: 600 });
}

// Unos cuatro metros de tubería hasta la admisión.
function sPipeCar(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1380, 0, 1020, 940, 0.34);
  const dp = ease.inOut(prog(t, s0 + 0.4, s0 + 2.6));
  drawFocus(t, o, { mode: 'xray', bodyA: 0.12, internals: () => drawSystem(t, o, { draw: dp, fill: 0.5, toTank: dp >= 1 ? 1 : 0 }) });
  if (dp > 0.1) dimLine(tX(o, -500), tX(o, 2420), tY(o, 0) + 70, ease.out(prog(t, s0 + 2.2, s0 + 2.8)), COLOR.yellow, 'UNOS CUATRO METROS DE TUBERÍA');
  tag(t, 'CONECTADO AL CIRCUITO DE ADMISIÓN', M, 200, s0 + 0.1);
  lines(t, ['Desde la trasera', 'hasta el motor'], M, 300, 96, 92, s0 + 0.2, { maxW: 1000 });
}

// No era una trampa burda: la brida no se saltaba.
function sNotCheat(t, s0, s1) {
  bg(); dots(0.03);
  const items = [['Una trampa burda', at(8, 0.1)], ['Una manguera saltándose la brida', at(8, 1.4)]];
  items.forEach(([w, t0], i) => {
    const y = 470 + i * 150;
    revealText(ctx, w, M, y, FONT.display(700, 88), COLOR.paper, prog(t, t0 - 0.2, t0 + 0.4), { stagger: 0.012 });
    const sp = ease.inOut(prog(t, t0 + 0.6, t0 + 1.0));
    if (sp > 0) { ctx.save(); ctx.font = FONT.display(700, 88); const wd = ctx.measureText(w).width; ctx.fillStyle = COLOR.red; ctx.fillRect(M - 10, y - 32, (wd + 20) * sp, 9); ctx.restore(); }
  });
  tag(t, 'NO ERA', M, 300, s0 + 0.1);
}

// Ingeniería térmica y neumática en plena zona gris.
function sGrey(t, s0, s1) {
  bg(); dots(0.03);
  const g = ease.inOut(prog(t, s0 + 1.6, s0 + 3.0));
  ctx.save(); ctx.globalAlpha = 0.18 * g; ctx.fillStyle = COLOR.steel; ctx.fillRect(W * 0.5, 0, W * 0.5, H); ctx.restore();
  lines(t, ['Ingeniería térmica', 'y neumática'], M, 470, 120, 116, s0 + 0.2, { maxW: 1100 });
  label(ctx, 'EN PLENA ZONA GRIS DEL REGLAMENTO', M, 700, COLOR.steel, prog(t, s0 + 1.8, s0 + 2.3), { size: 30, spacing: 8, weight: 800 });
  tag(t, 'ERA UNA JUGADA DE', M, 320, s0 + 0.1);
}

// Circuito con el anti-lag: la mariposa se cierra y la turbina sigue soplando.
function sALS(t, s0, s1) {
  bg(); dots(0.025);
  const thr = 1 - ease.inOut(prog(t, at(13, 0.6), at(13, 1.4)));
  const als = ease.out(prog(t, at(14, 0.2), at(14, 1.2)));
  drawCircuit(t, { thr, als, press: 1 - thr, a: ease.out(prog(t, s0, s0 + 0.6)) });
  tag(t, 'CON EL ANTI-LAG', M, 180, s0 + 0.1);
  if (t < at(14, 4.0)) lines(t, ['La turbina sigue soplando'], M, 280, 90, 86, at(14, 0), { exit: [at(14, 3.6), at(14, 4.0)], maxW: 1500 });
  else lines(t, ['El compresor sigue comprimiendo'], M, 280, 90, 86, at(14, 4.1), { maxW: 1600 });
}

// El aire comprimido busca salida: sobrepresiones y contrapulsos.
function sOverpress(t, s0, s1) {
  bg(); dots(0.025);
  const pulse = 0.5 + 0.5 * Math.sin((t - s0) * 7);
  drawCircuit(t, { thr: 0, als: 1, press: 0.85 + 0.15 * pulse });
  // Ondas de contrapulso en la mariposa cerrada.
  const [x, y] = CIRC.thr;
  for (let k = 0; k < 3; k++) {
    const ph = ((t - s0) * 1.2 + k / 3) % 1;
    ctx.save(); ctx.globalAlpha = (1 - ph) * ease.out(prog(t, at(17, 0), at(17, 0.6))); ctx.strokeStyle = COLOR.red; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(x, y, 40 + ph * 140, Math.PI * 0.6, Math.PI * 1.4); ctx.stroke(); ctx.restore();
  }
  tag(t, 'ESE AIRE COMPRIMIDO BUSCA SALIDA', M, 180, s0 + 0.1);
  if (t < at(17, -0.2)) lines(t, ['Atrapado o desperdiciado'], M, 280, 90, 86, at(16, 0), { exit: [at(17, -0.6), at(17, -0.2)], maxW: 1500 });
  else lines(t, ['Sobrepresiones y contrapulsos'], M, 280, 90, 86, at(17, 0.6), { maxW: 1600, colors: [COLOR.red] });
}

// ¿Y si lo canalizaran hacia un pulmón?
function sLung(t, s0, s1) {
  bg(); dots(0.025);
  const st = ease.inOut(prog(t, s0 + 0.4, s0 + 1.6));
  const v = ease.inOut(prog(t, s0 + 1.6, s0 + 2.2));
  drawCircuit(t, { thr: 0, als: 1, press: 0.7, showTank: st, valve: v, toTank: v, tank: 0.6 * ease.inOut(prog(t, s0 + 2.0, s1)) });
  tag(t, 'LA OPORTUNIDAD', M, 180, s0 + 0.1);
  lines(t, ['¿Un pulmón de aire a presión?'], M, 280, 90, 86, s0 + 0.3, { maxW: 1600, colors: [COLOR.yellow] });
}

// 45 litros, planchas de titanio de unos 2 mm.
function sTankSpec(t, s0, s1) {
  bg(); dots(0.03);
  const ex = ease.inOut(prog(t, at(21, 3.4), at(21, 4.6)));
  const b = drawTankBox(t, { cx: 1180, cy: 640, s: 0.95, explode: ex, seams: 1, cut: 0 });
  // Espesor de la plancha: lupa sobre la arista.
  const zp = ease.out(prog(t, at(21, 4.2), at(21, 4.8)));
  if (zp > 0) {
    const zx = b.x0 + b.L - 40, zy = b.y0 + 30;
    ctx.save(); ctx.globalAlpha = zp; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(zx, zy, 26, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(zx + 20, zy - 20); ctx.lineTo(1600, 300); ctx.stroke();
    ctx.fillStyle = COLOR.ink; ctx.beginPath(); ctx.arc(1660, 260, 90, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#A7ACB2'; ctx.fillRect(1590, 240, 140, 18); ctx.fillStyle = '#6E737A'; ctx.fillRect(1700, 258, 18, 70);
    ctx.restore();
    label(ctx, '≈ 2 MM', 1660, 390, COLOR.yellow, zp, { size: 24, spacing: 4, weight: 800, align: 'center' });
  }
  tag(t, 'EL CORAZÓN DEL INVENTO', M, 220, s0 + 0.1);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(21, 1.6), at(21, 2.0))); counter(45 * ease.outExpo(prog(t, at(21, 1.6), at(21, 2.8))), M - 6, 440, 200, COLOR.paper, 'left', 2); ctx.restore();
  label(ctx, 'litros', M + 250, 440, DIM, prog(t, at(21, 2.2), at(21, 2.6)), { size: 56, spacing: 0, weight: 700 });
  label(ctx, 'planchas de titanio', M, 520, COLOR.paper, prog(t, at(21, 3.0), at(21, 3.5)), { size: 40, spacing: 0, weight: 700 });
}

// Tubería: unos 4 m y 30 mm, gobernada por una válvula.
function sPipeSpec(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = camAt(lerp(1300, 1800, u), 0, 960, lerp(930, 985, u), lerp(0.36, 0.4, u));
  drawFocus(t, o, { mode: 'xray', bodyA: 0.1, internals: () => drawSystem(t, o, { hl: t > at(25, -0.2) ? 'valve' : 'pipe', fill: 0.5, valve: ease.inOut(prog(t, at(25, 0.2), at(25, 1.0))) }) });
  pin(t, tX(o, 1000), tY(o, 270), tX(o, 1000), 1035, 'Ø 30 MM · UNOS 4 M', s0 + 1.0, COLOR.yellow, 'center');
  if (t > at(25, -0.2)) pin(t, tX(o, VALVE_P[0]), tY(o, VALVE_P[1] + 90), tX(o, VALVE_P[0]) + 170, 560, 'VÁLVULA', at(25, 0), COLOR.yellow, 'left');
  tag(t, 'DESDE ALLÍ PARTÍA', M, 200, s0 + 0.1);
  lines(t, ['Una canalización', 'hasta la admisión'], M, 300, 96, 92, s0 + 0.2, { maxW: 1000 });
}

// Carga: al levantar, el anti-lag sigue generando presión y la válvula la deriva al depósito.
function sCharge(t, s0, s1) {
  bg(); dots(0.025);
  const thr = 1 - ease.inOut(prog(t, s0 + 0.2, s0 + 1.0));
  const v = ease.inOut(prog(t, at(27, 0.4), at(27, 1.0)));
  drawCircuit(t, { thr, als: 1 - thr, press: 0.8, showTank: 1, valve: v, toTank: v, tank: 0.1 + 0.8 * ease.inOut(prog(t, at(27, 0.6), s1 + 0.4)) });
  tag(t, 'AL LEVANTAR EL ACELERADOR', M, 180, s0 + 0.1);
  lines(t, ['El exceso, al depósito'], M, 280, 90, 86, at(27, 0), { maxW: 1500, colors: [COLOR.yellow] });
}
// Descarga: al volver a pisar, la reserva entrega presión de inmediato.
function sDischarge(t, s0, s1) {
  bg(); dots(0.025);
  const thr = ease.inOut(prog(t, s0 + 0.3, s0 + 1.0));
  const d = ease.out(prog(t, s0 + 0.6, s0 + 1.2));
  drawCircuit(t, { thr, als: 1 - thr, press: 0.9, showTank: 1, valve: d, fromTank: d * (1 - prog(t, at(30, 1.0), at(30, 3.0))), tank: 0.9 - 0.75 * ease.out(prog(t, s0 + 0.8, at(30, 2.0))) });
  tag(t, 'AL VOLVER A PISAR', M, 180, s0 + 0.1);
  if (t < at(30, -0.2)) lines(t, ['Presión de soplado inmediata'], M, 280, 90, 86, at(29, 0), { exit: [at(30, -0.6), at(30, -0.2)], maxW: 1600, colors: [COLOR.fire] });
  else lines(t, ['Menos retardo al acelerar'], M, 280, 90, 86, at(30, 0), { maxW: 1600 });
}

// Presión de soplado en una secuencia de curvas: sin y con depósito.
function sBoostCycles(t, s0, s1) {
  bg(); dots(0.03);
  const x = 140, y = 380, w = 1640, h = 460;
  axes(x, y, w, h, prog(t, s0 + 0.1, s0 + 0.6), { xl: 'TIEMPO', yl: 'PRESIÓN DE SOPLADO' });
  const N = 4;
  const lift = (u) => { const ph = (u * N) % 1; return ph > 0.55 && ph < 0.72; };
  const without = (u) => { const ph = (u * N) % 1; if (ph < 0.55) return 0.82; if (ph < 0.72) return 0.82 - 0.3 * ease.out((ph - 0.55) / 0.17); const r = (ph - 0.72) / 0.28; return 0.52 + 0.3 * ease.inOut(clamp(r * 1.25)); };
  const withT = (u) => { const ph = (u * N) % 1; if (ph < 0.55) return 0.82; if (ph < 0.72) return 0.82 - 0.12 * ease.out((ph - 0.55) / 0.17); const r = (ph - 0.72) / 0.28; return 0.7 + 0.12 * ease.out(clamp(r * 4)); };
  // Zonas de retención (pie levantado).
  ctx.save(); ctx.globalAlpha = 0.08 * ease.out(prog(t, s0 + 0.4, s0 + 1.0)); ctx.fillStyle = COLOR.paper;
  for (let k = 0; k < N; k++) ctx.fillRect(x + w * ((k + 0.55) / N), y, w * (0.17 / N), h);
  ctx.restore();
  void lift;
  plot(x, y, w, h, without, prog(t, s0 + 0.6, s0 + 3.0), 'rgba(232,233,230,0.5)', 4, { dash: [10, 8] });
  plot(x, y, w, h, withT, prog(t, at(34, 0), at(34, 2.4)), COLOR.yellow, 6);
  label(ctx, 'SIN DEPÓSITO', x + w - 10, y + h * 0.5, DIM, prog(t, s0 + 2.6, s0 + 3.1), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'CON DEPÓSITO', x + w - 10, y + 50, COLOR.yellow, prog(t, at(34, 2.0), at(34, 2.5)), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'PIE LEVANTADO', x + w * (0.63 / N), y + h + 50, DIM, prog(t, s0 + 0.8, s0 + 1.3), { size: 18, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'A LA SALIDA DE CADA CURVA', M, 180, s0 + 0.1);
  if (t < at(34, -0.2)) lines(t, ['Cada milisegundo cuesta décimas'], M, 280, 90, 86, s0 + 0.3, { exit: [at(34, -0.6), at(34, -0.2)], maxW: 1650 });
  else lines(t, ['Un amortiguador neumático'], M, 280, 90, 86, at(35, 0), { maxW: 1650, colors: [COLOR.yellow] });
}

// La física real: volumen, pérdidas de carga, temperatura y peso.
function sPhysics(t, s0, s1) {
  bg(); dots(0.03);
  const items = [
    ['Volumen que llenar', at(38, 0)],
    ['Pérdidas de carga en conductos largos', at(39, 0)],
    ['Variaciones térmicas', at(40, 0)],
    ['Un peso extra', at(41, 0)],
  ];
  const cur = items.reduce((k, [, t0], i) => (t >= t0 - 0.1 ? i : k), -1);
  items.forEach(([s, t0], i) => {
    const y = 320 + i * 120;
    const on = i === cur;
    ctx.save(); ctx.globalAlpha = ease.out(prog(t, t0 - 0.1, t0 + 0.3)); ctx.fillStyle = on ? COLOR.yellow : 'rgba(232,233,230,0.3)'; ctx.fillRect(M, y - 40, 8, 52); ctx.restore();
    revealText(ctx, s, M + 30, y, FONT.display(700, 54), on ? COLOR.paper : DIM, prog(t, t0 - 0.1, t0 + 0.5), { stagger: 0.01 });
  });
  // Ilustración del punto activo, a la derecha.
  const cx = 1460, cy = 560;
  if (cur === 0) { const f = ease.inOut(prog(t, items[0][1], items[0][1] + 1.6)); drawTankBox(t, { cx, cy, s: 0.5, cut: 1, fill: f, seams: 1 }); }
  if (cur === 1) {
    for (let i = 0; i < 40; i++) { const u = i / 40; ctx.fillStyle = `rgba(233,168,37,${lerp(0.95, 0.25, u)})`; ctx.fillRect(1160 + u * 600, cy - 18, 16, 36); }
    ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2; ctx.strokeRect(1160, cy - 20, 600, 40);
    label(ctx, 'PRESIÓN', 1160, cy - 50, DIM, 1, { size: 20, spacing: 6, weight: 800 });
    arrowPath([[1160, cy + 80], [1760, cy + 80]], ease.out(prog(t, items[1][1], items[1][1] + 1.2)), DIM, 3, 14);
  }
  if (cur === 2) {
    for (let i = 0; i < 40; i++) { const u = i / 40; ctx.fillStyle = heatCol(lerp(0.85, 0.15, u), 0.9); ctx.fillRect(1160 + u * 600, cy - 18, 16, 36); }
    ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2; ctx.strokeRect(1160, cy - 20, 600, 40);
    label(ctx, 'SE CALIENTA AL COMPRIMIRSE', 1160, cy - 50, COLOR.fire, 1, { size: 20, spacing: 6, weight: 800 });
    label(ctx, 'Y SE ENFRÍA EN EL RECORRIDO', 1760, cy + 80, COLOR.blue, 1, { size: 20, spacing: 6, weight: 800, align: 'right' });
  }
  if (cur === 3) {
    const tilt = -0.12 * ease.outExpo(prog(t, items[3][1] + 0.2, items[3][1] + 1.2));
    ctx.save(); ctx.translate(cx, cy + 60); ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(-30, 80); ctx.lineTo(0, 0); ctx.lineTo(30, 80); ctx.closePath(); ctx.stroke();
    ctx.rotate(tilt); ctx.fillStyle = COLOR.paper; ctx.fillRect(-300, -6, 600, 10);
    ctx.fillStyle = '#8E949B'; ctx.fillRect(160, -86, 120, 80); ctx.restore();
    label(ctx, 'BALANCE GLOBAL DEL COCHE', cx, cy + 200, DIM, 1, { size: 20, spacing: 6, weight: 800, align: 'center' });
  }
  // Mientras la voz dice «45 litros de aire comprimido y cuatro metros de tubería»: las dos cifras, que dejan sitio a la lista.
  const ia = ease.out(prog(t, s0 + 0.4, s0 + 1.1)) * (1 - ease.inOut(prog(t, at(38, -0.5), at(38, -0.05))));
  if (ia > 0) {
    ctx.save(); ctx.globalAlpha *= ia;
    const k = ease.outExpo(prog(t, s0 + 0.4, s0 + 1.6));
    counter(45 * k, M, 640, 230, COLOR.paper, 'left');
    label(ctx, 'LITROS DE AIRE COMPRIMIDO', M + 6, 710, COLOR.yellow, 1, { size: 22, spacing: 6, weight: 800 });
    const k2 = ease.outExpo(prog(t, at(37, 2.0), at(37, 3.0)));
    if (k2 > 0) { ctx.globalAlpha *= k2; counter(4, 1000, 640, 230, COLOR.paper, 'left'); label(ctx, 'METROS DE TUBERÍA', 1006, 710, COLOR.yellow, 1, { size: 22, spacing: 6, weight: 800 }); }
    ctx.restore();
  }
  tag(t, 'FÍSICA REAL', M, 200, s0 + 0.1);
}

// El aire ya había pasado por la brida restrictora oficial.
function sRestrictor(t, s0, s1) {
  bg(); dots(0.025);
  drawCircuit(t, { thr: 1, als: 0, press: 0.6, showTank: 1, valve: 1, toTank: 0.6, tank: 0.6 });
  // Brida delante del compresor.
  const [x, y] = CIRC.comp;
  const p = ease.outExpo(prog(t, s0 + 0.4, s0 + 1.0));
  ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = COLOR.yellow; rr(ctx, x - 20, y + 80, 40, 70, 8); ctx.fill(); ctx.restore();
  pipeRun(t, [[x, y + 260], [x, y + 160]], { a: p, flow: p, flowCol: COLOR.blue, w: 22 });
  label(ctx, 'BRIDA RESTRICTORA', x - 110, y + 125, COLOR.yellow, p, { size: 20, spacing: 6, weight: 800, align: 'right' });
  const ck = ease.outExpo(prog(t, at(44, 0.4), at(44, 1.0)));
  if (ck > 0) { ctx.save(); ctx.globalAlpha = ck; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 8; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(1640, 860); ctx.lineTo(1680, 900); ctx.lineTo(1760, 800); ctx.stroke(); ctx.restore(); }
  label(ctx, 'NO VULNERABA LA NORMA', 1760, 960, COLOR.paper, ck, { size: 22, spacing: 6, weight: 800, align: 'right' });
  tag(t, 'EL AIRE QUE ALIMENTABA EL SISTEMA', M, 180, s0 + 0.1);
  lines(t, ['Ya había pasado por la brida'], M, 280, 90, 86, s0 + 0.3, { maxW: 1600 });
}

// La letra y el espíritu.
function sLetter(t, s0, s1) {
  bg(); dots(0.03);
  const a1 = ease.outExpo(prog(t, at(46, 0.2), at(46, 0.8))), a2 = ease.outExpo(prog(t, at(46, 2.0), at(46, 2.6)));
  ctx.save(); ctx.globalAlpha = a1; ctx.fillStyle = 'rgba(233,168,37,0.12)'; ctx.fillRect(M, 380, 760, 420); ctx.restore();
  ctx.save(); ctx.globalAlpha = a2; ctx.fillStyle = 'rgba(215,38,45,0.12)'; ctx.fillRect(W - M - 760, 380, 760, 420); ctx.restore();
  label(ctx, 'LA LETRA', M + 380, 560, COLOR.yellow, a1, { size: 64, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'cumplida', M + 380, 640, COLOR.paper, a1, { size: 40, spacing: 0, weight: 600, align: 'center' });
  label(ctx, 'EL CRITERIO DE LA FIA', W - M - 380, 560, COLOR.red, a2, { size: 52, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'otra cosa', W - M - 380, 640, COLOR.paper, a2, { size: 40, spacing: 0, weight: 600, align: 'center' });
  tag(t, 'EN EL DEPORTE MOTOR', M, 220, s0 + 0.1);
  lines(t, ['Cumplir la letra no basta'], M, 320, 90, 86, at(46, 0), { maxW: 1600 });
}

// Lo que analizan los comisarios.
function sCriteria(t, s0, s1) {
  bg(); dots(0.03);
  const qs = [['¿Altera el espíritu del reglamento?', at(48, 0)], ['¿Introduce un acumulador de energía neumática no previsto?', at(49, 0)], ['¿Crea ventajas difíciles de verificar en parque cerrado?', at(49, 3.4)]];
  qs.forEach(([q, t0], i) => {
    const y = 440 + i * 150;
    const a = ease.out(prog(t, t0, t0 + 0.5));
    ctx.save(); ctx.globalAlpha = a; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.strokeRect(M, y - 44, 52, 52); ctx.restore();
    revealText(ctx, q, M + 90, y, FONT.display(700, 50), COLOR.paper, prog(t, t0, t0 + 0.6), { stagger: 0.008 });
  });
  tag(t, 'CUANDO LOS COMISARIOS EVALÚAN UN DISPOSITIVO ASÍ', M, 260, s0 + 0.1);
}

// La prohibición: el depósito se tacha.
function sBan(t, s0, s1) {
  bg(); dots(0.03);
  const st = ease.outExpo(prog(t, s0 + 1.2, s0 + 1.5));
  drawTankBox(t, { cx: 1260, cy: 600, s: 0.8, seams: 1, cut: 0 });
  if (st > 0) {
    ctx.save(); ctx.translate(1260, 600); ctx.rotate(-0.08); ctx.scale(lerp(1.6, 1, st), lerp(1.6, 1, st)); ctx.globalAlpha = st;
    ctx.strokeStyle = COLOR.red; ctx.lineWidth = 8; rr(ctx, -300, -70, 600, 140, 16); ctx.stroke();
    ctx.font = FONT.display(800, 84); ctx.fillStyle = COLOR.red; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('PROHIBIDO', 0, 6);
    ctx.restore();
  }
  tag(t, 'ACUMULADORES DE PRESIÓN', M, 300, s0 + 0.1);
  lines(t, ['Un antes', 'y un después'], M, 420, 110, 106, s0 + 0.3, { maxW: 700 });
}

// La carrera armamentística: tanques, válvulas y tuberías ocultas que se multiplican en la carrocería.
function sArms(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1380, 0, 1060, 960, 0.34);
  drawFocus(t, o, { mode: 'xray', bodyA: 0.1 });
  const extra = [[[2300, 300], [1300, 420]], [[700, 700], [-300, 760]], [[1500, 980], [400, 1000]], [[2900, 300], [2300, 250]], [[-200, 400], [-500, 900]]];
  extra.forEach(([[x0, y0], [x1, y1]], i) => {
    const p = ease.outExpo(prog(t, at(54, 0.6) + i * 0.5, at(54, 1.2) + i * 0.5));
    if (p <= 0) return;
    ctx.save(); ctx.globalAlpha = p;
    ctx.strokeStyle = '#A9AEB4'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(tX(o, x0), tY(o, y0)); ctx.lineTo(lerp(tX(o, x0), tX(o, x1), p), lerp(tY(o, y0), tY(o, y1), p)); ctx.stroke();
    ctx.fillStyle = 'rgba(215,38,45,0.75)'; rr(ctx, tX(o, x1) - 34, tY(o, y1) - 22, 68, 44, 8); ctx.fill();
    ctx.restore();
  });
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.6)); mmPath(o, TANK); ctx.fillStyle = 'rgba(215,38,45,0.75)'; ctx.fill(); ctx.restore();
  tag(t, 'PARA LA FIA', M, 200, s0 + 0.1);
  lines(t, ['Una carrera armamentística'], M, 300, 96, 92, at(54, 0), { maxW: 1600 });
  label(ctx, 'tanques, válvulas y tuberías ocultas', M, 370, DIM, prog(t, at(55, 0), at(55, 0.5)), { size: 40, spacing: 0, weight: 600 });
}

// Cierre técnico: el coche con su depósito, «donde los demás solo ven chapa y plástico».
function sOutroCar(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = camAt(1380, 0, lerp(1040, 1070, u), 970, 0.33);
  const xr = ease.inOut(prog(t, s0 + 4.0, s0 + 5.2));
  ctx.save(); ctx.globalAlpha = 1 - xr; drawFocus(t, o, { mode: 'solid' }); ctx.restore();
  if (xr > 0) { ctx.save(); ctx.globalAlpha = xr; drawFocus(t, o, { mode: 'xray', internals: () => drawSystem(t, o, { fill: 0.8, toTank: 1, valve: 1, als: 0.5 }) }); ctx.restore(); }
  tag(t, 'UN DEPÓSITO DE TITANIO BAJO EL PARAGOLPES', M, 200, s0 + 0.1);
  if (t < at(59, 5.8)) lines(t, ['Ganar décimas'], M, 300, 96, 92, at(59, 4.6), { exit: [at(59, 5.4), at(59, 5.8)], maxW: 1200 });
  else lines(t, ['Donde otros ven', 'chapa y plástico'], M, 300, 96, 92, at(59, 6.0), { maxW: 1100, colors: [COLOR.paper, COLOR.yellow] });
}

// A veces funciona, a veces se queda corto, a veces la FIA lo borra del mapa.
function sSometimes(t, s0, s1) {
  bg(); dots(0.03);
  const it = [['A veces funciona', at(60, 0)], ['A veces se queda corto en pista', at(61, 0)], ['A veces la FIA lo borra del mapa', at(61, 2.2)]];
  it.forEach(([s, t0], i) => revealText(ctx, s, M, 420 + i * 130, FONT.display(800, 80), i === 2 ? COLOR.red : COLOR.paper, prog(t, t0, t0 + 0.6), { stagger: 0.01 }));
}

function sChannel(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, s0 + 0.1, s0 + 0.8));
  const w = 480, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a; zoomAbout(lerp(1.04, 1, ease.outExpo(prog(t, s0, s0 + 2.5))));
  ctx.drawImage(lg, W / 2 - w / 2, 290 - h / 2, w, h); ctx.restore();
  pill(t, 'Suscríbete', W / 2, 590, at(64, -0.1), { press: at(64, 0.5) });
  label(ctx, '¿Qué otro truco mecánico del WRC', W / 2, 800, COLOR.paper, prog(t, at(65, 1.0), at(65, 1.6)), { size: 48, spacing: 0, weight: 700, align: 'center' });
  label(ctx, 'quieres que desmontemos a fondo?', W / 2, 866, COLOR.paper, prog(t, at(65, 1.4), at(65, 2.0)), { size: 48, spacing: 0, weight: 700, align: 'center' });
  label(ctx, 'Nos vemos en el próximo tramo', W / 2, 960, DIM, prog(t, at(66, 0), at(66, 0.6)), { size: 34, spacing: 0, weight: 600, align: 'center' });
}
