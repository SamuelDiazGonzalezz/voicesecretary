// ---------------------------------------------------------------------------
// Escenas (2/2): la red hidráulica, el acumulador, las válvulas, el coche en movimiento y el reglamento.

// «En lugar de tratar cada esquina del coche como una isla aislada, el sistema conectaba hidráulicamente las ruedas
// mediante circuitos de aceite y acumuladores cargados con gas nitrógeno a presión.»
function sNetwork(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1280, 0, 960, 680, 0.3);
  drawXsaraTop(t, o, { xray: 1, a: ease.out(prog(t, s0 + 0.1, s0 + 0.8)) });
  const iso = ease.out(prog(t, at(30, 0.4), at(30, 1.2))) * (1 - ease.inOut(prog(t, at(31, 1.0), at(31, 2.0))));
  const d = ease.inOut(prog(t, at(31, 1.2), at(31, 4.0)));
  const w = Math.sin(t * 1.6);
  drawNet(t, o, { draw: d, iso, flow: d >= 1 ? { fl: w, fr: -w, rl: -w * 0.7, rr: w * 0.7, lonA: w * 0.6, lonB: -w * 0.6 } : {}, acc: [0.3 + 0.25 * w, 0.3 - 0.25 * w], labels: d > 0.8, t0: at(31, 3.6) });
  // Las cuatro esquinas antes de unirse.
  if (iso > 0) for (const k of ['FL', 'FR', 'RL', 'RR']) { const [x, y] = NET[k]; ctx.save(); ctx.globalAlpha = iso; ctx.fillStyle = '#1E2125'; ctx.beginPath(); ctx.arc(tX(o, x), tY(o, y), 22, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = STEEL_L; ctx.lineWidth = 2; ctx.stroke(); ctx.restore(); }
  const swap = prog(t, at(31, 0.2), at(31, 0.6));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'EN LUGAR DE', M, 160, s0 + 0.1); lines(t, ['Cada esquina, una isla'], M, 260, 92, 88, at(30, 0.2), { maxW: 1400 }); ctx.restore();
  if (swap > 0) { tag(t, 'CIRCUITOS DE ACEITE Y NITRÓGENO', M, 160, at(31, 0.3)); lines(t, ['Las cuatro ruedas, conectadas'], M, 260, 92, 88, at(31, 0.4), { maxW: 1500, colors: [OIL] }); }
}

// «El aceite es prácticamente incompresible; el gas nitrógeno, en cambio, sí se comprime…»
function cylinder(t, cx, top, bot, w, kind, press, a) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  const travel = kind === 'oil' ? 0.02 * press : 0.55 * press;
  const py = lerp(top + 40, bot, travel);
  c.fillStyle = '#111316'; c.fillRect(cx - w / 2, top, w, bot - top);
  if (kind === 'oil') { const g = c.createLinearGradient(0, py, 0, bot); g.addColorStop(0, OIL); g.addColorStop(1, OIL_D); c.fillStyle = g; c.fillRect(cx - w / 2 + 6, py + 16, w - 12, bot - py - 22); }
  else {
    c.fillStyle = `rgba(127,180,221,${0.18 + 0.3 * press})`; c.fillRect(cx - w / 2 + 6, py + 16, w - 12, bot - py - 22);
    c.save(); c.beginPath(); c.rect(cx - w / 2 + 6, py + 16, w - 12, bot - py - 22); c.clip(); c.fillStyle = 'rgba(190,220,242,0.85)';
    for (const [u, v, k] of N2DOTS) { const x = cx + (u - 0.5) * (w - 30), y = lerp(py + 26, bot - 12, v) + Math.sin(t * 3 + k * 30) * 3; c.beginPath(); c.arc(x, y, 3.2, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  c.strokeStyle = STEEL_L; c.lineWidth = 3; c.strokeRect(cx - w / 2, top, w, bot - top);
  c.fillStyle = '#C9CDD2'; c.fillRect(cx - w / 2 + 4, py, w - 8, 16);
  c.fillStyle = '#9DA2A8'; c.fillRect(cx - 12, top - 120, 24, py - top + 120);
  // Flecha de fuerza.
  arrowPath([[cx, top - 250], [cx, top - 140]], press > 0 ? 1 : 0, COLOR.red, 6, 18);
  c.restore();
  return py;
}
function sIncompress(t, s0, s1) {
  bg(); dots(0.025);
  const press = ease.inOut(prog(t, at(33, 0.2), at(33, 1.4))) - 0 * 0;
  const pressG = ease.inOut(prog(t, at(34, 0.0), at(34, 1.2)));
  const a = ease.out(prog(t, s0 + 0.2, s0 + 0.9));
  cylinder(t, 700, 520, 960, 220, 'oil', press, a);
  cylinder(t, 1220, 520, 960, 220, 'gas', pressG, a * (0.35 + 0.65 * ease.out(prog(t, at(33, 1.0), at(33, 1.6)))));
  label(ctx, 'ACEITE', 700, 1020, OIL, a, { size: 28, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'NITRÓGENO', 1220, 1020, COLOR.gas, a * ease.out(prog(t, at(33, 1.0), at(33, 1.6))), { size: 28, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'NO SE COMPRIME', 570, 760, OIL, prog(t, at(33, 1.4), at(33, 1.9)), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'SE COMPRIME', 1360, 860, COLOR.gas, prog(t, at(34, 1.0), at(34, 1.5)), { size: 22, spacing: 6, weight: 800 });
  const swap = prog(t, at(33, -0.3), at(33, 0.1));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'EL ACUMULADOR DE NITRÓGENO', M, 200, s0 + 0.1); lines(t, ['¿Cómo funciona?'], M, 300, 96, 96, at(32, 0.2), { maxW: 1300 }); ctx.restore();
  if (swap > 0) { tag(t, 'EL ACEITE', M, 200, at(33, 0)); lines(t, ['Prácticamente incompresible'], M, 300, 96, 92, at(33, 0.1), { maxW: 1500 }); }
}

// «…sí se comprime y actúa como un muelle neumático progresivo.»
function sGasSpring(t, s0, s1) {
  bg(); dots(0.025);
  const x = 260, y = 440, w = 1100, h = 500;
  axes(x, y, w, h, prog(t, s0 + 0.2, s0 + 1.0), { xl: 'COMPRESIÓN', yl: 'FUERZA' });
  const pm = ease.inOut(prog(t, at(36, 0.2), at(36, 1.6)));
  const pg = ease.inOut(prog(t, at(36, 1.2), at(36, 3.0)));
  plot(x, y, w, h, (u) => 0.55 * u, pm, 'rgba(232,233,230,0.5)', 4, { dash: [10, 10] });
  plot(x, y, w, h, (u) => 0.04 + 0.12 * u / (1.08 - u * 0.95), pg, COLOR.gas, 6);
  label(ctx, 'RESORTE METÁLICO', x + w + 20, y + h - 0.55 * h + 8, DIM, prog(t, at(36, 1.4), at(36, 1.9)), { size: 22, spacing: 6, weight: 800 });
  label(ctx, 'NITRÓGENO', x + w * 0.83 + 20, y + 60, COLOR.gas, prog(t, at(36, 2.8), at(36, 3.3)), { size: 22, spacing: 6, weight: 800 });
  tag(t, 'EL GAS NITRÓGENO, EN CAMBIO', M, 200, s0 + 0.1);
  lines(t, ['Un muelle neumático progresivo'], M, 300, 92, 88, at(36, 0), { maxW: 1500, colors: [COLOR.gas] });
}

// «Al separar el fluido del nitrógeno mediante una membrana… absorber picos de presión… sin el rebote descontrolado
// de un resorte metálico convencional.»
function sAccumulator(t, s0, s1) {
  bg(); dots(0.025);
  // Golpe periódico: un pico de presión cada 3 s a partir de la cláusula 38.
  const tt = t - at(38, 0.8);
  const ph = tt > 0 ? (tt % 3) : 9;
  const spike = tt > 0 ? Math.exp(-ph * 2.2) * (1 - Math.exp(-ph * 30)) : 0;
  const R = 250, cx = 520, cy = 680;
  drawAccum(t, cx, cy, R * ease.outExpo(prog(t, s0 + 0.1, s0 + 1.0)), { mem: 0.1 + 0.75 * spike, press: spike });
  pin(t, cx + R * 0.86, cy + R * 0.05, cx + R + 80, cy - 140, 'MEMBRANA', at(37, 2.2), COLOR.paper, 'left');
  pin(t, cx, cy - R * 0.5, cx - 160, cy - R - 60, 'NITRÓGENO', at(37, 1.0), COLOR.gas, 'right');
  pin(t, cx, cy + R * 0.55, cx - 200, cy + R + 50, 'ACEITE', at(37, 1.6), OIL, 'right');
  // Respuesta tras un golpe: resorte metálico (rebota) frente al acumulador (se calma).
  const gx = 960, gy = 520, gw = 820, gh = 380;
  const pa = prog(t, at(39, 0), at(39, 0.8));
  axes(gx, gy, gw, gh, pa, { xl: 'TIEMPO', yl: 'MOVIMIENTO DE LA RUEDA' });
  ctx.save(); ctx.beginPath(); ctx.rect(gx, gy - 20, gw + 10, gh + 40); ctx.clip();
  plot(gx, gy, gw, gh, (u) => 0.5 + 0.42 * Math.exp(-u * 2.2) * Math.sin(u * 34), ease.inOut(prog(t, at(39, 0.6), at(39, 3.0))), 'rgba(232,233,230,0.55)', 4, { dash: [10, 8] });
  plot(gx, gy, gw, gh, (u) => 0.5 + 0.42 * Math.exp(-u * 9) * Math.sin(u * 20), ease.inOut(prog(t, at(39, 2.2), at(39, 4.4))), OIL, 6);
  ctx.restore();
  label(ctx, 'RESORTE: REBOTE', gx + gw, gy - 30, DIM, prog(t, at(39, 2.0), at(39, 2.5)), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'ACUMULADOR: CONTROLADO', gx + gw, gy + gh + 100, OIL, prog(t, at(39, 3.6), at(39, 4.1)), { size: 22, spacing: 6, weight: 800, align: 'right' });
  const sw1 = prog(t, at(38, -0.2), at(38, 0.2)), sw2 = prog(t, at(39, -0.2), at(39, 0.2));
  ctx.save(); ctx.globalAlpha = 1 - sw1; tag(t, 'FLUIDO Y GAS, SEPARADOS', M, 200, s0 + 0.1); lines(t, ['Una membrana en medio'], M, 300, 92, 88, at(37, 0.3), { maxW: 1400 }); ctx.restore();
  ctx.save(); ctx.globalAlpha = sw1 * (1 - sw2); tag(t, 'CUANDO UNA RUEDA GOLPEA UN BACHE', M, 200, at(38, 0)); lines(t, ['Absorbe el pico de presión'], M, 300, 92, 88, at(38, 0.1), { maxW: 1400 }); ctx.restore();
  if (sw2 > 0) { tag(t, 'DEVUELVE LA ENERGÍA DE FORMA CONTROLADA', M, 200, at(39, 0)); lines(t, ['Sin rebote descontrolado'], M, 300, 92, 88, at(39, 0.1), { maxW: 1400 }); }
}

// «…válvulas hidráulicas pasivas… pasos calibrados y válvulas…»
function sValve(t, s0, s1) {
  bg(); dots(0.025);
  const fast = ease.inOut(prog(t, at(41, 2.6), at(41, 3.4)));
  const vel = lerp(0.3, 1.0, fast) * ease.out(prog(t, s0 + 0.6, s0 + 1.4));
  drawValve(t, 960, 760, 1.15, { vel, a: ease.out(prog(t, s0 + 0.1, s0 + 0.8)), t0: at(41, 0.6) });
  label(ctx, fast < 0.5 ? 'MOVIMIENTO LENTO: SOLO EL PASO CALIBRADO' : 'MOVIMIENTO RÁPIDO: SE ABREN LAS LÁMINAS', 960, 990, fast < 0.5 ? COLOR.paper : COLOR.yellow, prog(t, at(41, 1.2), at(41, 1.8)), { size: 24, spacing: 5, weight: 800, align: 'center' });
  tag(t, 'LA CLAVE', M, 200, s0 + 0.1);
  lines(t, ['Válvulas pasivas', 'y pasos calibrados'], M, 300, 92, 88, at(40, 0.4), { maxW: 1100, colors: [COLOR.paper, OIL] });
}

// «…un golpe rápido de una sola rueda en un bache no se comportaba igual que una transferencia de carga sostenida…»
function sFreq(t, s0, s1) {
  bg(); dots(0.025);
  const panels = [
    ['GOLPE RÁPIDO DE UNA RUEDA', (u) => 0.08 + 0.85 * Math.exp(-(((u - 0.25) / 0.035) ** 2)), (u) => 0.08 + 0.32 * Math.exp(-(((u - 0.27) / 0.07) ** 2)), at(43, 0.3), 'LO ABSORBE EL NITRÓGENO', COLOR.gas],
    ['TRANSFERENCIA DE CARGA SOSTENIDA', (u) => 0.08 + 0.6 * clamp((u - 0.15) / 0.15) * (1 - clamp((u - 0.8) / 0.12)), (u) => 0.08 + 0.2 * clamp((u - 0.15) / 0.2) * (1 - clamp((u - 0.8) / 0.12)), at(43, 3.6), 'LAS VÁLVULAS LA FRENAN', OIL],
  ];
  panels.forEach(([name, fin, fout, t0, res, col], i) => {
    const x = 160 + i * 860, y = 560, w = 720, h = 300;
    const pa = prog(t, t0 - 0.4, t0 + 0.4);
    label(ctx, name, x, y - 60, COLOR.paper, pa, { size: 24, spacing: 6, weight: 800 });
    axes(x, y, w, h, pa, { xl: 'TIEMPO' });
    plot(x, y, w, h, fin, ease.inOut(prog(t, t0, t0 + 1.4)), COLOR.red, 4, { dash: [8, 8] });
    plot(x, y, w, h, fout, ease.inOut(prog(t, t0 + 0.8, t0 + 2.2)), col, 6);
    label(ctx, res, x, y + h + 60, col, prog(t, t0 + 2.0, t0 + 2.5), { size: 22, spacing: 6, weight: 800 });
  });
  const lp = prog(t, s0 + 0.4, s0 + 1.0);
  ctx.save(); ctx.globalAlpha = lp; ctx.fillStyle = COLOR.red; ctx.fillRect(M, 980, 40, 4); ctx.fillStyle = OIL; ctx.fillRect(M + 520, 980, 40, 4); ctx.restore();
  label(ctx, 'LO QUE ENTRA', M + 56, 990, DIM, lp, { size: 20, spacing: 5, weight: 800 });
  label(ctx, 'LO QUE LLEGA AL CHASIS', M + 576, 990, DIM, lp, { size: 20, spacing: 5, weight: 800 });
  tag(t, 'SEGÚN EL TIPO DE MOVIMIENTO', M, 200, s0 + 0.1);
  lines(t, ['Respondía de forma distinta'], M, 300, 92, 88, at(42, 0.3), { maxW: 1500 });
}

// «Una suspensión activa electrónica lee sensores y decide cómo actuar; un sistema hidráulico pasivo… utiliza las
// propias fuerzas del coche y la dinámica de fluidos…»
function sMagic(t, s0, s1) {
  bg(); dots(0.025);
  const rows = [
    ['SUSPENSIÓN ACTIVA ELECTRÓNICA', ['SENSORES', 'ORDENADOR', 'ACTUADOR'], ['sensor', 'ecu', 'motor'], at(45, 0.2), 'rgba(232,233,230,0.7)', 560],
    ['SISTEMA HIDRÁULICO PASIVO', ['FUERZAS DEL COCHE', 'FLUIDO', 'RESPUESTA'], [null, null, null], at(46, 0.4), OIL, 840],
  ];
  rows.forEach(([name, steps, icons, t0, col, y], r) => {
    label(ctx, name, M, y - 110, col, prog(t, t0 - 0.2, t0 + 0.3), { size: 24, spacing: 6, weight: 800 });
    steps.forEach((st, i) => {
      const x = 460 + i * 520, p = ease.outExpo(prog(t, t0 + i * 0.6, t0 + i * 0.6 + 0.6));
      if (icons[i]) icon(icons[i], x - 150, y, 48, col, p);
      else { ctx.save(); ctx.globalAlpha = p; drawAccum(t, x - 150, y, 46, { mem: 0.3 + 0.3 * Math.sin(t * 2 + i), port: false }); ctx.restore(); }
      label(ctx, st, x - 80, y + 10, COLOR.paper, p, { size: 23, spacing: 3, weight: 800 });
      if (i < 2) {
        const ap = ease.inOut(prog(t, t0 + i * 0.6 + 0.4, t0 + i * 0.6 + 0.9));
        if (r === 1 && ap >= 1) flowLine(poly([[x + 260, y], [x + 320, y]]), t, { color: '#FFD27A', width: 6, dash: [10, 10], speed: 0.6 });
        else arrowPath([[x + 260, y], [x + 320, y]], ap, col, 4, 14);
      }
    });
  });
  tag(t, 'AQUÍ ESTÁ', M, 200, s0 + 0.1);
  lines(t, ['La magia del diseño mecánico'], M, 300, 92, 88, at(44, 0.2), { maxW: 1500 });
}

// «En una frenada intensa, el peso se transfiere hacia el eje delantero… la presión en los amortiguadores delanteros y
// la transferencia de fluido entre circuitos ayudan a sostener la actitud del chasis…»
function sBrake(t, s0, s1) {
  bg(); dots(0.02);
  const o = camAt(1280, 0, 1000, 930, 0.36);
  const br = ease.inOut(prog(t, at(48, 0.2), at(48, 1.2))) * (1 - 0.15 * Math.sin(t * 2) ** 2);
  const sys = ease.inOut(prog(t, at(50, 0.5), at(50, 2.0)));
  const pitchFree = -0.075 * br, pitch = lerp(pitchFree, pitchFree * 0.3, sys);
  // Fantasma: lo que cabecearía sin el sistema.
  if (sys > 0) { ctx.save(); ctx.globalAlpha = 0.5 * sys; drawXsara(t, o, { mode: 'wire', pitch: pitchFree, wheelsA: 0, lw: 2, color: COLOR.red }); ctx.restore(); }
  drawXsara(t, o, { mode: 'xray', pitch, internals: () => drawSideNet(t, o, { comp: [0.35 - 0.1 * br, 0.4 + 0.45 * br * (1 - 0.4 * sys)], flow: sys > 0.1 ? 0.8 * sys : 0, acc: [0.2, 0.3 + 0.5 * br], pitch, press: [0, br] }) });
  // Peso hacia delante.
  const wa = ease.out(prog(t, at(48, 0.6), at(48, 1.4)));
  arrowPath([[tX(o, WB * 0.3), tY(o, 1500)], [tX(o, WB * 0.3) + 520 * wa, tY(o, 1500)]], wa, COLOR.red, 6, 20);
  label(ctx, 'PESO', tX(o, WB * 0.3), tY(o, 1500) - 24, COLOR.red, wa, { size: 22, spacing: 6, weight: 800 });
  label(ctx, 'EN ROJO, SIN EL SISTEMA', W - M, tY(o, 1500), COLOR.red, sys, { size: 20, spacing: 5, weight: 800, align: 'right' });
  const swap = prog(t, at(50, 0.2), at(50, 0.6));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'EN UNA FRENADA INTENSA', M, 180, s0 + 0.1); lines(t, ['El peso pasa al eje delantero'], M, 280, 88, 84, at(48, 0.2), { maxW: 1500 }); ctx.restore();
  if (swap > 0) { tag(t, 'PRESIÓN Y TRANSFERENCIA DE FLUIDO', M, 180, at(50, 0.3)); lines(t, ['Sostienen la actitud del chasis'], M, 280, 88, 84, at(50, 0.4), { maxW: 1500, colors: [OIL] }); }
}

// «En una curva en apoyo, la resistencia al flujo entre lados opuestos y el trabajo de los acumuladores de nitrógeno
// limitan el balanceo excesivo sin recurrir a barras estabilizadoras desproporcionadas…»
function sCorner(t, s0, s1) {
  bg(); dots(0.02);
  const cx = 960, gy = 1010, s = 0.46;
  const load = ease.inOut(prog(t, at(51, 0.2), at(51, 1.4)));
  const sys = ease.inOut(prog(t, at(52, 1.5), at(52, 3.2)));
  const rollFree = 0.11 * load, roll = lerp(rollFree, rollFree * 0.35, sys);
  if (sys > 0) { ctx.save(); ctx.globalAlpha = 0.3 * sys; drawXsaraFront(t, cx, gy, s, { roll: rollFree, xray: 1 }); ctx.restore(); }
  drawXsaraFront(t, cx, gy, s, {
    roll, xray: 1, internals: (P) => {
      // Dos amortiguadores y el conducto transversal con su válvula y acumuladores.
      const xs = [-TRACK / 2 + 180, TRACK / 2 - 180];
      const [rx, ry] = P(0, 520);
      const bodyPt = (x, y) => { const [X, Y] = P(x, y); const dx = X - rx, dy = Y - ry; return [rx + dx * Math.cos(roll) - dy * Math.sin(roll), ry + dx * Math.sin(roll) + dy * Math.cos(roll)]; };
      xs.forEach((x, i) => { const top = bodyPt(x, 800), bot = P(x, TR); drawStrut(t, bot[0], top[1], bot[1], { comp: i === 0 ? 0.3 - 0.2 * load : 0.4 + 0.5 * load * (1 - 0.4 * sys), w: 70 * s, hl: i === 1 && load > 0.5 }); });
      const pl = bodyPt(xs[0] + 60, 600), pr = bodyPt(xs[1] - 60, 600), mid = bodyPt(0, 520);
      const P1 = poly([pr, mid]), P2 = poly([mid, pl]);
      for (const Q of [P1, P2]) { ctx.strokeStyle = '#2A2D31'; ctx.lineWidth = 16; trace(ctx, Q, 1); ctx.strokeStyle = OIL_D; ctx.lineWidth = 11; trace(ctx, Q, 1); }
      if (sys > 0.05) { flowLine(P1, t, { color: '#FFD27A', width: 5, dash: [10, 12], amount: sys, speed: 0.4 }); }
      ctx.fillStyle = '#25282D'; rr(ctx, mid[0] - 40, mid[1] - 30, 80, 60, 10); ctx.fill(); ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 2; ctx.stroke();
      drawAccum(t, mid[0], mid[1] - 110, 46, { mem: 0.2 + 0.6 * load * sys, port: true });
    },
  });
  // Indicador de balanceo.
  const gx = 1640, gy2 = 560;
  ctx.save(); ctx.globalAlpha = prog(t, at(51, 0.4), at(51, 1.0)); ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx - 120, gy2); ctx.lineTo(gx + 120, gy2); ctx.stroke();
  ctx.translate(gx, gy2); ctx.rotate(roll); ctx.strokeStyle = sys > 0.5 ? OIL : COLOR.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-120, 0); ctx.lineTo(120, 0); ctx.stroke(); ctx.restore();
  label(ctx, 'BALANCEO', gx, gy2 + 60, DIM, prog(t, at(51, 0.4), at(51, 1.0)), { size: 22, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'SILUETA TENUE: SIN EL SISTEMA', gx, 680, DIM, sys, { size: 18, spacing: 4, weight: 800, align: 'center' });
  const swap = prog(t, at(52, 1.0), at(52, 1.4));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'EN UNA CURVA EN APOYO', M, 180, s0 + 0.1); lines(t, ['Resistencia al flujo', 'entre lados opuestos'], M, 280, 88, 84, at(52, -0.6), { maxW: 1100 }); ctx.restore();
  if (swap > 0) { tag(t, 'SIN BARRAS ESTABILIZADORAS DESPROPORCIONADAS', M, 180, at(52, 1.2)); lines(t, ['Limita el balanceo'], M, 280, 88, 84, at(52, 1.3), { maxW: 1500, colors: [OIL] }); }
}

// «…la rueda absorbe el impacto seco con rapidez, manteniendo la huella del neumático pegada al terreno…»
function sRough(t, s0, s1) {
  bg(); dots(0.02);
  const o = camAt(1300, 0, 960, 900, 0.34);
  drawRoad(o, t, 1.3);
  const hr = ROAD(0, t, 1.3), hf = ROAD(WB, t, 1.3);
  drawXsara(t, o, { mode: 'xray', wdy: [hr, hf], rot: t * 9, internals: () => drawSideNet(t, o, { wdy: [hr, hf], comp: [0.3 + hr / 260, 0.3 + hf / 260], flow: (hf - hr) / 60, acc: [0.2 + hr / 160, 0.2 + hf / 160], press: [hr / 90, hf / 90] }) });
  contactMark(o, 0, true, prog(t, at(55, 0), at(55, 0.5))); contactMark(o, WB, true, prog(t, at(55, 0), at(55, 0.5)));
  label(ctx, 'HUELLA PEGADA AL TERRENO', 960, 1010, COLOR.yellow, prog(t, at(55, 0.2), at(55, 0.8)), { size: 22, spacing: 6, weight: 800, align: 'center' });
  // «Todo ello sin un solo cable de control activo ni una unidad electrónica…»
  const ia = prog(t, at(56, 0.2), at(56, 0.7));
  if (ia > 0) {
    [['cable', 1500], ['ecu', 1720]].forEach(([k, x], i) => { icon(k, x, 260, 56, COLOR.paper, ia * 0.8); strike(x, 260, 70, prog(t, at(56, 1.0 + i * 0.6), at(56, 1.5 + i * 0.6))); });
  }
  const swap = prog(t, at(56, -0.3), at(56, 0.1));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'LAS VÁLVULAS Y EL NITRÓGENO', M, 200, s0 + 0.1); lines(t, ['La rueda absorbe', 'el impacto seco'], M, 300, 92, 88, at(54, 0.4), { maxW: 1000 }); ctx.restore();
  if (swap > 0) { tag(t, 'TODO ELLO', M, 200, at(56, 0)); lines(t, ['Sin un solo cable', 'de control activo'], M, 300, 92, 88, at(56, 0.1), { maxW: 1000 }); }
}

// «Sobre el papel, no había actuación electrónica ni control motorizado en tiempo real; eran válvulas pasivas,
// fluido hidráulico y acumuladores de gas.»
function sPaper(t, s0, s1) {
  bg(); dots(0.025);
  const x = 960, y = 230, w = 820, h = 760;
  const pa = ease.outExpo(prog(t, s0 + 0.2, s0 + 1.1));
  ctx.save(); ctx.globalAlpha = pa; ctx.translate(0, (1 - pa) * 60);
  ctx.fillStyle = '#E8E9E6'; rr(ctx, x, y, w, h, 8); ctx.fill();
  ctx.fillStyle = 'rgba(11,12,14,0.12)'; for (let i = 0; i < 3; i++) ctx.fillRect(x + 60, y + 60 + i * 26, w - 120 - i * 90, 8);
  ctx.restore();
  const items = [
    ['Actuación electrónica', false, at(60, 0.6)], ['Control motorizado en tiempo real', false, at(60, 2.2)],
    ['Válvulas pasivas', true, at(61, 0.1)], ['Fluido hidráulico', true, at(62, 0.1)], ['Acumuladores de gas', true, at(62, 1.2)],
  ];
  items.forEach(([s, ok, t0], i) => {
    const yy = y + 220 + i * 100, p = prog(t, t0, t0 + 0.4);
    if (p <= 0) return;
    ctx.save(); ctx.globalAlpha = p * pa; ctx.strokeStyle = ok ? '#2D7A3E' : COLOR.red; ctx.lineWidth = 6; ctx.lineCap = 'round';
    ctx.beginPath();
    if (ok) { ctx.moveTo(x + 60, yy - 12); ctx.lineTo(x + 74, yy + 2); ctx.lineTo(x + 100, yy - 26); }
    else { ctx.moveTo(x + 60, yy - 28); ctx.lineTo(x + 94, yy + 6); ctx.moveTo(x + 94, yy - 28); ctx.lineTo(x + 60, yy + 6); }
    ctx.stroke(); ctx.restore();
    revealText(ctx, s, x + 130, yy, FONT.display(700, 32), ok ? '#0B0C0E' : 'rgba(11,12,14,0.55)', p * pa, { stagger: 0.01 });
  });
  tag(t, 'SOBRE EL PAPEL', M, 200, s0 + 0.1);
  lines(t, ['Todo era pasivo'], M, 300, 96, 96, at(59, 0.4), { maxW: 820 });
}

// «…la FIA siempre examina con lupa si se respeta el espíritu de la normativa técnica.»
function sLupa(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1280, 0, 1060, 700, 0.27);
  drawXsaraTop(t, o, { xray: 1, a: ease.out(prog(t, s0, s0 + 0.6)) });
  const hlA = ease.out(prog(t, at(64, 3.0), at(64, 4.0)));
  drawNet(t, o, { draw: 1, flow: { fl: Math.sin(t * 1.4), fr: -Math.sin(t * 1.4), lonA: 0.5, lonB: -0.5 }, acc: [0.3, 0.3], a: 0.9 });
  // Lupa que recorre la red.
  const lp = ease.inOut(prog(t, at(65, 0), at(65, 3.5)));
  const lx = lerp(tX(o, 300), tX(o, WB - 200), lp), ly = tY(o, lerp(-300, 200, Math.sin(lp * Math.PI)));
  const la = ease.out(prog(t, at(64, 0.5), at(64, 1.4)));
  if (la > 0) {
    ctx.save(); ctx.globalAlpha = la;
    ctx.save(); ctx.beginPath(); ctx.arc(lx, ly, 150, 0, Math.PI * 2); ctx.clip();
    ctx.fillStyle = 'rgba(232,233,230,0.06)'; ctx.fillRect(lx - 150, ly - 150, 300, 300);
    ctx.translate(lx, ly); ctx.scale(1.6, 1.6); ctx.translate(-lx, -ly);
    drawNet(t, o, { draw: 1, flow: { fl: Math.sin(t * 1.4), fr: -Math.sin(t * 1.4), lonA: 0.5, lonB: -0.5 }, acc: [0.3, 0.3] });
    ctx.restore();
    ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 8; ctx.beginPath(); ctx.arc(lx, ly, 150, 0, Math.PI * 2); ctx.stroke();
    ctx.lineWidth = 18; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(lx + 106, ly + 106); ctx.lineTo(lx + 210, ly + 210); ctx.stroke();
    ctx.restore();
  }
  label(ctx, 'ENTRE EJES Y LADOS', tX(o, WB / 2), tY(o, -1050), OIL, hlA, { size: 22, spacing: 6, weight: 800, align: 'center' });
  const swap = prog(t, at(65, -0.3), at(65, 0.1));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'SIN EMBARGO', M, 160, s0 + 0.1); lines(t, ['Emulaba a una suspensión activa'], M, 260, 88, 84, at(64, 0.4), { maxW: 1500 }); ctx.restore();
  if (swap > 0) { tag(t, 'EL ESPÍRITU DE LA NORMATIVA', M, 160, at(65, 0)); lines(t, ['La FIA lo examina con lupa'], M, 260, 88, 84, at(65, 0.1), { maxW: 1500 }); }
}

// «Con el paso de las temporadas, la federación fue endureciendo y aclarando las reglas sobre suspensiones…»
function sRules(t, s0, s1) {
  bg(); dots(0.025);
  const n = 5;
  for (let i = 0; i < n; i++) {
    const p = ease.outExpo(prog(t, s0 + 0.3 + i * 0.5, s0 + 0.9 + i * 0.5));
    if (p <= 0) continue;
    const x = 900 + i * 34, y = 300 + i * 30;
    ctx.save(); ctx.globalAlpha = p; ctx.translate(0, (1 - p) * 40);
    ctx.fillStyle = i === n - 1 ? '#E8E9E6' : `rgba(232,233,230,${0.25 + i * 0.1})`; rr(ctx, x, y, 700, 640, 6); ctx.fill();
    ctx.restore();
  }
  const x = 900 + (n - 1) * 34, y = 300 + (n - 1) * 30;
  const pl = prog(t, s0 + 2.8, s0 + 3.4);
  ctx.save(); ctx.globalAlpha = pl; ctx.fillStyle = 'rgba(11,12,14,0.14)';
  for (let i = 0; i < 9; i++) ctx.fillRect(x + 60, y + 80 + i * 56, 560 - (i % 3) * 90, 10);
  ctx.restore();
  // La regla que se subraya y se endurece.
  const hl = ease.inOut(prog(t, at(67, 2.0), at(67, 3.0)));
  ctx.save(); ctx.globalAlpha = pl; ctx.fillStyle = `rgba(215,38,45,${0.85 * hl})`; ctx.fillRect(x + 50, y + 300, 600 * hl, 70); ctx.restore();
  revealText(ctx, 'SUSPENSIONES', x + 70, y + 348, FONT.display(800, 34), hl > 0.5 ? COLOR.paper : '#0B0C0E', prog(t, at(67, 2.6), at(67, 3.2)), { spacing: 4 });
  label(ctx, 'SISTEMAS HIDRÁULICOS INTERCONECTADOS', x + 70, y + 440, '#0B0C0E', prog(t, at(67, 4.4), at(67, 5.0)), { size: 17, spacing: 3, weight: 800 });
  strike(x + 340, y + 432, 0, 0);
  const sp = prog(t, at(67, 5.6), at(67, 6.2));
  if (sp > 0) { ctx.save(); ctx.strokeStyle = COLOR.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(x + 66, y + 432); ctx.lineTo(x + 66 + 560 * ease.inOut(sp), y + 432); ctx.stroke(); ctx.restore(); }
  tag(t, 'TEMPORADA A TEMPORADA', M, 200, s0 + 0.1);
  lines(t, ['La federación', 'endureció las reglas'], M, 300, 92, 88, at(67, 0.2), { maxW: 700 });
}

// «…si la suspensión no mantiene la geometría y el contacto de las ruedas, esa potencia se convierte en humo…»
function sLink(t, s0, s1) {
  bg(); dots(0.025);
  const steps = [['MOTOR', 'CIENTOS DE CABALLOS', at(69, 0.2)], ['SUSPENSIÓN', 'EL VÍNCULO INVISIBLE', at(69, 1.0)], ['NEUMÁTICO', 'AGARRE REAL', at(70, 0.4)]];
  const lost = ease.inOut(prog(t, at(71, 0.0), at(71, 1.0)));
  steps.forEach(([n, sub, t0], i) => {
    const x = 330 + i * 630, y = 680, p = ease.outExpo(prog(t, t0, t0 + 0.6));
    ctx.save(); ctx.globalAlpha = p;
    ctx.strokeStyle = i === 1 ? OIL : 'rgba(232,233,230,0.7)'; ctx.lineWidth = 3; rr(ctx, x - 190, y - 80, 380, 160, 14); ctx.stroke();
    ctx.restore();
    label(ctx, n, x, y + 4, i === 1 ? OIL : COLOR.paper, p, { size: 34, spacing: 6, weight: 800, align: 'center' });
    label(ctx, sub, x, y + 46, DIM, p, { size: 18, spacing: 5, weight: 800, align: 'center' });
    if (i < 2) {
      const ap = ease.inOut(prog(t, t0 + 0.5, t0 + 1.0));
      const broken = i === 1 ? lost : 0;
      ctx.save(); ctx.globalAlpha = 1 - broken * 0.7;
      arrowPath([[x + 200, y], [x + 430, y]], ap, broken ? COLOR.red : COLOR.paper, 5, 18); ctx.restore();
      if (broken > 0) { ctx.save(); ctx.strokeStyle = COLOR.red; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x + 300, y - 40 * broken); ctx.lineTo(x + 330, y + 40 * broken); ctx.stroke(); ctx.restore(); }
    }
  });
  label(ctx, 'HUMO O PÉRDIDA DE TIEMPO', 1590, 860, COLOR.red, lost, { size: 24, spacing: 6, weight: 800, align: 'center' });
  const swap = prog(t, at(71, -0.3), at(71, 0.1));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'LA SUSPENSIÓN ES', M, 200, s0 + 0.1); lines(t, ['El vínculo invisible'], M, 300, 96, 96, s0 + 0.25, { maxW: 1400 }); ctx.restore();
  if (swap > 0) { tag(t, 'SI NO MANTIENE EL CONTACTO', M, 200, at(71, 0)); lines(t, ['La potencia se convierte en humo'], M, 300, 92, 88, at(71, 0.1), { maxW: 1500, colors: [COLOR.paper] }); }
}

// «Replicar el comportamiento de una suspensión activa… es una lección magistral de ingeniería aplicada…»
function sOutroCar(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1300, 0, 1000, 940, 0.36);
  const d = ease.inOut(prog(t, s0 + 0.2, s0 + 2.6));
  drawXsara(t, o, { mode: 'wire', draw: d, internals: () => drawSideNet(t, o, { draw: ease.inOut(prog(t, s0 + 1.8, s0 + 3.6)), flow: 0.5 * Math.sin(t * 1.3), comp: [0.4, 0.4], acc: [0.3 + 0.2 * Math.sin(t * 1.3), 0.3 - 0.2 * Math.sin(t * 1.3)], a: 0.9 }) });
  const swap = prog(t, at(74, -0.3), at(74, 0.1));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'REPLICAR UNA SUSPENSIÓN ACTIVA SIN ELECTRÓNICA', M, 200, s0 + 0.2); lines(t, ['Una lección magistral', 'de ingeniería aplicada'], M, 300, 92, 88, at(73, 1.0), { maxW: 1100 }); ctx.restore();
  if (swap > 0) { tag(t, 'ENTENDER TAN BIEN LA FÍSICA', M, 200, at(74, 0)); lines(t, ['Que el coche lea el tramo'], M, 300, 92, 88, at(74, 0.1), { maxW: 1300, colors: [OIL] }); }
}

// Cierre: logotipo, «Suscríbete» y la pregunta del guion.
function sChannel(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, s0 + 0.1, s0 + 0.9));
  const w = 520, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a; zoomAbout(lerp(1.04, 1.0, ease.outExpo(prog(t, s0, s0 + 2.5)))); ctx.drawImage(lg, W / 2 - w / 2, 330 - h / 2, w, h); ctx.restore();
  pill(t, 'Suscríbete', W / 2, 600, at(79, -0.1), { press: at(79, 0.5), size: 38 });
  revealText(ctx, '¿Qué otro sistema oculto de rally o motos', W / 2, 760, FONT.display(700, 52), COLOR.paper, prog(t, at(80, 1.6), at(80, 2.3)), { align: 'center', stagger: 0.01 });
  revealText(ctx, 'quieres que diseccionemos?', W / 2, 830, FONT.display(700, 52), COLOR.paper, prog(t, at(80, 2.2), at(80, 2.9)), { align: 'center', stagger: 0.01 });
  label(ctx, 'Nos vemos en el próximo tramo', W / 2, 920, DIM, prog(t, at(81, 0), at(81, 0.6)), { size: 28, spacing: 2, weight: 600, align: 'center' });
}
