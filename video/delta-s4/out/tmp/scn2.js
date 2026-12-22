// ---------------------------------------------------------------------------
// Secuencias 3D del twincharger. Cada plano fija régimen, válvulas, flujos y cámara en función de t.

const RPS = 2 * Math.PI;
// Flujos del circuito según el modo: 'vx' (Volumex en servicio) o 'byp' (derivación abierta).
function circuit(t, { mode = 'vx', amt = 1, speed = 0.5, exh = 1, hot = false, onlyIntake = false } = {}) {
  const ph = t * speed;
  const f = {};
  const vxOn = mode === 'vx' ? 1 : mode === 'mix' ? 0.6 : 0;
  const byOn = mode === 'byp' ? 1 : mode === 'mix' ? 0.6 : 0;
  f.filt = [ph, amt];
  if (vxOn) { f.vin = [ph * 1.1, amt * vxOn]; f.rotor = [ph * 1.4, amt * vxOn]; f.rotor2 = [ph * 1.4 + 0.12, amt * vxOn]; f.vout = [ph * 0.9, amt * vxOn, hot ? HEX.fire : null]; }
  if (byOn) f.byp = [ph * 0.8, amt * byOn];
  f.tin = [ph * 0.95, amt, mode === 'byp' ? 0xbfd9ee : null];
  f.cout = [ph, amt];
  for (let j = 0; j < 3; j++) { f['ic' + j] = [ph * 0.8 + j * 0.05, amt, null, 1, [0xff6a10, 0xe0b090, 0.1, 0.9]]; f['id' + j] = [ph * 0.8 + j * 0.05, amt, null, 1, [0xe0b090, HEX.ice, 0.1, 0.9]]; }
  f.iclink = [ph, amt];
  f.cpspin = [ph * 1.6, amt];
  f.icout = [ph, amt];
  for (let i = 0; i < 4; i++) f['run' + i] = [ph * 1.6 + i * 0.25, amt];
  if (!onlyIntake) {
    for (let i = 0; i < 4; i++) f['ex' + i] = [ph * 1.2 + i * 0.17, exh];
    f.tbin = [ph * 1.1, exh]; f.tbspin = [ph * 2.2, exh]; f.down = [ph, exh];
  }
  return f;
}

// --- El bloque: cuatro cilindros, 16 válvulas, doble árbol, cigüeñal. -------------------------------
const sBlock = k3D({
  off: [0.05, 0.115],
  state: (t, s0) => {
    const c = prog(t, at(31, 0.2), at(31, 1.4));
    return { crank: integ(t, s0, () => 1.1 * RPS), flash: c, cut: { eng: lerp(17, 0, ease.inOut(c)) }, vis: { vx: false, tb: false, pipes: false, covers: c < 0.02 }, ap: 5, heat: 0 };
  },
  cam: (t, s0) => camKeys(t, [
    ok(s0, [0, 2, 0], 0.62, 0.3, 175, 30), ok(at(31, 0.0), [0, 2, 0], 0.42, 0.26, 150, 30),
    ok(at(31, 1.6), [0, 12, 0], 0.22, 0.42, 108, 30), ok(at(32, 0.2), [0, 10, 0], 0.12, 0.36, 104, 30),
    ok(at(32, 2.4), [0, 1, 0], -0.1, 0.14, 132, 30), ok(at(32, 6.6), [0, 1, 0], -0.22, 0.1, 138, 30),
  ]),
  over: (t, s0) => {
    tag(t, 'EL CORAZÓN DEL CONJUNTO', M, 150, s0 + 0.15, COLOR.yellow, { exit: null });
    lines(t, ['Cuatro cilindros en línea'], M, 240, 0, 76, s0 + 0.5, { maxW: 1100, exit: [at(31, -0.3), at(31, 0.1)] });
    lines(t, ['Culata multiválvula'], M, 240, 0, 76, at(31, 0.2), { maxW: 1100, exit: [at(32, -0.3), at(32, 0.1)] });
    lines(t, ['Presiones de soplado brutales'], M, 240, 0, 76, at(32, 0.2), { maxW: 1300 });
    tag3(t, [19.5 + 2.3, 10.6, 3.6], 230, -190, '16 VÁLVULAS', at(31, 1.6), COLOR.yellow, at(32, 0));
    tag3(t, [2, CAMY + 1, CAMZ], 90, -190, 'DOBLE ÁRBOL DE LEVAS', at(31, 2.6), COLOR.yellow, at(32, 0));
    tag3(t, [-27, 9.1, 0], -110, 150, 'SIN LEVANTAR CULATA', at(32, 2.4), COLOR.yellow);
    tag3(t, [13, CRANK_Y, 2], 250, 170, 'RIGIDEZ DEL CIGÜEÑAL', at(32, 4.0), COLOR.yellow);
  },
});

// --- El circuito se monta: piezas que llegan y tubos que crecen en el orden del aire. -----------------
const GROW_ORDER = ['filt', 'vin', 'byp', 'vout', 'tin', 'cout', 'iclink', 'icout', 'run0', 'run1', 'run2', 'run3', 'ex0', 'ex1', 'ex2', 'ex3', 'tbin', 'wgin', 'wg', 'down'];
const sCircuit = k3D({
  state: (t, s0) => {
    const e = 1 - ease.inOut(prog(t, s0 + 0.2, s0 + 2.6));
    const g = prog(t, s0 + 1.6, at(34, 1.2));
    const grow = Object.fromEntries(GROW_ORDER.map((id, i) => [id, prog(g, i / GROW_ORDER.length * 0.75, i / GROW_ORDER.length * 0.75 + 0.25)]));
    const f = prog(t, at(34, 1.0), at(34, 2.2));
    return { crank: integ(t, s0, () => 1.0 * RPS), tb: integ(t, s0, () => 2 * RPS),
      explode: e * 1.6, grow, vis: { stand: true }, xray: f, flows: f > 0 ? circuit(t, { amt: f, speed: 0.45, exh: 0.7 }) : {}, heat: 0.5 };
  },
  cam: (t, s0, s1) => orbit([6, 6, 8], lerp(1.05, 0.62, ease.inOut(span(t, s0, s1))), lerp(0.55, 0.42, ease.inOut(span(t, s0, s1))), lerp(260, 215, ease.inOut(span(t, s0, s1))), 30),
  over: (t, s0) => {
    tag(t, 'SOBRE ESE BLOQUE', M, 150, s0 + 0.15);
    lines(t, ['Una cadena de admisión'], M, 240, 0, 76, s0 + 0.4, { maxW: 1100, exit: [at(34, -0.3), at(34, 0.1)] });
    lines(t, ['Un circuito de', 'transición controlada'], M, 240, 82, 76, at(34, 0.15), { maxW: 1100 });
  },
});

// --- Entrada: filtro → Volumex. Rotores en sección, correa y régimen proporcional. -------------------
const sVolumex = k3D({
  state: (t, s0) => {
    const cutv = ease.inOut(prog(t, at(36, -0.4), at(36, 0.8)));
    const ramp = (x) => lerp(1, 2.4, ease.inOut(prog(x, at(38, 0.4), at(38, 3.2))));
    const x = 1 - prog(t, at(36, -0.6), at(36, 0.6));
    return { crank: integ(t, s0, (q) => 0.62 * RPS * ramp(q)), tb: integ(t, s0, () => 1.2 * RPS), clutch: 1, coil: 0.3, heat: 0.3, ap: 5,
      xray: { all: 0, tube: x, tubeByp: x, hose: x, filter: 0, vxBody: 0 }, cut: { vxr: lerp(4, VX.x1 - 2.5, cutv) },
      flows: { filt: [t * 0.45, x], vin: [t * 0.5, x], rotor: [t * 0.6, cutv * (1 - prog(t, at(37, 0.4), at(37, 1)))], rotor2: [t * 0.6 + 0.1, cutv * (1 - prog(t, at(37, 0.4), at(37, 1)))] },
      hl: { belt: ease.inOut(prog(t, at(37, 0.8), at(37, 1.4))) * (1 - prog(t, at(38, 2.5), at(38, 3.5))) } };
  },
  cam: (t, s0) => camKeys(t, [
    ok(s0, [-48, -6, 44], -0.35, 0.28, 62, 30), ok(at(35, 1.8), [-38, -6, 42], -0.2, 0.36, 66, 30),
    ok(at(35, 4.0), [-20, -4, 33], -0.3, 0.34, 68, 30), ok(at(36, 0.6), [-14, -3.4, 27], 1.0, 0.2, 58, 30, 0.02), ok(at(36, 2.5), [-14, -3.4, 27], 1.2, 0.16, 52, 30, 0.02),
    ok(at(37, 1.1), [-33, -7, 13], -1.5, 0.08, 92, 30, 0.1), ok(at(38, 4.0), [-33, -7, 13], -1.28, 0.16, 96, 30, 0.12),
  ]),
  over: (t, s0) => {
    tag(t, 'EL AIRE ENTRA POR EL FILTRO', M, 150, s0 + 0.15, COLOR.yellow);
    lines(t, ['Primero, el compresor', 'volumétrico'], M, 240, 82, 76, at(35, 2.4), { maxW: 1000, exit: [at(37, -0.3), at(37, 0.1)] });
    tag3(t, [-48, -1, 49], 230, -170, 'FILTRO', s0 + 0.5, COLOR.yellow, at(35, 3.0));
    tag3(t, [VX.x1 - 2.5, VX.cy + 2.9, VX.cz - 1], 200, -150, 'VOLUMEX · TIPO ROOTS', at(36, 0.6), COLOR.yellow, at(37, 0));
    lines(t, ['Acoplado al cigüeñal', 'por correa'], M, 240, 82, 76, at(37, 0.3), { maxW: 1000, exit: [at(38, -0.3), at(38, 0.1)] });
    lines(t, ['Gira con el régimen'], M, 240, 0, 76, at(38, 0.2), { maxW: 1000 });
    tag3(t, [-34, CRANK_Y, 0], -130, 170, 'CIGÜEÑAL', at(37, 1.2), COLOR.yellow);
    tag3(t, [-34, VX.cy + VX.R0 + 2, VX.cz], 120, -190, 'POLEA DEL VOLUMEX', at(37, 1.8), COLOR.yellow);
    // Dos medidores que suben juntos: el giro del rotor sigue al cigüeñal.
    const ap = ease.out(prog(t, at(38, 0.3), at(38, 0.9)));
    if (ap > 0) {
      const v = ease.inOut(prog(t, at(38, 0.4), at(38, 3.2)));
      meter(t, M, 900, 520, lerp(0.3, 0.85, v), ap, 'RÉGIMEN DEL MOTOR', COLOR.paper);
      meter(t, M, 990, 520, lerp(0.3, 0.85, v), ap, 'GIRO DEL ROTOR', COLOR.yellow);
    }
  },
});

// --- Desde las primeras vueltas: el Volumex llena sin esperar al escape. ------------------------------
const sIdle = k3D({
  state: (t, s0) => ({ crank: integ(t, s0, () => 0.8 * RPS), tb: integ(t, s0, () => 0.25 * RPS),
    clutch: 1, xray: 1, flows: circuit(t, { amt: 1, speed: 0.4, exh: 0.18 }), heat: 0.12, flash: 0 }),
  cam: (t, s0, s1) => orbit([6, 4, 10], lerp(0.32, 0.5, ease.inOut(span(t, s0, s1))), 0.46, 205, 30),
  over: (t, s0) => {
    tag(t, 'DESDE LAS PRIMERAS VUELTAS', M, 150, s0 + 0.15);
    lines(t, ['Empuja aire', 'hacia la admisión'], M, 240, 82, 76, s0 + 0.5, { maxW: 1000 });
    tag3(t, [TB.x, TB.y - 6, TB.zt], 160, 160, 'SIN ESPERAR AL ESCAPE', at(40, 2.0), COLOR.fire);
  },
});

// --- En serie: el turbo KKK detrás del Volumex; presión por etapas. -----------------------------------
function chain(t, t0, x, y, items, active = -1) {
  const n = items.length, gap = 26, w = (W - 2 * M - gap * (n - 1)) / n;
  items.forEach((s, i) => {
    const p = ease.outExpo(prog(t, t0 + i * 0.12, t0 + i * 0.12 + 0.6));
    if (p <= 0) return;
    const xx = x + i * (w + gap);
    ctx.save(); ctx.globalAlpha = p;
    rr(ctx, xx, y, w, 64, 32);
    ctx.fillStyle = i === active ? COLOR.yellow : 'rgba(23,25,29,0.85)'; ctx.fill();
    ctx.strokeStyle = i === active ? COLOR.yellow : 'rgba(232,233,230,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    label(ctx, s, xx + w / 2, y + 41, i === active ? COLOR.ink : COLOR.paper, p, { size: 22, spacing: 4, weight: 800, align: 'center' });
    if (i < n - 1) { ctx.save(); ctx.globalAlpha = p * 0.6; ctx.fillStyle = COLOR.paper; ctx.beginPath(); const ax = xx + w + gap / 2; ctx.moveTo(ax - 6, y + 24); ctx.lineTo(ax + 6, y + 32); ctx.lineTo(ax - 6, y + 40); ctx.fill(); ctx.restore(); }
  });
}
function stepBars(t, x, y, items, t0, color = COLOR.yellow) {
  items.forEach(([name, v, col], i) => {
    const p = ease.outExpo(prog(t, t0[i], t0[i] + 0.9));
    if (p <= 0) return;
    const bx = x + i * 185, h = 300 * v * p;
    ctx.save(); ctx.fillStyle = col ?? color; ctx.globalAlpha = 0.92; ctx.fillRect(bx, y - h, 96, h); ctx.restore();
    label(ctx, name[0], bx + 48, y + 40, DIM, p, { size: 18, spacing: 2, weight: 800, align: 'center' });
    if (name[1]) label(ctx, name[1], bx + 48, y + 68, DIM, p, { size: 18, spacing: 2, weight: 800, align: 'center' });
  });
}
const sSeries = k3D({
  state: (t, s0) => {
    const spool = (x) => lerp(1.2, 5.5, ease.inOut(prog(x, at(46, 0.5), at(47, 3.5))));
    return { crank: integ(t, s0, () => 1.2 * RPS), tb: integ(t, s0, (x) => spool(x) * RPS),
      clutch: 1, xray: 1, flows: circuit(t, { amt: 1, speed: 0.5, exh: lerp(0.35, 0.9, prog(t, at(46, 0.5), at(47, 3))) }), heat: lerp(0.3, 0.75, prog(t, at(46, 0.5), at(47, 3))),
      hl: { tubeVx: 0.0 } };
  },
  cam: (t, s0) => camKeys(t, [
    ok(s0, [-12, -7, 22], -0.1, 0.3, 78, 30), ok(at(42, 0.4), [16, -9, 20], 0.35, 0.34, 88, 30),
    ok(at(43, 0.7), [TB.x, TB.y, -3], 0.85, 0.3, 78, 30), ok(at(44, 0.0), [TB.x, TB.y, -3], 1.05, 0.28, 74, 30), ok(at(45, 0.2), [18, 2, 8], 0.72, 0.4, 215, 30, -0.17),
    ok(at(47, 4.2), [18, 2, 8], 0.5, 0.42, 205, 30, -0.17),
  ]),
  over: (t, s0) => {
    tag(t, 'JUSTO DETRÁS DEL COMPRESOR VOLUMÉTRICO', M, 150, s0 + 0.15);
    lines(t, ['En serie,', 'no en paralelo'], M, 240, 82, 76, at(42, 0.0), { maxW: 900, exit: [at(44, -0.3), at(44, 0.1)] });
    tag3(t, [TB.x, TB.y + 7, TB.zc], 150, -150, 'TURBOCOMPRESOR KKK', at(43, 0.6), COLOR.yellow, at(44, 0.2));
    const ca = 1 - ease.inOut(prog(t, at(44, -0.2), at(44, 0.3)));
    if (ca > 0) { ctx.save(); ctx.globalAlpha = ca; chain(t, at(42, 0.2), M, 950, ['FILTRO', 'VOLUMEX', 'TURBO KKK', 'INTERCOOLER', 'MOTOR'], t > at(43, 0.0) ? 2 : 1); ctx.restore(); }
    lines(t, ['Un detalle crítico'], M, 240, 0, 76, at(44, 0.0), { maxW: 900, exit: [at(46, -0.3), at(46, 0.1)] });
    lines(t, ['Precomprime el aire', 'que alimenta al turbo'], M, 240, 82, 76, at(46, 0.0), { maxW: 1000, exit: [at(47, -0.2), at(47, 0.2)] });
    lines(t, ['La turbina', 'arranca antes'], M, 240, 82, 76, at(47, 0.2), { maxW: 1000 });
    const bx = 1180, by = 880;
    const ap = ease.out(prog(t, at(45, 0.0), at(45, 0.6)));
    if (ap > 0) {
      ctx.save(); ctx.globalAlpha = ap * (1 - prog(t, s0 + 999, s0 + 1000));
      panel(bx - 60, by - 420, 600, 520, ap); label(ctx, 'PRESIÓN', bx, by - 360, DIM, ap, { size: 22, spacing: 5, weight: 700 });
      ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - 20, by); ctx.lineTo(bx + 490, by); ctx.stroke();
      ctx.restore();
      stepBars(t, bx, by, [[['ATMÓSFERA'], 0.25, 'rgba(191,217,238,0.9)'], [['TRAS EL', 'VOLUMEX'], 0.5, COLOR.yellow], [['TRAS EL', 'TURBO'], 0.95, COLOR.fire]], [at(45, 0.2), at(46, 0.3), at(47, 2.4)]);
    }
  },
});

// --- Compresión doble y el intercooler. -----------------------------------------------------------------
const sIntercooler = k3D({
  state: (t, s0) => {
    const cutc = ease.inOut(prog(t, at(50, 0.2), at(50, 1.4)));
    return { crank: integ(t, s0, () => 1.3 * RPS), tb: integ(t, s0, () => 5 * RPS),
      clutch: 1, ap: lerp(3, 5, cutc), expo: lerp(0.95, 0.68, cutc), xray: { all: 1 - 0.0 * cutc, icTank: 1 - cutc, icCore: 1 - cutc, icFin: 1 - cutc, stand: 1, tube: 1, hose: lerp(1, 0.5, cutc) }, cut: { ic: lerp(60, 34.1, cutc) }, vis: { covers: true }, flows: circuit(t, { amt: 1, speed: 0.5, exh: 0.85, onlyIntake: false }), heat: 0.75 };
  },
  cam: (t, s0) => camKeys(t, [
    ok(s0, [TB.x + 4, 4, 0], 1.15, 0.22, 88, 30, 0.05), ok(at(48, 4.0), [TB.x + 6, 22, 0], 1.2, 0.32, 104, 30, 0.08),
    ok(at(50, 0.6), [46, 33, 0], 1.5, 0.92, 88, 30, 0.02), ok(at(53, 0.5), [47, 33, 0], 1.5, 1.08, 84, 30, 0.13), ok(at(53, 7.5), [45, 31, 2], 1.25, 0.98, 90, 30, 0.13),
  ]),
  over: (t, s0) => {
    tag(t, 'EL COMPRESOR DEL TURBO', M, 150, s0 + 0.15);
    lines(t, ['Comprime aún más', 'ese flujo'], M, 240, 82, 76, s0 + 0.4, { maxW: 900, exit: [at(49, -0.3), at(49, 0.1)] });
    lines(t, ['Sin detonación'], M, 240, 0, 76, at(49, 0.3), { maxW: 900, exit: [at(51, -0.3), at(51, 0.1)] });
    tag3(t, [44, 35, -12], 130, -170, 'INTERCOOLERS', at(50, 0.3), COLOR.ice, at(51, 0));
    lines(t, ['La temperatura', 'se dispara'], M, 240, 82, 76, at(51, 0.0), { maxW: 900, exit: [at(53, -0.3), at(53, 0.1)], colors: [COLOR.paper, COLOR.fire] });
    lines(t, ['Más densidad,', 'más margen térmico'], M, 240, 82, 76, at(53, 0.2), { maxW: 900, colors: [COLOR.paper, COLOR.ice] });
    // Temperatura del aire por etapas (cualitativa).
    const ap = ease.out(prog(t, at(51, 0.0), at(51, 0.6)));
    if (ap > 0) {
      const bx = M, by = 930;
      panel(bx - 50, by - 400, 800, 500, ap); label(ctx, 'TEMPERATURA DEL AIRE', bx, by - 340, DIM, ap, { size: 22, spacing: 5, weight: 700 });
      ctx.save(); ctx.globalAlpha = ap; ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - 20, by); ctx.lineTo(bx + 690, by); ctx.stroke(); ctx.restore();
      stepBars(t, bx, by, [[['AIRE'], 0.2, 'rgba(191,217,238,0.9)'], [['UNA', 'COMPRESIÓN'], 0.55, COLOR.yellow], [['DOS', 'COMPRESIONES'], 0.95, COLOR.fire], [['TRAS EL', 'INTERCOOLER'], 0.3, COLOR.ice]], [at(51, 0.2), at(51, 0.6), at(52, 0.3), at(53, 1.2)]);
    }
  },
});

// --- Escape: colectores ajustados, caracola de turbina, zona alta del cuentavueltas. -----------------------
const sExhaust = k3D({
  state: (t, s0) => ({ crank: integ(t, s0, () => 1.6 * RPS), tb: integ(t, s0, (x) => lerp(4, 8, prog(x, at(55, 4), at(55, 9))) * RPS),
    clutch: 1, ap: 6, xray: { all: 0, tubeEx: 1 - 0.0 * t }, cut: { tb: lerp(60, TB.x, ease.inOut(prog(t, at(55, 2.8), at(55, 4.0)))) }, vis: { standTop: false, hide: t > at(55, 2.2) ? ['cout', 'tin', 'icout'] : [] }, flows: { ...Object.fromEntries([0, 1, 2, 3].map((i) => ['ex' + i, [t * 0.7 + i * 0.17, 1]])), tbin: [t * 0.66, 1], tbspin: [t * 1.1, 1], down: [t * 0.6, 1] }, heat: lerp(0.7, 1, prog(t, at(55, 4), at(55, 9))), flash: 0 }),
  cam: (t, s0) => camKeys(t, [
    ok(s0, [6, 4, -18], 2.75, 0.3, 125, 30), ok(at(55, 2.4), [26, 3, -20], 2.3, 0.36, 100, 30),
    ok(at(55, 4.6), [TB.x, TB.y, -7], 1.62, 0.16, 66, 30, 0.12), ok(at(55, 7.0), [TB.x, TB.y, -7], 1.52, 0.14, 74, 30, 0.2), ok(at(55, 10.8), [TB.x, TB.y, -7], 1.4, 0.12, 72, 30, 0.24),
  ]),
  over: (t, s0) => {
    tag(t, 'A SU VEZ', M, 150, s0 + 0.15, COLOR.fire);
    lines(t, ['El circuito de escape'], M, 240, 0, 76, s0 + 0.4, { maxW: 1000, exit: [at(55, 4.2), at(55, 4.6)] });
    tag3(t, [0, 5, -25], 130, 200, 'COLECTORES DE ESCAPE', at(55, 0.8), COLOR.fire, at(55, 4.0));
    tag3(t, [TB.x, TB.y + 7, TB.zt], 190, -170, 'CARACOLA DE TURBINA', at(55, 4.6), COLOR.fire);
    lines(t, ['Soplado en la zona alta', 'del cuentavueltas'], M, 240, 82, 76, at(55, 7.0), { maxW: 1000 });
    const ap = ease.out(prog(t, at(55, 7.2), at(55, 7.8)));
    if (ap > 0) arcGauge(t, 290, 850, 150, lerp(5, 8.6, ease.inOut(prog(t, at(55, 7.4), at(55, 10)))), 9, ap, 9, COLOR.fire);
  },
});

// --- La doble sobrealimentación presentada entera. --------------------------------------------------------
const sTwin = k3D({
  state: (t, s0) => ({ crank: integ(t, s0, () => 1.2 * RPS), tb: integ(t, s0, () => 4 * RPS),
    clutch: 1, ap: 3, xray: ease.inOut(prog(t, at(15, 1.0), at(15, 2.4))), flows: circuit(t, { amt: prog(t, at(15, 1.6), at(15, 2.6)), speed: 0.5, exh: 0.8 }), heat: 0.6,
  }),
  cam: (t, s0, s1) => orbit([8, 3, 6], lerp(0.15, 0.85, ease.inOut(span(t, s0, s1))), lerp(0.22, 0.4, ease.inOut(span(t, s0, s1))), lerp(175, 225, ease.inOut(span(t, s0, s1))), 30, 0.07, 0.05),
  over: (t, s0) => {
    tag(t, 'ARQUITECTURA TWINCHARGER', M, 150, s0 + 0.15);
    lines(t, ['Doble', 'sobrealimentación'], M, 246, 88, 84, s0 + 0.4, { maxW: 1000 });
    if (0) label(ctx, '', M, 340, DIM, prog(t, at(15, 0.6), at(15, 1.2)), { size: 40, spacing: 0, weight: 600 });
    tag3(t, [-20, VX.cy - 3, VX.cz + 4], -90, 230, 'COMPRESOR VOLUMÉTRICO', at(15, 3.0), COLOR.yellow);
    tag3(t, [TB.x, TB.y - 5, TB.zc + 3], 130, 190, 'TURBOCOMPRESOR', at(15, 4.6), COLOR.fire);
    label(ctx, 'EN SERIE SOBRE EL MISMO MOTOR', M, 402, COLOR.paper, prog(t, at(15, 5.6), at(15, 6.2)), { size: 28, spacing: 6, weight: 800 });
  },
});
