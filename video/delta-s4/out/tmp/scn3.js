// ---------------------------------------------------------------------------
// Pilotos, transición y bypass, control de presión, el tramo y el final del Grupo B.

// Ficha de piloto: retrato a un lado y nombre al otro.
const kPilot = (o) => (t, s0, s1) => {
  bg();
  const u = ease.inOut(span(t, s0, s1)), w = o.w ?? 900, x0 = W - w, p = ease.inOutExpo(prog(t, s0 - 0.1, s0 + 0.9));
  ctx.save(); ctx.beginPath(); ctx.rect(lerp(W, x0, p), 0, w + 10, H); ctx.clip();
  photo(o.img, x0, 0, w, H, { zoom: lerp(1.12, 1.03, u), fx: o.fx ?? 0.5, fy: o.fy ?? 0.3 }, { dark: 0.08, vig: 0.35 });
  const g = ctx.createLinearGradient(x0, 0, x0 + 300, 0); g.addColorStop(0, 'rgba(11,12,14,1)'); g.addColorStop(1, 'rgba(11,12,14,0)'); ctx.fillStyle = g; ctx.fillRect(x0 - 1, 0, 302, H);
  ctx.restore();
  tag(t, o.tag, M, 380, s0 + 0.3);
  lines(t, o.title, M, 500, 116, 112, o.tt, { maxW: x0 - M + 120 });
  stripesH(ctx, 500 + (o.title.length - 1) * 116 + 44, 10, prog(t, o.tt + 0.4, o.tt + 1.2), 0, { x0: M, x1: M + 420 });
  (o.notes ?? []).forEach(([s, tn], i) => label(ctx, s, M, 500 + (o.title.length - 1) * 116 + 130 + i * 52, DIM, prog(t, tn, tn + 0.5), { size: 36, spacing: 0, weight: 600 }));
};
const sProto = kPhoto3({ img: 'chasisTaller', tag: 'EN LOS TRAMOS DE PRUEBA', title: ['Los primeros prototipos'], tt: at(56, 0.5), size: 108, dark: 0.45, label: 'Hasta los pilotos más curtidos se quedaron sin palabras', labelT: at(57, 0.6) });
const sAlen = kPilot({ img: 'alen', tag: 'EL VETERANO FINLANDÉS', title: ['Markku', 'Alén'], tt: at(58, 0.0), fx: 0.5, fy: 0.12, w: 860, notes: [['Años defendiendo los colores de Lancia', at(59, 1.6)], ['De los primeros en probar aquella bestia', at(60, 0.2)]] });
const sToivonen = kPilot({ img: 'toivonen', tag: 'QUIEN LO LLEVÓ AL LÍMITE', title: ['Henri', 'Toivonen'], tt: at(65, 0.2), fx: 0.66, fy: 0.4, w: 1120, notes: [['Joven, agresivo', at(66, 0.1)], ['y con una sensibilidad mecánica extraordinaria', at(67, 1.0)]] });
const sCresto = kPhoto3({ img: 's4Asfalto', tag: 'EL ARMA DEFINITIVA DE CESARE FIORIO', title: ['Toivonen y Cresto'], tt: at(68, 0.8), size: 112, fy: 0.55, dark: 0.3 });

// Salida de curva lenta: el Grupo B espera al turbo; el S4 ya se ha ido.
function sCannon(t, s0, s1) {
  bg();
  const P = poly([[640, 1180], [640, 900], ...Array.from({ length: 17 }, (_, i) => { const a = Math.PI + (i / 16) * Math.PI / 2; return [900 + 260 * Math.cos(a), 900 + 260 * Math.sin(a)]; }), [1000, 640], [1900, 640]]);
  const d = ease.inOut(prog(t, s0 + 0.1, s0 + 1.2));
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.strokeStyle = 'rgba(232,233,230,0.11)'; ctx.lineWidth = 230; trace(ctx, P, d); ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([20, 18]); trace(ctx, P, d); ctx.restore();
  const go = at(62, 3.4), other = (x) => 0.03 + 0.26 * ease.inOut(prog(x, s0 + 0.8, go)) + 0.55 * clamp((x - go - 1.9) / 4.2) ** 2.1, me = (x) => 0.19 + 0.26 * ease.inOut(prog(x, s0 + 0.8, go)) + 0.72 * clamp((x - go) / 4.4) ** 1.7;
  const place = (q, off) => { const [x, y, a] = pointAt(P, q); return [x - Math.sin(a) * off, y + Math.cos(a) * off, a]; };
  const ap = ease.out(prog(t, s0 + 0.6, s0 + 1.2));
  // Otros Grupo B: silueta neutra (no es un modelo concreto).
  { const [x, y, a] = place(other(t), 58); ctx.save(); ctx.globalAlpha = ap; ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#5B5F66'; rr(ctx, -120, -50, 240, 100, 26); ctx.fill(); ctx.fillStyle = '#22252A'; rr(ctx, -52, -42, 104, 84, 18); ctx.fill(); ctx.fillStyle = '#5B5F66'; rr(ctx, -28, -38, 56, 76, 12); ctx.fill(); ctx.restore(); }
  const q = me(t), v = (me(t) - me(t - 0.1)) * 10, [x, y, a] = place(Math.min(q, 1.04), -56);
  ctx.save(); for (let k = 1; k <= 14; k++) { const [tx, ty] = place(Math.max(0, q - k * v * 0.022), -56); ctx.globalAlpha = ap * 0.4 * (1 - k / 15) * clamp(v * 9); ctx.fillStyle = COLOR.yellow; ctx.beginPath(); ctx.arc(tx, ty, 22 * (1 - k / 16), 0, 7); ctx.fill(); } ctx.restore();
  if (q < 1.02) topCar(x, y, a, 0.44, ap, t);
  tag(t, 'A LA SALIDA DE UNA CURVA LENTA', M, 150, s0 + 0.2);
  lines(t, ['Anticipar el golpe del turbo'], M, 246, 0, 76, at(62, 1.4), { maxW: 1200, exit: [at(63, -0.4), at(63, 0)] });
  const w = ease.out(prog(t, go + 0.2, go + 0.7)) * (1 - prog(t, go + 2.4, go + 2.8)), [ox, oy] = place(other(t), 58);
  if (w > 0) { ctx.save(); ctx.globalAlpha = w; label(ctx, 'ESPERANDO AL TURBO', ox - 120, oy + 96, DIM, 1, { size: 26, spacing: 5, weight: 800 }); ctx.restore(); }
}

// Debut mundialista: doblete en Gran Bretaña.
function sRAC(t, s0, s1) {
  photo3D('s4Bosque', t, s0, s1, { yaw: [-0.05, 0.03], zoom: [1.12, 1.04], dark: 0.55, fy: 0.5 });
  scrimTL(0.8);
  tag(t, 'RALLY DE GRAN BRETAÑA · 1985', M, 200, at(70, 0.1));
  lines(t, ['Debut mundialista'], M, 310, 0, 104, s0 + 0.4, { maxW: 1200 });
  [['1', 'Toivonen', at(71, 0.0)], ['2', 'Alén', at(71, 0.9)]].forEach(([n, name, t0], i) => {
    const p = ease.outExpo(prog(t, t0, t0 + 0.8)); if (p <= 0) return;
    const y = 560 + i * 170;
    ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = i ? 'rgba(232,233,230,0.92)' : COLOR.yellow; ctx.fillRect(M, y - 96, 120, 128); ctx.fillStyle = COLOR.ink; ctx.font = FONT.display(900, 104); ctx.textAlign = 'center'; ctx.fillText(n, M + 60, y + 6); ctx.restore();
    lines(t, [name], M + 160, y + 4, 0, 104, t0 + 0.1, { maxW: 900 });
  });
  label(ctx, 'UN DOBLETE HISTÓRICO', M, 890, COLOR.paper, prog(t, at(71, 2.2), at(71, 2.8)), { size: 34, spacing: 8, weight: 800 });
}

// --- La pieza clave: vista general con la derivación. ----------------------------------------------------
const sBypass = k3D({
  state: (t, s0) => ({ crank: integ(t, s0, () => 0.9 * RPS), tb: integ(t, s0, () => 2.5 * RPS), clutch: 1, heat: 0.4, ap: 4, flapGlow: 0.3,
    xray: { all: 0, tubeByp: 1, tubeVx: 1, tube: 1, valveBody: 1, hose: 0.6 }, hl: { tubeByp: ease.inOut(prog(t, at(72, 4.0), at(72, 4.8))) * 1.4 } }),
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [4, 2, 10], 0.75, 0.3, 215, 30), ok(at(72, 4.2), [-4, -8, 26], 0.2, 0.42, 110, 30, 0.08), ok(s1 + 0.4, [-4, -10, 30], -0.05, 0.5, 92, 30, 0.08)]),
  over: (t, s0) => { tag(t, 'UNA OBRA MAESTRA DE INGENIERÍA', M, 150, s0 + 0.2); lines(t, ['El sistema de', 'transición y bypass'], M, 246, 82, 76, at(72, 3.6), { maxW: 1100 }); },
});

// Banda de régimen: una aguja recorre el cuentavueltas con el umbral marcado (sin cifras inventadas).
function revBand(t, v, ap, { th = null, label: lab = 'RÉGIMEN' } = {}) {
  if (ap <= 0) return;
  const x = M, y = 950, w = 760, h = 26;
  ctx.save(); ctx.globalAlpha *= ap;
  ctx.fillStyle = 'rgba(11,12,14,0.7)'; ctx.fillRect(x - 24, y - 66, w + 48, 122);
  label(ctx, lab, x, y - 26, DIM, 1, { size: 22, spacing: 5, weight: 800 });
  for (let i = 0; i < 40; i++) { const u = i / 40, on = u <= v; ctx.fillStyle = on ? (th != null && u > th ? COLOR.fire : COLOR.yellow) : 'rgba(232,233,230,0.16)'; ctx.fillRect(x + u * w, y, w / 40 - 5, h); }
  if (th != null) { ctx.fillStyle = COLOR.paper; ctx.fillRect(x + th * w - 4, y - 14, 3, h + 28); label(ctx, 'UMBRAL', x + th * w, y - 26, COLOR.paper, 1, { size: 22, spacing: 5, weight: 800, align: 'center' }); }
  ctx.restore();
}

// --- Bajas y medias: derivación cerrada, embrague puesto, clapeta abierta. ---------------------------------
const sLow = k3D({
  state: (t, s0) => { const wide = ease.inOut(prog(t, at(74, 5.0), at(74, 6.2)));
    return { crank: integ(t, s0, () => 0.9 * RPS), tb: integ(t, s0, (x) => lerp(1.5, 4, prog(x, at(74, 7), at(74, 11))) * RPS), clutch: ease.inOut(prog(t, at(74, 1.5), at(74, 1.9))), vx: integ(t, s0, (x) => 0.9 * RPS * RATIO * ease.inOut(prog(x, at(74, 1.7), at(74, 2.4)))), coil: 1.1, bypass: 0, check: 0, heat: lerp(0.2, 0.5, wide), ap: lerp(6, 3, wide), flapGlow: 0.5,
      xray: { all: wide, tubeByp: 1, tubeVx: 1, tube: 1, valveBody: 1, hose: 1 }, flows: t > at(74, 2.0) ? circuit(t, { amt: prog(t, at(74, 2.2), at(74, 3.2)), speed: 0.45, exh: 0.4 * wide }) : { filt: [t * 0.3, 0.5] } }; },
  cam: (t, s0) => camKeys(t, [ok(s0, [-3, -14, 37], 0.35, 0.4, 62, 30), ok(at(74, 0.9), [-3, -14.6, 38], 0.15, 0.3, 46, 30), ok(at(74, 1.9), [-32, -2, 27], -1.0, 0.25, 48, 30), ok(at(74, 3.1), [-32, -1.5, 27], -1.2, 0.2, 44, 30), ok(at(74, 4.1), [4, -10, 20], 0.25, 0.45, 50, 30), ok(at(74, 5.0), [4, -10, 20], 0.3, 0.42, 48, 30), ok(at(74, 7.0), [8, 2, 8], 0.55, 0.4, 212, 30, -0.02), ok(at(74, 11.5), [8, 2, 8], 0.72, 0.42, 205, 30, -0.02)]),
  over: (t, s0) => {
    tag(t, 'A BAJAS Y MEDIAS REVOLUCIONES', M, 150, s0 + 0.15);
    lines(t, ['Manda el Volumex,', 'el turbo ayuda'], M, 246, 82, 76, at(74, 7.0), { maxW: 1000 });
    tag3(t, G.in.byp.position, 190, -190, 'VÁLVULA DE DERIVACIÓN, CERRADA', at(74, 0.1), COLOR.yellow, at(74, 1.4));
    tag3(t, [-35, VX.cy + VX.R0 + 1, VX.cz], 170, -190, 'EMBRAGUE ELECTROMAGNÉTICO', at(74, 1.7), COLOR.yellow, at(74, 3.2));
    tag3(t, G.in.chk.position, 180, -200, 'TRAMPILLA DE CONTROL DE FLUJO', at(74, 3.6), COLOR.yellow, at(74, 5.2));
    tag3(t, [-18, VX.cy - 4, VX.cz + 4], -60, 200, 'PROTAGONISTA', at(74, 7.6), COLOR.yellow);
    tag3(t, [TB.x, TB.y - 5, TB.zc + 3], 110, 190, 'APOYO PROGRESIVO', at(74, 9.6), COLOR.fire);
  },
});

// --- El cambio: el escape llega al umbral, se abre el paso directo y el Volumex se detiene. -------------------
const swT = () => at(76, 0.1);
const sSwitch = k3D({
  state: (t, s0) => {
    const rpm = (x) => lerp(0.35, 1, ease.inOut(prog(x, s0 + 0.4, at(76, 1.5)))), b = ease.inOut(prog(t, swT(), swT() + 0.9)), cl = 1 - ease.inOut(prog(t, at(76, 2.2), at(76, 2.7)));
    const rot = (x) => rpm(x) * (1 - ease.out(prog(x, at(76, 2.3), at(76, 4.2))));
    const wide = 1;
    return { crank: integ(t, s0, (x) => 1.7 * RPS * rpm(x)), vx: integ(t, s0, (x) => 1.7 * RPS * RATIO * rot(x)), tb: integ(t, s0, (x) => 7 * RPS * rpm(x) ** 2), clutch: cl, coil: 1.1, bypass: b, check: ease.inOut(prog(t, at(76, 0.7), at(76, 1.3))), heat: lerp(0.3, 1, rpm(t) ** 2), ap: 4, flapGlow: 0.6,
      xray: wide, flows: { ...circuit(t, { mode: 'vx', amt: 1, speed: 0.55, exh: lerp(0.4, 1, rpm(t)) }), ...Object.fromEntries(['vin', 'rotor', 'rotor2', 'vout'].map((k) => [k, [t * 0.5, 1 - b]])), byp: [t * 0.5, b], tin: [t * 0.52, 1, b > 0.5 ? 0x9fc4e4 : null] } };
  },
  cam: (t, s0) => camKeys(t, [ok(s0, [10, 2, 6], 0.75, 0.4, 210, 30), ok(at(75, 4.6), [20, 0, 6], 0.95, 0.34, 170, 30), ok(at(76, 0.0), [-2, -13, 34], 0.25, 0.42, 82, 30, 0.06), ok(at(76, 1.6), [-2, -13, 34], 0.1, 0.4, 76, 30, 0.06), ok(at(76, 2.7), [-28, -3, 27], -0.85, 0.28, 66, 30, 0.06), ok(at(76, 5.2), [-28, -3, 27], -1.05, 0.24, 62, 30, 0.06)]),
  over: (t, s0) => {
    tag(t, 'A MEDIDA QUE SUBEN LAS REVOLUCIONES', M, 150, s0 + 0.15);
    lines(t, ['El turbo se basta solo'], M, 246, 0, 76, at(75, 3.6), { maxW: 1100, exit: [at(76, -0.3), at(76, 0.05)] });
    lines(t, ['Paso directo'], M, 246, 0, 76, at(76, 0.1), { maxW: 1100, exit: [at(76, 2.0), at(76, 2.3)] });
    lines(t, ['Volumex desacoplado'], M, 246, 0, 76, at(76, 2.4), { maxW: 1100 });
    tag3(t, G.in.byp.position, 210, -210, 'DERIVACIÓN ABIERTA', at(76, 0.4), COLOR.ice, at(76, 2.1));
    tag3(t, [-35.5, VX.cy + VX.R0, VX.cz], -80, -210, 'EMBRAGUE SUELTO', at(76, 2.7), COLOR.yellow);
    tag3(t, [-14, VX.cy, VX.cz + 5], 170, 170, 'ROTORES PARADOS', at(76, 3.7), COLOR.paper);
    revBand(t, lerp(0.3, 0.86, ease.inOut(prog(t, s0 + 0.4, at(76, 1.5)))), ease.out(prog(t, s0 + 0.4, s0 + 1)), { th: 0.68 });
  },
});

// --- Por qué desacoplarlo: potencia absorbida y aire caliente. --------------------------------------------------
const sDrain = kSplit3({
  tag: 'DESACOPLARLO NO ES UN CAPRICHO', title: ['Absorbe potencia', 'del cigüeñal'], tt: at(78, 0.4), yl: 'LO QUE CUESTA MOVERLO',
  state: (t, s0) => ({ crank: integ(t, s0, (x) => lerp(0.8, 2.4, ease.inOut(prog(x, at(78, 1), at(80, 1)))) * RPS), clutch: 1, coil: 0.8, floor: false, vis: { tb: false, pipes: false, stand: false, cables: false }, hl: { belt: 0.8 * ease.out(prog(t, at(78, 1.0), at(78, 1.8))) }, cut: { vx: VX.x0 + 2.2 }, ap: 4 }),
  cam: (t, s0, s1) => orbit([-33, -6, 14], lerp(-1.5, -1.2, ease.inOut(span(t, s0, s1))), 0.14, 122, 28, -0.21, 0.12),
  chart: (t, s0, s1, x, y, w, h) => {
    curve(x, y, w, h, (u) => 0.08 + 0.8 * u ** 2.3, ease.inOut(prog(t, at(78, 0.6), at(79, 0.6))), COLOR.yellow);
    curve(x, y, w, h, (u) => 0.16 + 0.76 * u ** 3.2, ease.inOut(prog(t, at(80, -0.4), at(80, 1.6))), COLOR.red);
    label(ctx, 'POTENCIA ABSORBIDA', x + 24, y - h + 40, COLOR.yellow, prog(t, at(78, 1.4), at(78, 1.9)), { size: 24, spacing: 5, weight: 800 });
    label(ctx, 'TEMPERATURA DEL AIRE', x + 24, y - h + 80, COLOR.red, prog(t, at(80, 0.2), at(80, 0.7)), { size: 24, spacing: 5, weight: 800 });
  },
});

// --- Sin él: par útil recuperado y sin tapón en la admisión. --------------------------------------------------------
const sPlug = k3D({
  state: (t, s0) => { const block = ease.inOut(prog(t, at(82, 2.4), at(82, 3.0)));
    return { crank: integ(t, s0, () => 1.8 * RPS), vx: 0.6, clutch: 0, tb: integ(t, s0, () => 8 * RPS), bypass: 1, check: 1, heat: 0.9, ap: 3, flapGlow: 0.5, xray: 1, flows: { ...circuit(t, { mode: 'byp', speed: 0.6 }), vin: [0.3, 0.55 * block, 0xd7262d] }, hl: {} }; },
  cam: (t, s0) => camKeys(t, [ok(s0, [14, 2, 6], 0.7, 0.38, 200, 30), ok(at(82, 1.6), [10, 0, 10], 0.5, 0.42, 180, 30), ok(at(82, 3.4), [-14, -7, 32], 0.0, 0.5, 92, 30, 0.08), ok(at(82, 5.8), [-14, -7, 32], -0.15, 0.48, 86, 30, 0.08)]),
  over: (t, s0) => {
    tag(t, 'CUANDO EL TURBO TOMA EL MANDO', M, 150, s0 + 0.15);
    lines(t, ['El motor recupera', 'par útil'], M, 246, 82, 76, at(82, 0.0), { maxW: 1000, exit: [at(82, 2.2), at(82, 2.5)] });
    lines(t, ['Sin tapón en', 'la admisión'], M, 246, 82, 76, at(82, 2.6), { maxW: 1000 });
    tag3(t, [-16.5, VX.cy, VX.cz + 6], -40, -230, 'VOLUMEX PARADO', at(82, 2.9), COLOR.red);
    tag3(t, G.in.byp.position, 170, 170, 'EL AIRE PASA POR AQUÍ', at(82, 3.6), COLOR.ice);
  },
});

// --- Antirretorno: la onda de presión choca contra la clapeta. ------------------------------------------------------
const sCheck = k3D({
  state: (t, s0) => {
    const T1 = at(84, 1.8), waves = [T1 + 1.2, T1 + 3.1, T1 + 5.0, T1 + 6.9]; let ring = null, hit = 0;
    for (const w of waves) { if (t >= w && t < w + 0.62) ring = ['vout', lerp(1, 0.70, ease.inOut((t - w) / 0.62)), 1]; hit = Math.max(hit, t > w + 0.55 ? Math.exp(-(t - w - 0.55) * 5) : 0); }
    const shut = ease.inExpo(prog(t, T1 + 0.4, T1 + 0.75)), open = 1 - shut;
    return { crank: integ(t, s0, () => 1.8 * RPS), vx: integ(t, s0, (x) => 2.4 * RPS * (1 - prog(x, s0, T1 + 0.6))), clutch: 0, tb: integ(t, s0, () => 7 * RPS), bypass: 1, check: shut - 0.02 * hit, heat: 0.8, ap: 7, flapGlow: 0.35 + 2.0 * hit, ring, vis: { covers: true },
      xray: { all: 0, tubeVx: 1, valveBody: 1, tubeByp: 1, tube: 1, hose: 1 }, flows: { vout: [t * 0.45, open], byp: [t * 0.5, 0.8], tin: [t * 0.5, 0.8, 0x9fc4e4] } };
  },
  cam: (t, s0) => camKeys(t, [ok(s0, [2, -9, 22], 0.55, 0.42, 88, 30, 0.06), ok(at(84, 1.8), [3.5, -10, 20], 0.18, 0.3, 44, 30, 0.1), ok(at(84, 10.4), [4.5, -10, 20], -0.12, 0.26, 40, 30, 0.1)]),
  over: (t, s0) => {
    tag(t, 'LA TRANSICIÓN EXIGE', M, 150, s0 + 0.15);
    lines(t, ['Válvulas de retención', 'muy rápidas'], M, 246, 82, 76, at(84, 0.4), { maxW: 1000, exit: [at(84, 5.6), at(84, 6.0)] });
    lines(t, ['Sin golpes', 'de ariete'], M, 246, 82, 76, at(84, 6.6), { maxW: 1000 });
    tag3(t, G.in.chk.position, -160, 240, 'ANTIRRETORNO', at(84, 1.9), COLOR.yellow);
    tag3(t, PIPES.vout.curve.getPointAt(0.95), 120, -200, 'PRESIÓN DEL TURBO', at(84, 3.2), COLOR.red);
  },
});

// --- Wastegate y válvula de alivio. ------------------------------------------------------------------------------
const sGate = k3D({
  state: (t, s0) => { const o = 0.5 - 0.5 * Math.cos(clamp((t - at(85, 2.0)) / 1.6, 0, 1.0) * Math.PI);
    return { crank: integ(t, s0, () => 1.8 * RPS), vx: 0, clutch: 0, tb: integ(t, s0, () => 7 * RPS), bypass: 1, check: 1, wg: o, heat: 1, ap: 6, flapGlow: 0.4, xray: { all: 0, wgBody: 1, valveBody: 1, tubeEx: 1 }, flows: { ex0: [t * 0.6, 1], ex1: [t * 0.6 + 0.2, 1], ex2: [t * 0.6 + 0.4, 1], ex3: [t * 0.6 + 0.6, 1], tbin: [t * 0.6, 1], down: [t * 0.6, 1], wg: [t * 0.55, o] } }; },
  cam: (t, s0) => camKeys(t, [ok(s0, [30, 6, -24], 2.55, 0.3, 92, 30, 0.06), ok(at(85, 2.4), [32, 11, -31], 2.85, 0.16, 52, 30, 0.08), ok(at(85, 3.9), [32, 11, -31], 3.0, 0.14, 50, 30, 0.08), ok(at(85, 5.4), [42, 20, 24], 6.75, 0.3, 58, 30, 0.08), ok(at(86, 0.6), [42, 20, 24], 6.85, 0.28, 54, 30, 0.08)]),
  over: (t, s0) => {
    tag(t, 'LA REGULACIÓN FINAL DE LA PRESIÓN', M, 150, s0 + 0.15);
    lines(t, ['Válvula de descarga'], M, 246, 0, 76, at(85, 1.6), { maxW: 1000, exit: [at(85, 4.0), at(85, 4.3)] });
    lines(t, ['Válvula de alivio'], M, 246, 0, 76, at(85, 4.5), { maxW: 1000 });
    tag3(t, [31, 9.4, -32], -150, 190, 'WASTEGATE', at(85, 2.6), COLOR.fire, at(85, 4.0));
    tag3(t, G.in.rel.position.clone().add(V3(0, 5, 2)), 170, -120, 'ALIVIO', at(85, 5.0), COLOR.yellow);
  },
});

// Picos de presión: abrir tarde castiga; abrir pronto pierde empuje.
function sPeaks(t, s0, s1) {
  studio(); G.off = null;
  const late = t < at(91, -0.1);
  const hit = late ? ease.out(prog(t, at(89, 0.0), at(89, 0.5))) : 0;
  rig({ crank: integ(t, s0, () => 1.2 * RPS), cut: { eng: 0 }, flash: 1, floor: false, ap: 3, vis: { covers: false, vx: false, tb: false, pipes: false, stand: false }, hl: { gasket: hit * 3, piston: hit * 0.5 * (1 + Math.sin(t * 7)) * prog(t, at(90, 0), at(90, 0.3)), steel: 0 } });
  orbit([0, 1, 0], lerp(0.5, 0.25, ease.inOut(span(t, s0, s1))), 0.2, 172, 28, -0.24, 0.15);
  draw3D(); vignette(ctx, 0, 0, W, H, 0.4); scrimTL(0.75);
  const x = 1120, y = 800, w = 640, h = 430;
  axes(t, x, y, w, h, ease.out(prog(t, s0 + 0.3, s0 + 0.9)), 'TIEMPO', 'PRESIÓN DE SOPLADO');
  curve(x, y, w, h, () => 0.6, ease.inOut(prog(t, s0 + 0.6, at(87, 1.0))), 'rgba(232,233,230,0.55)', 3, [12, 12]);
  label(ctx, 'OBJETIVO', x + w, y - h * 0.6 - 18, DIM, prog(t, at(87, 0.6), at(87, 1.1)), { size: 22, spacing: 5, weight: 800, align: 'right' });
  const base = (u) => 0.6 * (1 - Math.exp(-u * 9)), fl = (u) => base(u) + 0.36 * Math.exp(-(((u - 0.42) / 0.09) ** 2)), fe = (u) => base(u) - 0.3 * ease.inOut(clamp((u - 0.34) / 0.2)) * (1 - 0.25 * clamp((u - 0.7) / 0.3));
  if (late) curve(x, y, w, h, fl, ease.inOut(prog(t, at(88, 0.0), at(89, 0.6))), COLOR.red); else { curve(x, y, w, h, fl, 1, 'rgba(215,38,45,0.25)', 4); curve(x, y, w, h, fe, ease.inOut(prog(t, at(91, 0.1), at(92, 1.0))), COLOR.ice); }
  tag(t, 'EL CONTROL ES DELICADO', M, 150, s0 + 0.15);
  lines(t, ['Si abre tarde'], M, 246, 0, 84, at(88, 0.0), { maxW: 900, exit: [at(91, -0.3), at(91, 0)] });
  lines(t, ['Si abre pronto'], M, 246, 0, 84, at(91, 0.05), { maxW: 900 });
  if (late) [['Juntas', at(89, 0.7)], ['Pistones', at(90, 0.0)], ['Bielas', at(90, 0.8)]].forEach(([s, t0], i) => label(ctx, s, M + i * 250, 330, COLOR.red, prog(t, t0, t0 + 0.4), { size: 44, spacing: 0, weight: 800 }));
  label(ctx, 'Se pierde empuje', M, 330, COLOR.ice, prog(t, at(92, 0.0), at(92, 0.5)), { size: 44, spacing: 0, weight: 800 });
}

// Lo que vigilaban los mecánicos.
function sMechanics(t, s0, s1) {
  const sw = at(97, -0.15), heat = t >= sw;
  if (!heat) photo3D('asistencia', t, s0, sw, { yaw: [-0.05, 0.03], zoom: [1.12, 1.04], dark: 0.5 }); else photo3D('vanoDetalle', t, sw, s1, { yaw: [0.04, -0.03], zoom: [1.18, 1.06], dark: 0.4, fy: 0.5 });
  scrimB(620, 0.86);
  tag(t, heat ? 'BAJO EL CAPÓ DEL DELTA S4' : 'EN LA PRÁCTICA', M, heat ? 760 : 520, heat ? sw + 0.2 : s0 + 0.2);
  if (!heat) [['Manguitos', at(94, 1.4)], ['Abrazaderas', at(95, 0)], ['Juntas', at(96, 0)], ['Tolerancias térmicas', at(96, 0.6)]].forEach(([s, t0], i) => { lines(t, [s], M, 640 + i * 104, 0, 92, t0, { maxW: 1200, color: i === 3 ? COLOR.yellow : COLOR.paper }); });
  else lines(t, ['El calor ponía a prueba', 'cada componente'], M, 870, 104, 98, at(97, 1.6), { colors: [COLOR.fire, COLOR.paper] });
}

// Tres zonas del cuentavueltas, sobre la cámara de a bordo.
function sZones(t, s0, s1) {
  bg();
  drawSeg('onboard2', ((t - s0) * 1.0) % 10, { zoom: lerp(1.06, 1.14, span(t, s0, s1)), fy: 0.45, dark: 0.62 });
  const cx = 1330, cy = 640, R = 330, A0 = Math.PI * 0.80, A1 = Math.PI * 2.20;
  const v = ease.inOut(prog(t, at(101, 0.0), at(101, 1.2))) * 0.24 + ease.inOut(prog(t, at(102, 0.0), at(103, 1.0))) * 0.3 + ease.inOut(prog(t, at(105, 0.1), at(106, 1.6))) * 0.36 + 0.06 + 0.006 * Math.sin(t * 19) + 0.004 * Math.sin(t * 31);
  const Z = [[0, 0.38, COLOR.yellow, at(100, 0)], [0.38, 0.66, COLOR.paper, at(102, 0)], [0.66, 1, COLOR.fire, at(105, 0)]];
  const cur = t < at(102, -0.1) ? 0 : t < at(105, -0.1) ? 1 : 2, ap = ease.out(prog(t, s0 + 0.4, s0 + 1.1));
  ctx.save(); ctx.globalAlpha = ap; ctx.lineCap = 'butt';
  Z.forEach(([a, b, col, t0], i) => { const on = i === cur && t > t0 ? 1 : 0; ctx.strokeStyle = col; ctx.globalAlpha = ap * (on ? 1 : 0.28); ctx.lineWidth = on ? 44 : 26; ctx.beginPath(); ctx.arc(cx, cy, R, lerp(A0, A1, a) + 0.012, lerp(A0, A1, b) - 0.012); ctx.stroke(); });
  ctx.globalAlpha = ap; ctx.strokeStyle = 'rgba(232,233,230,0.7)'; ctx.lineWidth = 3;
  for (let i = 0; i <= 18; i++) { const a = lerp(A0, A1, i / 18), l = i % 2 ? 16 : 30; ctx.beginPath(); ctx.moveTo(cx + (R - 40) * Math.cos(a), cy + (R - 40) * Math.sin(a)); ctx.lineTo(cx + (R - 40 - l) * Math.cos(a), cy + (R - 40 - l) * Math.sin(a)); ctx.stroke(); }
  const an = lerp(A0, A1, clamp(v)); ctx.strokeStyle = COLOR.red; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 46 * Math.cos(an), cy - 46 * Math.sin(an)); ctx.lineTo(cx + (R - 34) * Math.cos(an), cy + (R - 34) * Math.sin(an)); ctx.stroke(); ctx.fillStyle = COLOR.paper; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.fill(); ctx.restore();
  label(ctx, ['VOLUMEX', 'TRANSICIÓN', 'TURBO KKK'][cur], cx, cy + 210, Z[cur][2], prog(t, Z[cur][3], Z[cur][3] + 0.5), { size: 40, spacing: 8, weight: 900, align: 'center' });
  tag(t, 'EL COMPORTAMIENTO DEL COCHE', M, 330, s0 + 0.3);
  lines(t, ['Esa dualidad'], M, 440, 0, 100, at(99, 0.6), { maxW: 700, exit: [at(100, -0.3), at(100, 0)] });
  const block = (h, l1, l2, a, b) => { lines(t, [h], M, 440, 0, 104, a, { maxW: 760, exit: b ? [b - 0.35, b - 0.05] : null }); [l1, l2].forEach((s, i) => { ctx.save(); if (b) ctx.globalAlpha = 1 - prog(t, b - 0.35, b - 0.05); label(ctx, s, M, 540 + i * 58, DIM, prog(t, a + 0.7 + i * 0.2, a + 1.2 + i * 0.2), { size: 42, spacing: 0, weight: 600 }); ctx.restore(); }); };
  block('Abajo', 'Empuje inmediato', 'en las curvas lentas', at(100, 0), at(102, 0));
  block('Zona media', 'Manos firmes y sensibilidad', 'en el pedal derecho', at(102, 0), at(105, 0));
  block('Arriba', 'Otra dimensión', 'de aceleración', at(105, 0), null);
}
const sBiasion = kPilot({ img: 'biasion', tag: 'UN JOVEN ITALIANO', title: ['Miki', 'Biasion'], tt: at(110, 0.0), fx: 0.2, fy: 0.4, w: 1080, notes: [['Primero, en la estructura privada Jolly Club', at(111, 1.6)], ['Luego, en el equipo oficial', at(111, 4.4)]] });
const sArgentina = kPhoto3({ img: 's4Tierra', tag: 'ARGENTINA · 1986', title: ['Primera victoria', 'mundialista'], tt: at(112, 0.5), size: 108, fy: 0.5, dark: 0.3 });

// Soltar el acelerador a mitad de la transición: el coche se descoloca.
function sEdge(t, s0, s1) {
  bg();
  const P = poly(catmull([[-120, 900], [300, 860], [700, 700], [1100, 620], [1500, 640], [2060, 800]], false, 14));
  const slip = ease.inOut(prog(t, at(116, 0.6), at(116, 1.3))), q = lerp(0.02, 0.62, ease.out(prog(t, s0 + 0.2, at(116, 0.4)))) + 0.10 * prog(t, at(116, 0.4), at(116, 2.9));
  ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.11)'; ctx.lineWidth = 230; trace(ctx, P, 1); ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([20, 18]); trace(ctx, P, 1); ctx.restore();
  const [x, y, a] = pointAt(P, q), dy = slip * 66, rot = a - slip * 0.62 + Math.sin(t * 9) * 0.02 * slip;
  if (slip > 0) { ctx.save(); ctx.strokeStyle = 'rgba(215,38,45,0.7)'; ctx.lineWidth = 9; for (const o of [-26, 26]) { ctx.beginPath(); for (let i = 0; i <= 24; i++) { const u = lerp(0.60, q, i / 24), [px, py] = pointAt(P, u), k = clamp((u - 0.60) / Math.max(0.001, q - 0.60)); const yy = py + o + dy * k ** 1.6; i ? ctx.lineTo(px, yy) : ctx.moveTo(px, yy); } ctx.stroke(); } ctx.restore(); }
  topCar(x, y + dy, rot, 0.6, 1, t);
  tag(t, 'BIASION Y ALÉN COINCIDÍAN', M, 150, s0 + 0.2);
  lines(t, ['No perdonaba', 'una distracción'], M, 250, 92, 86, at(114, 0.2), { maxW: 1100, exit: [at(115, 2.4), at(115, 2.8)] });
  lines(t, ['Soltar el acelerador', 'en plena transición'], M, 250, 92, 86, at(115, 3.0), { maxW: 1200, exit: [at(116, 0.2), at(116, 0.5)] });
  lines(t, ['Cuestión de milésimas'], M, 250, 0, 86, at(116, 1.4), { maxW: 1200, color: COLOR.red });
}
const sLimit = kPhoto3({ img: 's4Salto', tag: 'MÁS RÁPIDO QUE EL OJO HUMANO', title: ['El detonante del final', 'del Grupo B'], tt: at(117, 4.4), size: 104, dark: 0.5, gray: true, zoom: [1.05, 1.14] });

// Córcega: solo los nombres.
function sCorsica(t, s0, s1) {
  ctx.fillStyle = '#060708'; ctx.fillRect(-10, -10, W + 20, H + 20);
  const o = 1 - ease.inOut(prog(t, s1 - 0.7, s1));
  ctx.save(); ctx.globalAlpha = o;
  label(ctx, 'RALLY DE CÓRCEGA · MAYO DE 1986', W / 2, 390, DIM, prog(t, at(118, 0.3), at(118, 1.5)), { size: 28, spacing: 9, weight: 600, align: 'center' });
  for (const [s, y, t0] of [['Henri Toivonen', 540, at(120, 0.0)], ['Sergio Cresto', 660, at(120, 1.0)]]) { ctx.save(); ctx.globalAlpha = o * ease.inOut(prog(t, t0, t0 + 1.2)); ctx.fillStyle = COLOR.paper; ctx.font = FONT.display(500, 92); ctx.textAlign = 'center'; ctx.fillText(s, W / 2, y); ctx.restore(); }
  ctx.restore();
}
const sBan = kType({ tag: 'HORAS DESPUÉS, LA FIA ANUNCIÓ', tagT: at(121, 0.2), title: ['La prohibición definitiva', 'del Grupo B'], tt: at(122, 1.0), size: 128, label: 'Al término de aquella temporada', labelT: at(122, 3.2), stripes: true });
function sDuel(t, s0, s1) {
  photo3D('s4Gravilla', t, s0, s1, { yaw: [-0.05, 0.04], zoom: [1.14, 1.04], dark: 0.42 }); scrimB(720, 0.95);
  tag(t, 'HASTA EL ÚLTIMO RALLY', M, 700, s0 + 0.2);
  const ex = [at(125, -0.4), at(125, 0)];
  lines(t, ['Alén contra Kankkunen'], M, 820, 0, 104, at(124, 0.4), { maxW: 1500, exit: ex });
  ctx.save(); ctx.globalAlpha = 1 - prog(t, ...ex); label(ctx, 'Con un giro de guion en los despachos', M, 900, DIM, prog(t, at(124, 5.0), at(124, 5.5)), { size: 42, spacing: 0, weight: 600 }); ctx.restore();
  lines(t, ['Capaz de ganar', 'en cualquier superficie'], M, 820, 108, 104, at(127, 0.0), { maxW: 1500 });
}

// --- Talón de Aquiles: el conjunto se despieza. -------------------------------------------------------------------
const sExplode = k3D({
  state: (t, s0) => { const e = ease.inOut(prog(t, at(128, 1.0), at(129, 1.6))) * (1 - ease.inOut(prog(t, at(132, 3.4), at(133, 0.2)))), leak = ease.inOut(prog(t, at(131, 0.9), at(131, 1.5)));
    return { crank: integ(t, s0, () => 0.5 * RPS), tb: integ(t, s0, () => 1.2 * RPS), explode: e * 1.15, clutch: 1, heat: 0.25, ap: 2, vis: { stand: false }, hl: { hose: leak * (1.4 + 0.8 * Math.sin(t * 5)) * (1 - prog(t, at(132, 0), at(132, 0.6))) } }; },
  cam: (t, s0, s1) => orbit([8, 6, 4], lerp(0.95, 0.25, ease.inOut(span(t, s0, s1))), lerp(0.3, 0.42, ease.inOut(span(t, s0, s1))), lerp(225, 330, ease.inOut(prog(t, at(128, 1), at(129, 1.6)))) - 70 * ease.inOut(prog(t, at(132, 3.2), at(133, 0.4))), 30),
  over: (t, s0) => {
    tag(t, 'SU TALÓN DE AQUILES', M, 150, s0 + 0.2);
    lines(t, ['La complejidad'], M, 246, 0, 84, s0 + 0.5, { maxW: 900 });
    panel(M - 34, 676, 500, 292, prog(t, at(129, 0), at(129, 0.5)));
    [['Más piezas móviles', at(129, 0.1)], ['Más acoplamientos', at(130, 0.0)], ['Más tuberías', at(131, 0.0)], ['Más puntos de fuga', at(131, 1.0)]].forEach(([s, t0], i) => { const p = prog(t, t0, t0 + 0.4); label(ctx, s, M + 28, 740 + i * 62, i === 3 ? COLOR.yellow : COLOR.paper, p, { size: 42, spacing: 0, weight: 700 }); ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = COLOR.yellow; ctx.fillRect(M, 712 + i * 62, 6, 36); ctx.restore(); });
    label(ctx, 'MAYOR MASA Y VOLUMEN', W - M, 960, COLOR.paper, prog(t, at(131, 2.6), at(131, 3.1)), { size: 30, spacing: 7, weight: 800, align: 'right' });
  },
});
// --- Cierre técnico: todo en marcha. -----------------------------------------------------------------------------
const sFinal = k3D({
  state: (t, s0) => ({ crank: integ(t, s0, () => 1.5 * RPS), tb: integ(t, s0, () => 6 * RPS), clutch: 1, heat: 0.85, ap: 3, xray: ease.inOut(prog(t, at(134, 0.2), at(134, 1.8))), flows: circuit(t, { amt: prog(t, at(134, 0.8), at(134, 2.0)), speed: 0.55 }) }),
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [8, 4, 4], 0.25, 0.42, 260, 30), ok(at(135, 0), [-6, 0, 16], -0.1, 0.36, 165, 30), ok(at(136, 2.6), [30, 0, 0], 0.9, 0.36, 165, 30), ok(s1 + 0.4, [8, 4, 4], 1.15, 0.34, 235, 30)]),
  over: (t, s0) => {
    tag(t, 'EL TWINCHARGER DEMOSTRÓ', M, 150, at(134, 0.2));
    lines(t, ['La ingeniería puede', 'resolver el retardo'], M, 246, 82, 76, at(136, 0.0), { maxW: 1000 });
    tag3(t, [-18, VX.cy - 4, VX.cz + 4], -60, 200, 'MECÁNICA DIRECTA', at(136, 3.0), COLOR.yellow);
    tag3(t, [TB.x, TB.y - 5, TB.zt], 110, 190, 'ENERGÍA DE ESCAPE', at(136, 4.3), COLOR.fire);
  },
});

function sChannel(t, s0, s1) {
  bg();
  const lg = A.logo, a = ease.out(prog(t, at(139, -0.6), at(139, 0.1))), w = 520, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a; zoomAbout(lerp(1.04, 1.0, ease.outExpo(prog(t, at(139, -0.6), at(139, 2))))); ctx.drawImage(lg, W / 2 - w / 2, 330 - h / 2, w, h); ctx.restore();
  pill(t, 'Suscríbete', W / 2, 600, at(139, 0.0), { press: at(139, 0.55), size: 38 });
  revealText(ctx, '¿Qué otro sistema de competición quieres ver', W / 2, 760, FONT.display(700, 52), COLOR.paper, prog(t, at(140, 1.4), at(140, 2.1)), { align: 'center', stagger: 0.01 });
  revealText(ctx, 'desmontado pieza a pieza?', W / 2, 830, FONT.display(700, 52), COLOR.paper, prog(t, at(140, 3.4), at(140, 4.1)), { align: 'center', stagger: 0.01 });
  label(ctx, 'Nos vemos en el próximo tramo', W / 2, 930, DIM, prog(t, at(141, 0), at(141, 0.6)), { size: 30, spacing: 2, weight: 600, align: 'center' });
}
