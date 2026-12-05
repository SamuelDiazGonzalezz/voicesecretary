// ---------------------------------------------------------------------------
// Lancia Rally 037 dibujado en código. Medidas en mm (x hacia delante desde el eje trasero, y desde el suelo),
// calcadas de la foto de perfil del cliente (batalla 2.440 mm, voladizo delantero largo, cola corta con alerón de pato,
// aleta trasera ancha, parabrisas muy tumbado que llega casi al eje delantero).
const WB = 2440, TR = 305;
const MARTINI = { red: '#D52B1E', navy: '#13305F', blue: '#4AA3DC', white: '#EEEDE8' };
// o = { cx, gy, s }: x = 0 (eje trasero) en cx, suelo en gy, s px por mm.
const camAt = (x, y, sx, sy, s) => ({ cx: sx - x * s, gy: sy + y * s, s });
const tX = (o, x) => o.cx + x * o.s, tY = (o, y) => o.gy - y * o.s;
function mmPath(o, pts, close = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(tX(o, x), tY(o, y)) : ctx.moveTo(tX(o, x), tY(o, y))));
  if (close) ctx.closePath();
}
const smooth = (pts, steps = 6) => catmull(pts, false, steps);
function arcPts(cx, cy, r, a0, a1, n = 18) { const out = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return out; }

const ARCH_F = { x: WB, y: 315, r: 352 }, ARCH_R = { x: 0, y: 315, r: 358 };
const archSpan = (A, yb) => { const d = Math.sqrt(A.r * A.r - (A.y - yb) ** 2); return [A.x - d, A.x + d]; };
// Contorno lateral (de la cola por arriba hasta el morro y vuelta por abajo con los pasos de rueda).
const L_TOP = smooth([[-446, 725], [-452, 520], [-445, 320], [-418, 190], [-280, 132]].reverse().concat([]), 4);
const L_UPPER = [
  [-280, 132], [-418, 190], [-445, 320], [-452, 520], [-446, 725],
  [-500, 1000], [-486, 1014], [-200, 968], [100, 912], [150, 898],
  ...smooth([[150, 898], [330, 930], [567, 1022], [700, 1104], [820, 1152], [1000, 1172], [1400, 1166], [1543, 1140]], 5),
  ...smooth([[1543, 1140], [1700, 1080], [2000, 975], [2406, 812]], 4),
  ...smooth([[2406, 812], [2700, 770], [2928, 728], [3200, 688], [3370, 646], [3440, 604], [3466, 520]], 5),
  [3470, 330], [3478, 232], [3502, 142], [3484, 124], [3050, 122],
];
const L037 = (() => {
  const [f0, f1] = archSpan(ARCH_F, 122), [r0, r1] = archSpan(ARCH_R, 120);
  const af = arcPts(ARCH_F.x, ARCH_F.y, ARCH_F.r, Math.atan2(122 - ARCH_F.y, f1 - ARCH_F.x), Math.PI - Math.atan2(122 - ARCH_F.y, ARCH_F.x - f0) + 0 , 24);
  // Arco: de delante (ángulo ~ -33°) por arriba (90°) hasta detrás (~213°).
  const fa = arcPts(ARCH_F.x, ARCH_F.y, ARCH_F.r, Math.atan2(122 - ARCH_F.y, f1 - ARCH_F.x), Math.PI - Math.atan2(122 - ARCH_F.y, f1 - ARCH_F.x), 26);
  const ra = arcPts(ARCH_R.x, ARCH_R.y, ARCH_R.r, Math.atan2(120 - ARCH_R.y, r1 - ARCH_R.x), Math.PI - Math.atan2(120 - ARCH_R.y, r1 - ARCH_R.x), 26);
  void af;
  return [...L_UPPER, [f1, 122], ...fa, [f0, 120], [r1, 120], ...ra, [r0, 120], [-280, 132]];
})();
const L_GLASS_Q = [[-30, 790], [560, 992], [690, 1070], [700, 780]];
const L_GLASS_D = [[712, 782], [785, 1072], [940, 1114], [1400, 1100], [1470, 1074], [1800, 790]];
// Parabrisas envolvente visto de perfil (cristal oscuro entre el pilar A y la línea del techo).
const L_WS = [[1560, 1124], [2380, 816], [2310, 800], [1850, 800], [1530, 1092]];
const L_SPOILER = [[-446, 725], [-500, 1000], [-486, 1014], [-200, 968], [100, 912], [150, 898], [-160, 870], [-400, 760]];

// Bandas Martini (de arriba abajo), con caída hacia el morro.
const STRIPE_M = [[MARTINI.red, 708, 748], [MARTINI.navy, 684, 702], [MARTINI.blue, 656, 680], [MARTINI.navy, 638, 650]];
function stripeY(x, y) { return y - Math.max(0, x - 2250) * 0.13 + Math.max(0, -x - 200) * 0.0; }

function drawRim(cx, cy, r, rot, a = 1, col = '#C5C9CE', spokes = 0) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = '#16181B'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2A2D31'; ctx.beginPath(); ctx.arc(0, 0, r * 0.93, 0, Math.PI * 2); ctx.fill();
  const rr0 = r * 0.66;
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, rr0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8E9399'; ctx.beginPath(); ctx.arc(0, 0, rr0 * 0.94, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, rr0 * 0.88, 0, Math.PI * 2); ctx.fill();
  if (spokes) { ctx.fillStyle = '#1C1E22'; for (let i = 0; i < spokes; i++) { ctx.save(); ctx.rotate((i / spokes) * Math.PI * 2); ctx.beginPath(); ctx.moveTo(rr0 * 0.36, -rr0 * 0.07); ctx.lineTo(rr0 * 0.8, -rr0 * 0.17); ctx.lineTo(rr0 * 0.8, rr0 * 0.17); ctx.lineTo(rr0 * 0.36, rr0 * 0.07); ctx.closePath(); ctx.fill(); ctx.restore(); } }
  // Llanta de agujeros (doce perforaciones en corona, como las del 037).
  ctx.fillStyle = '#1C1E22';
  if (!spokes) for (let i = 0; i < 12; i++) { const a2 = (i / 12) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a2) * rr0 * 0.62, Math.sin(a2) * rr0 * 0.62, rr0 * 0.12, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#6E7379'; ctx.beginPath(); ctx.arc(0, 0, rr0 * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2A2D31'; for (let i = 0; i < 5; i++) { const a2 = (i / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a2) * rr0 * 0.18, Math.sin(a2) * rr0 * 0.18, rr0 * 0.035, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// Ruedas en el lado: devuelve posiciones de pantalla.
function wheelsMM(o, { rot = 0, travelF = 0, travelR = 0, a = 1, wire = false, R = TR } = {}) {
  const out = [];
  for (const [x, tr] of [[0, travelR], [WB, travelF]]) {
    const X = tX(o, x), Y = tY(o, R + tr), r = R * o.s;
    if (wire) {
      ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(X, Y, r * 0.66, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else drawRim(X, Y, r, rot, a);
    out.push([X, Y, r]);
  }
  return out;
}

// Coche completo. mode: 'solid' | 'xray' | 'wire' | 'ghost'. livery: 'martini' | 'red' | 'white'.
function drawL037(t, o, opt = {}) {
  const { mode = 'solid', livery = 'martini', draw = 1, rot = 0, internals = null, travelF = 0, travelR = 0, shadow = 1, wheelsA = 1, vents = 1, lift = 0, explode = null } = opt;
  const c = ctx;
  const s = o.s;
  // Sombra de contacto.
  if (shadow > 0 && mode !== 'wire') {
    c.save(); c.globalAlpha *= 0.55 * shadow;
    const g = c.createLinearGradient(0, o.gy - 6, 0, o.gy + 26);
    g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(tX(o, -520), o.gy - 6, (4100) * s, 32); c.restore();
  }
  if (mode === 'wire') {
    c.save(); c.strokeStyle = opt.color ?? COLOR.paper; c.lineWidth = opt.lw ?? 2.6; c.lineJoin = 'round'; c.lineCap = 'round';
    const P = poly(L037.map(([x, y]) => [tX(o, x), tY(o, y)]));
    trace(c, P, draw);
    c.globalAlpha *= 0.55 * clamp(draw * 2 - 1);
    c.lineWidth = 1.8;
    mmPath(o, L_GLASS_D); c.stroke(); mmPath(o, L_GLASS_Q); c.stroke();
    mmPath(o, [[935, 1114], [935, 140]], false); c.stroke();
    mmPath(o, [[1805, 788], [1830, 150]], false); c.stroke(); mmPath(o, L_WS); c.stroke();
    c.restore();
    if (internals) internals();
    wheelsMM(o, { rot, travelF, travelR, a: clamp(draw * 2 - 1) * wheelsA, wire: true });
    return;
  }
  const bodyA = mode === 'xray' ? (opt.bodyA ?? 0.18) : mode === 'ghost' ? 0.08 : 1;
  // Ruedas detrás de la carrocería (los pasos de rueda las recortan).
  if (mode === 'solid') wheelsMM(o, { rot, travelF, travelR, a: wheelsA });
  if (internals && mode !== 'solid') internals();
  c.save();
  c.translate(0, -lift * s);
  const paint = livery === 'red' ? '#B8231C' : MARTINI.white;
  c.globalAlpha *= bodyA;
  mmPath(o, L037); c.fillStyle = paint; c.fill();
  if (mode === 'solid') {
    // Volumen: luz cenital y sombra en el bajo.
    c.save(); mmPath(o, L037); c.clip();
    const g = c.createLinearGradient(0, tY(o, 1170), 0, tY(o, 120));
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(0.62, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.32)');
    c.fillStyle = g; c.fillRect(tX(o, -600), tY(o, 1200), 4300 * s, 1200 * s);
    if (livery === 'martini') {
      for (const [col, y0, y1] of STRIPE_M) {
        c.beginPath();
        for (let x = -520; x <= 3520; x += 40) c.lineTo(tX(o, x), tY(o, stripeY(x, y1)));
        for (let x = 3520; x >= -520; x -= 40) c.lineTo(tX(o, x), tY(o, stripeY(x, y0)));
        c.closePath(); c.fillStyle = col; c.fill();
      }
      // Bandas en el alerón.
      mmPath(o, [[-488, 968], [-120, 930], [-120, 906], [-482, 940]]); c.fillStyle = MARTINI.red; c.fill();
      mmPath(o, [[-478, 928], [-120, 896], [-120, 884], [-475, 914]]); c.fillStyle = MARTINI.navy; c.fill();
      mmPath(o, [[-474, 908], [-120, 878], [-120, 866], [-471, 894]]); c.fillStyle = MARTINI.blue; c.fill();
    }
    // Línea del capó trasero y juntas.
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = Math.max(1, 2.4 * s / 0.4);
    mmPath(o, [[935, 1114], [930, 560], [900, 150]], false); c.stroke();
    mmPath(o, [[1805, 792], [1830, 560], [1880, 140]], false); c.stroke();
    mmPath(o, [[2406, 812], [2380, 560], [2300, 140]], false); c.globalAlpha *= 0.6; c.stroke(); c.globalAlpha /= 0.6;
    mmPath(o, [[640, 1020], [610, 560], [560, 150]], false); c.globalAlpha *= 0.6; c.stroke(); c.globalAlpha /= 0.6;
    c.restore();
  }
  // Cristales.
  c.fillStyle = mode === 'solid' ? '#121417' : 'rgba(18,20,23,0.6)';
  mmPath(o, L_GLASS_Q); c.fill(); mmPath(o, L_GLASS_D); c.fill(); mmPath(o, L_WS); c.fill();
  if (mode === 'solid') {
    c.save(); mmPath(o, L_GLASS_D); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.07)';
    mmPath(o, [[1000, 1120], [1300, 1120], [1000, 780], [700, 780]]); c.fill();
    c.restore();
    c.fillStyle = paint; mmPath(o, [[925, 1116], [948, 1116], [948, 782], [925, 782]]); c.fill();
    // Retrovisor, faro, rejilla, pilotos, rejillas del capó.
    c.fillStyle = '#16181B';
    mmPath(o, smooth([[1600, 870], [1640, 905], [1760, 905], [1770, 860], [1700, 845], [1600, 870]], 3)); c.fill();
    mmPath(o, [[3440, 560], [3466, 520], [3470, 340], [3440, 330]]); c.fill();
    c.fillStyle = '#C0392B'; mmPath(o, [[-450, 560], [-436, 650], [-440, 690], [-452, 600]]); c.fill();
    c.fillStyle = '#E8B23A'; mmPath(o, [[3320, 520], [3420, 520], [3425, 548], [3320, 548]]); c.fill();
    if (vents > 0) { c.fillStyle = 'rgba(18,20,23,0.85)'; for (let i = 0; i < 4; i++) { const x = 2600 + i * 70; mmPath(o, [[x, 776 - i * 10], [x + 46, 770 - i * 10], [x + 46, 762 - i * 10], [x, 768 - i * 10]]); c.fill(); } }
    // Escapes y difusor.
    c.fillStyle = '#2B2E33'; mmPath(o, [[-430, 165], [-470, 165], [-470, 200], [-430, 200]]); c.fill();
    // Contorno fino para separar del fondo.
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1.5; mmPath(o, L037); c.stroke();
  } else {
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(232,233,230,0.85)'; c.lineWidth = 2.2; mmPath(o, L037); c.stroke();
    c.globalAlpha = 0.45; mmPath(o, L_GLASS_D); c.stroke(); mmPath(o, L_GLASS_Q); c.stroke();
  }
  c.restore();
  if (mode !== 'solid') wheelsMM(o, { rot, travelF, travelR, a: wheelsA * 0.8, wire: true });
}

// ---------------------------------------------------------------------------
// Lancia Beta Montecarlo de calle (perfil calcado de la foto del cliente; batalla 2.300 mm). Mismo origen y escala.
const MC_WB = 2300, MC_R = 268;
const MC_ARF = { x: MC_WB, y: 270, r: 322 }, MC_ARR = { x: 0, y: 270, r: 312 };
const MC_BODY = (() => {
  const top = [
    [-460, 250], [-572, 380], [-586, 488], [-572, 767],
    ...smooth([[-572, 767], [-300, 865], [100, 990], [460, 1080], [700, 1110], [907, 1116], [1214, 1096]], 5),
    ...smooth([[1214, 1096], [1500, 940], [1744, 795], [2302, 767], [2700, 715], [2943, 672], [3050, 640]], 5),
    [3058, 520], [3055, 300], [2980, 240],
  ];
  const f = archSpan(MC_ARF, 230), r = archSpan(MC_ARR, 222);
  const fa = arcPts(MC_ARF.x, MC_ARF.y, MC_ARF.r, Math.atan2(230 - MC_ARF.y, f[1] - MC_ARF.x), Math.PI - Math.atan2(230 - MC_ARF.y, f[1] - MC_ARF.x), 24);
  const ra = arcPts(MC_ARR.x, MC_ARR.y, MC_ARR.r, Math.atan2(222 - MC_ARR.y, r[1] - MC_ARR.x), Math.PI - Math.atan2(222 - MC_ARR.y, r[1] - MC_ARR.x), 24);
  return [...top, [f[1], 230], ...fa, [f[0], 226], [r[1], 222], ...ra, [r[0], 222], [-460, 250]];
})();
const MC_GLASS = [[470, 800], [560, 1072], [700, 1100], [907, 1104], [1200, 1086], [1700, 805]];
// Célula central: lo que Lancia conservó (entre el mamparo trasero y el delantero).
const CELL_X0 = 470, CELL_X1 = 1760;
function drawMontecarlo(t, o, { cut = 0, sep = 0, fall = 0, a = 1, rot = 0, cellHi = 0 } = {}) {
  const c = ctx, s = o.s;
  c.save(); c.globalAlpha *= a;
  const pieces = [
    { x0: -900, x1: CELL_X0, dx: -sep, dy: -fall, rot: -0.12 * fall / 600 },
    { x0: CELL_X0, x1: CELL_X1, dx: 0, dy: 0, rot: 0 },
    { x0: CELL_X1, x1: 3300, dx: sep, dy: -fall, rot: 0.12 * fall / 600 },
  ];
  // Ruedas: solo mientras la carrocería está entera.
  const wa = 1 - clamp(sep / 200);
  if (wa > 0) for (const x of [0, MC_WB]) drawRim(tX(o, x), tY(o, MC_R), MC_R * s, rot, wa, '#C5C9CE', 8);
  for (const P of pieces) {
    const pa = P.x0 === CELL_X0 ? 1 : 1 - clamp(fall / 700);
    if (pa <= 0) continue;
    c.save(); c.globalAlpha *= pa;
    const pivX = tX(o, (P.x0 + P.x1) / 2), pivY = tY(o, 500);
    c.translate(P.dx * s, -P.dy * s); c.translate(pivX, pivY); c.rotate(P.rot); c.translate(-pivX, -pivY);
    c.beginPath(); c.rect(tX(o, P.x0), 0, (P.x1 - P.x0) * s, H * 2); c.clip();
    mmPath(o, MC_BODY);
    c.fillStyle = '#B8231C'; c.fill();
    const g = c.createLinearGradient(0, tY(o, 1120), 0, tY(o, 220));
    g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
    c.fillStyle = g; c.fill();
    if (P.x0 === CELL_X0 && cellHi > 0) { c.fillStyle = `rgba(233,168,37,${0.35 * cellHi})`; c.fill(); }
    c.fillStyle = '#121417'; mmPath(o, MC_GLASS); c.fill();
    c.fillStyle = '#B8231C'; mmPath(o, [[770, 1104], [792, 1104], [792, 800], [770, 800]]); c.fill();
    // Banda negra inferior y paragolpes negros, como en la foto.
    c.fillStyle = '#17191C';
    mmPath(o, [[-586, 488], [-560, 300], [-460, 250], [-300, 250], [-300, 330], [-586, 380]]); c.fill();
    mmPath(o, [[3058, 520], [3055, 300], [2980, 240], [2800, 240], [2800, 330], [3056, 420]]); c.fill();
    mmPath(o, [[340, 445], [1960, 445], [1960, 390], [340, 390]]); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.5; mmPath(o, MC_BODY); c.stroke();
    mmPath(o, [[1720, 800], [1700, 300]], false); c.stroke(); mmPath(o, [[470, 1070], [450, 300]], false); c.stroke();
    c.restore();
  }
  // Líneas de corte.
  if (cut > 0) {
    for (const x of [CELL_X0, CELL_X1]) {
      c.save(); c.strokeStyle = COLOR.yellow; c.lineWidth = 3; c.setLineDash([14, 10]);
      c.lineDashOffset = -t * 40;
      const y0 = tY(o, 1250), y1 = tY(o, 80);
      c.beginPath(); c.moveTo(tX(o, x), y0); c.lineTo(tX(o, x), lerp(y0, y1, ease.inOut(cut))); c.stroke(); c.restore();
    }
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Subchasis tubulares (vista lateral, mm). Cada tubo: [x0, y0, x1, y1]. Orden = orden de soldadura.
const FRAME_R = [
  [640, 170, 640, 720], [640, 720, 220, 770], [220, 770, -220, 720], [-220, 720, -430, 640], [-430, 640, -430, 210],
  [-430, 210, -150, 170], [-150, 170, 250, 160], [250, 160, 640, 170],
  [640, 170, 220, 770], [250, 160, 220, 770], [250, 160, -220, 720], [-150, 170, -220, 720], [-150, 170, -430, 640],
  [60, 770, 60, 330], [-60, 760, -60, 330], [640, 450, -430, 430],
];
const FRAME_F = [
  [2110, 170, 2110, 720], [2110, 720, 2600, 700], [2600, 700, 3000, 620], [3000, 620, 3330, 540], [3330, 540, 3330, 200],
  [3330, 200, 3000, 170], [3000, 170, 2600, 160], [2600, 160, 2110, 170],
  [2110, 170, 2600, 700], [2600, 160, 2600, 700], [2600, 160, 3000, 620], [3000, 170, 3000, 620], [3000, 170, 3330, 540],
  [2440, 700, 2440, 330], [2110, 450, 3330, 400],
];
const CAGE = [[700, 150, 760, 1060], [760, 1060, 1500, 1090], [1500, 1090, 2080, 760], [700, 150, 1500, 1090], [960, 150, 960, 1090], [2080, 760, 2080, 150]];
function drawTubes(o, list, p, { color = COLOR.paper, lw = 4, weld = 0, t = 0, a = 1, steel = false } = {}) {
  const c = ctx, n = list.length;
  c.save(); c.globalAlpha *= a; c.lineCap = 'round';
  list.forEach(([x0, y0, x1, y1], i) => {
    const k = ease.inOut(clamp(p * n - i * 0.85));
    if (k <= 0) return;
    const X0 = tX(o, x0), Y0 = tY(o, y0), X1 = lerp(X0, tX(o, x1), k), Y1 = lerp(Y0, tY(o, y1), k);
    if (steel) {
      c.strokeStyle = '#2A2D31'; c.lineWidth = lw + 3; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke();
      c.strokeStyle = '#A9AEB4'; c.lineWidth = lw; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = lw * 0.3; c.beginPath(); c.moveTo(X0, Y0 - lw * 0.2); c.lineTo(X1, Y1 - lw * 0.2); c.stroke();
    } else { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke(); }
    // Punto de soldadura: destello amarillo al cerrar el tubo, que se enfría a rojo.
    if (weld > 0 && k >= 1) {
      const born = (i + 1) / (n) ;
      const age = clamp((p - born) * n * 0.9);
      if (age < 1) {
        c.save(); c.globalAlpha *= (1 - age) * weld;
        c.fillStyle = age < 0.35 ? '#F6E6B0' : COLOR.fire;
        c.beginPath(); c.arc(tX(o, x1), tY(o, y1), (6 + 10 * (1 - age)) , 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
  });
  c.restore();
}
// Nudos (uniones) de un bastidor.
function drawNodes(o, list, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = COLOR.paper;
  const seen = new Set();
  for (const [x0, y0, x1, y1] of list) for (const [x, y] of [[x0, y0], [x1, y1]]) {
    const k = `${x},${y}`; if (seen.has(k)) continue; seen.add(k);
    ctx.beginPath(); ctx.arc(tX(o, x), tY(o, y), 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Motor longitudinal en el centro (vista lateral, mm), caja ZF detrás del eje y compresor Volumex.
function drawEngineSide(t, o, { a = 1, hot = 0, volumex = 1, gearbox = 1, empty = 0, hl = null, belt = 0 } = {}) {
  const c = ctx;
  c.save(); c.globalAlpha *= a; c.lineJoin = 'round';
  const box = (pts, fill, stroke = COLOR.paper, lw = 2) => { mmPath(o, pts); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };
  const sel = (k) => (hl && hl !== k ? 0.35 : 1);
  // Bloque (o bloque vacío: solo contorno discontinuo).
  c.save(); c.globalAlpha *= sel('engine');
  if (empty > 0) {
    c.save(); c.setLineDash([10, 8]); box([[80, 200], [600, 200], [600, 520], [80, 520]], null, COLOR.paper, 2); c.restore();
    c.globalAlpha *= 1 - empty;
  }
  box([[80, 200], [600, 200], [600, 520], [80, 520]], hot > 0 ? heatCol(hot * 0.8, 0.85) : '#3A3D42');
  box([[60, 520], [620, 520], [620, 640], [60, 640]], '#4A4E54');
  for (let i = 0; i < 4; i++) { const x = 140 + i * 120; box([[x, 548], [x + 70, 548], [x + 70, 612], [x, 612]], '#2A2D31', 'rgba(232,233,230,0.4)', 1.5); }
  box([[110, 150], [570, 150], [560, 200], [120, 200]], '#2A2D31');
  c.restore();
  // Compresor Volumex al costado, con su correa desde el cigüeñal.
  if (volumex > 0) {
    c.save(); c.globalAlpha *= volumex * sel('volumex');
    box([[160, 650], [470, 650], [470, 760], [160, 760]], '#6A6E74');
    for (let i = 0; i < 6; i++) { mmPath(o, [[180 + i * 48, 660], [180 + i * 48, 750]], false); c.strokeStyle = 'rgba(11,12,14,0.5)'; c.lineWidth = 2; c.stroke(); }
    // Polea y correa.
    const pr = 60 * o.s, cr = 70 * o.s;
    c.strokeStyle = COLOR.paper; c.lineWidth = 2;
    c.beginPath(); c.arc(tX(o, 620), tY(o, 705), pr, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(tX(o, 650), tY(o, 260), cr, 0, Math.PI * 2); c.stroke();
    if (belt > 0) {
      c.save(); c.strokeStyle = COLOR.yellow; c.lineWidth = 3; c.setLineDash([10, 8]); c.lineDashOffset = -t * 90 * belt;
      c.beginPath(); c.moveTo(tX(o, 620) + pr, tY(o, 705)); c.lineTo(tX(o, 650) + cr, tY(o, 260)); c.stroke();
      c.beginPath(); c.moveTo(tX(o, 620) - pr, tY(o, 705)); c.lineTo(tX(o, 650) - cr, tY(o, 260)); c.stroke();
      c.restore();
    }
    c.restore();
  }
  // Caja ZF detrás del eje trasero.
  if (gearbox > 0) {
    c.save(); c.globalAlpha *= gearbox * sel('gearbox');
    box([[-20, 200], [80, 230], [80, 470], [-20, 500]], '#4A4E54');
    box([[-430, 230], [-20, 210], [-20, 460], [-430, 420]], '#55595F');
    c.restore();
  }
  c.restore();
}

// Habitáculo (asiento) y radiador delantero para la radiografía.
function drawCabinSide(o, a = 1) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.fillStyle = '#2A2D31'; c.strokeStyle = 'rgba(232,233,230,0.5)'; c.lineWidth = 1.5;
  mmPath(o, smooth([[1000, 170], [1000, 420], [900, 900], [980, 960], [1080, 470], [1480, 430], [1500, 300], [1150, 170]], 4)); c.fill(); c.stroke();
  // Volante.
  c.beginPath(); c.ellipse(tX(o, 1620), tY(o, 760), 30 * o.s, 170 * o.s, -0.25, 0, Math.PI * 2); c.stroke();
  c.restore();
}

// ---------------------------------------------------------------------------
// Suspensión de doble triángulo vista de frente: rueda, mangueta, triángulos y amortiguador. travel en mm.
function drawWishbone(t, { cx, cy, s = 1, travel = 0, a = 1, labels = 0, arcs = 0 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.translate(cx, cy); c.scale(s, s);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const k = 1 / s;
  // Chasis (bastidor) a la izquierda: dos nudos fijos.
  const iU = [-420, -260], iL = [-460, 40];
  const L_U = 360, L_L = 470;
  // Ángulos de los brazos según el recorrido (aprox. paralelogramo: el upright sube).
  const dy = -travel;
  const aU = Math.asin(clamp((dy - 20) / L_U, -0.9, 0.9)), aL = Math.asin(clamp(dy / L_L, -0.9, 0.9));
  const oU = [iU[0] + Math.cos(aU) * L_U, iU[1] + Math.sin(aU) * L_U];
  const oL = [iL[0] + Math.cos(aL) * L_L, iL[1] + Math.sin(aL) * L_L];
  // Bastidor tubular.
  c.strokeStyle = '#A9AEB4'; c.lineWidth = 10 * k * s;
  c.beginPath(); c.moveTo(-520, -420); c.lineTo(-520, 140); c.moveTo(-520, -420); c.lineTo(iU[0], iU[1]); c.moveTo(-520, 140); c.lineTo(iL[0], iL[1]); c.moveTo(-520, -420); c.lineTo(iL[0], iL[1]); c.stroke();
  // Rueda + mangueta.
  const wx = (oU[0] + oL[0]) / 2 + 40, wy = (oU[1] + oL[1]) / 2 + 10;
  c.fillStyle = '#16181B'; rr(c, wx - 10, wy - 320, 230, 640, 60); c.fill();
  c.strokeStyle = 'rgba(232,233,230,0.6)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#8E9399'; rr(c, wx + 10, wy - 210, 120, 420, 20); c.fill();
  c.strokeStyle = COLOR.paper; c.lineWidth = 8;
  c.beginPath(); c.moveTo(oU[0], oU[1]); c.lineTo(oL[0], oL[1]); c.stroke();
  // Triángulos.
  c.strokeStyle = COLOR.yellow; c.lineWidth = 9;
  c.beginPath(); c.moveTo(iU[0], iU[1]); c.lineTo(oU[0], oU[1]); c.moveTo(iL[0], iL[1]); c.lineTo(oL[0], oL[1]); c.stroke();
  for (const p of [iU, iL, oU, oL]) { c.fillStyle = COLOR.ink; c.beginPath(); c.arc(p[0], p[1], 12, 0, Math.PI * 2); c.fill(); c.strokeStyle = COLOR.paper; c.lineWidth = 3; c.stroke(); }
  // Amortiguador del triángulo inferior al bastidor alto.
  const sb = [lerp(iL[0], oL[0], 0.72), lerp(iL[1], oL[1], 0.72)], st = [-360, -470];
  c.strokeStyle = COLOR.paper; c.lineWidth = 3; spring(st[0], st[1], sb[0], sb[1], 8, 22);
  c.strokeStyle = '#E9A825'; c.lineWidth = 14; c.beginPath(); c.moveTo(st[0], st[1]); c.lineTo(lerp(st[0], sb[0], 0.55), lerp(st[1], sb[1], 0.55)); c.stroke();
  // Arcos del recorrido (rastro de la mangueta).
  if (arcs > 0) {
    c.save(); c.globalAlpha *= arcs; c.strokeStyle = 'rgba(233,168,37,0.6)'; c.lineWidth = 2; c.setLineDash([8, 8]);
    c.beginPath(); c.arc(iL[0], iL[1], L_L, -0.55, 0.55); c.stroke(); c.restore();
  }
  c.restore();
  return { wheel: [cx + wx * s, cy + wy * s] };
}

// ---------------------------------------------------------------------------
// Plantas (vista superior). Unidades mm, x hacia delante desde el eje trasero, y lateral.
const P037 = (() => {
  const half = smooth([[3484, 0], [3478, 300], [3440, 560], [3360, 720], [3200, 820], [2900, 880], [2600, 915], [2440, 925], [2250, 915], [2080, 868], [1800, 845], [1200, 840], [720, 852], [450, 900], [200, 925], [0, 930], [-250, 920], [-400, 870], [-452, 700], [-458, 0]], 4);
  return [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])];
})();
const P037_GL = [[2380, 600], [2380, -600], [1530, -640], [760, -620], [140, -520], [140, 520], [760, 620], [1530, 640]];
const PQ = (() => {
  const half = smooth([[3530, 0], [3526, 500], [3490, 740], [3400, 820], [3000, 860], [2524, 870], [1800, 862], [800, 862], [0, 870], [-500, 860], [-820, 820], [-872, 640], [-880, 0]], 4);
  return [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])];
})();
const PQ_GL = [[2120, 640], [2120, -640], [1500, -680], [480, -680], [-300, -620], [-300, 620], [480, 680], [1500, 680]];
function planT(cx, cy, s, rot = 0) { return { cx, cy, s, rot }; }
function planPath(P, pts, close = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => { const X = P.cx + (x * Math.cos(P.rot) - y * Math.sin(P.rot)) * P.s, Y = P.cy - (x * Math.sin(P.rot) + y * Math.cos(P.rot)) * P.s; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
  if (close) ctx.closePath();
}
const planPt = (P, x, y) => [P.cx + (x * Math.cos(P.rot) - y * Math.sin(P.rot)) * P.s, P.cy - (x * Math.sin(P.rot) + y * Math.cos(P.rot)) * P.s];
// Planta de un coche: 'lancia' (motor central longitudinal, propulsión) o 'audi' (cinco cilindros delante, tracción total).
function drawPlanCar(t, P, { kind = 'lancia', a = 1, power = 0, engineRot = 0, livery = true, draw = 1, cg = 0, slip = 0, hl = 0, engineA = 1 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.lineJoin = 'round'; c.lineCap = 'round';
  const audi = kind === 'audi';
  const wb = audi ? 2524 : WB, tw = audi ? 730 : 760;
  const out = audi ? PQ : P037, gl = audi ? PQ_GL : P037_GL;
  // Ruedas.
  const wheels = [[0, tw], [0, -tw], [wb, tw], [wb, -tw]];
  const driven = (i) => audi || i < 2;
  wheels.forEach(([x, y], i) => {
    planPath(P, [[x - 300, y - 115], [x + 300, y - 115], [x + 300, y + 115], [x - 300, y + 115]]);
    c.fillStyle = '#16181B'; c.fill();
    const on = driven(i) ? ease.outExpo(clamp(power * 2.5 - i * 0.15)) : 0;
    if (on > 0) { c.save(); c.globalAlpha *= on; c.fillStyle = audi ? COLOR.blue : COLOR.red; c.fill(); c.restore(); }
    c.strokeStyle = 'rgba(232,233,230,0.7)'; c.lineWidth = 2; c.stroke();
  });
  // Carrocería.
  planPath(P, out);
  c.fillStyle = livery ? (audi ? '#D9D8D2' : MARTINI.white) : 'rgba(232,233,230,0.06)'; c.globalAlpha *= livery ? 0.96 : 1; c.fill(); c.globalAlpha /= livery ? 0.96 : 1;
  c.strokeStyle = livery ? 'rgba(0,0,0,0.45)' : COLOR.paper; c.lineWidth = 2.2; c.stroke();
  if (livery && !audi) {
    c.save(); planPath(P, out); c.clip();
    // Bandas Martini longitudinales sobre capó y techo.
    for (const [col, y0, y1] of [[MARTINI.red, 150, 230], [MARTINI.navy, 110, 140], [MARTINI.blue, 60, 100], [MARTINI.navy, 30, 50]]) {
      for (const sg of [1, -1]) { planPath(P, [[-500, sg * y0], [3600, sg * y0], [3600, sg * y1], [-500, sg * y1]]); c.fillStyle = col; c.fill(); }
    }
    c.restore();
  }
  if (livery && audi) {
    c.save(); planPath(P, out); c.clip();
    for (const [col, y0, y1] of [[MARTINI.red, 560, 640], [MARTINI.red, -640, -560]]) { planPath(P, [[-900, y0], [3600, y0], [3600, y1], [-900, y1]]); c.fillStyle = col; c.globalAlpha *= 0.8; c.fill(); c.globalAlpha /= 0.8; }
    c.restore();
  }
  planPath(P, gl); c.fillStyle = livery ? 'rgba(18,20,23,0.82)' : 'rgba(18,20,23,0.4)'; c.fill();
  if (!livery) { c.strokeStyle = 'rgba(232,233,230,0.35)'; c.lineWidth = 1.5; c.stroke(); }
  // Mecánica en transparencia.
  c.save(); c.globalAlpha *= engineA;
  const block = (cx2, cy2, L, Wd, r, n, col) => {
    const ca = Math.cos(r), sa = Math.sin(r);
    const pt = (u, v) => [cx2 + u * ca - v * sa, cy2 + u * sa + v * ca];
    planPath(P, [pt(-L / 2, -Wd / 2), pt(L / 2, -Wd / 2), pt(L / 2, Wd / 2), pt(-L / 2, Wd / 2)]);
    c.fillStyle = col; c.fill(); c.strokeStyle = COLOR.paper; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < n; i++) { const [x, y] = pt(-L / 2 + (i + 0.5) * L / n, 0); const [X, Y] = planPt(P, x, y); c.beginPath(); c.arc(X, Y, Math.min(L / n, Wd) * 0.3 * P.s, 0, Math.PI * 2); c.strokeStyle = 'rgba(232,233,230,0.8)'; c.stroke(); }
  };
  if (audi) {
    block(2900, 0, 640, 330, 0, 5, hl ? COLOR.blue : '#3A3D42');
    planPath(P, [[2250, -110], [2580, -110], [2580, 110], [2250, 110]]); c.fillStyle = '#55595F'; c.fill(); c.stroke();
  } else {
    const r = (Math.PI / 2) * ease.inOut(engineRot);
    block(lerp(340, 350, engineRot), 0, 540, 300, r, 4, hl ? COLOR.red : '#3A3D42');
    c.save(); c.globalAlpha *= 1 - engineRot;
    planPath(P, [[-430, -160], [-20, -160], [-20, 160], [-430, 160]]); c.fillStyle = '#55595F'; c.fill(); c.strokeStyle = COLOR.paper; c.stroke();
    c.restore();
  }
  c.restore();
  // Par hacia las ruedas motrices.
  if (power > 0) {
    c.save(); c.globalAlpha *= power; c.strokeStyle = audi ? COLOR.blue : COLOR.red; c.lineWidth = 6; c.setLineDash([18, 14]); c.lineDashOffset = -t * 220;
    const seg = (pts) => { planPath(P, pts, false); c.stroke(); };
    if (audi) { seg([[2400, 0], [0, 0]]); seg([[2400, 0], [wb, 0]]); seg([[wb, -tw + 100], [wb, tw - 100]]); seg([[0, -tw + 100], [0, tw - 100]]); }
    else { seg([[60, 0], [0, 0]]); seg([[0, -tw + 100], [0, tw - 100]]); }
    c.restore();
  }
  // Centro de gravedad.
  if (cg > 0) {
    const x = audi ? 1450 : 1170;
    const [X, Y] = planPt(P, x, 0);
    c.save(); c.globalAlpha *= cg; c.translate(X, Y);
    c.fillStyle = COLOR.ink; c.strokeStyle = COLOR.yellow; c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, 22, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = COLOR.yellow; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 22, -Math.PI / 2, 0); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 22, Math.PI / 2, Math.PI); c.closePath(); c.fill();
    c.restore();
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Compresor volumétrico (tipo Roots) en sección: dos rotores de tres lóbulos que giran en sentidos opuestos
// y desplazan bolsas de aire de la admisión (abajo) a la salida (arriba) sin apenas retraso.
function lobePath(cx, cy, R, ang, lobes = 3) {
  ctx.beginPath();
  const n = 120;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = R * (0.62 + 0.38 * Math.pow(Math.abs(Math.cos(lobes * (a - ang) / 2)), 1.6));
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function drawRoots(t, { cx, cy, s = 1, a = 1, speed = 1, air = 1, heat = 0, labels = 0, th = 0 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.translate(cx, cy); c.scale(s, s);
  const R = 150, d = R * 1.24;
  // Carcasa.
  c.fillStyle = '#1C1F23'; c.strokeStyle = COLOR.paper; c.lineWidth = 4;
  c.beginPath(); c.arc(-d / 2, 0, R + 22, Math.PI / 2, Math.PI * 1.5); c.lineTo(d / 2, -R - 22); c.arc(d / 2, 0, R + 22, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill(); c.stroke();
  // Bocas: admisión abajo, salida arriba.
  c.fillStyle = COLOR.ink; c.fillRect(-70, R + 10, 140, 60); c.fillRect(-70, -R - 70, 140, 60);
  c.strokeStyle = COLOR.paper; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-70, R + 70); c.lineTo(-70, R + 14); c.moveTo(70, R + 70); c.lineTo(70, R + 14); c.moveTo(-70, -R - 70); c.lineTo(-70, -R - 14); c.moveTo(70, -R - 70); c.lineTo(70, -R - 14); c.stroke();
  const ang = th;
  for (const [x, dir, ph] of [[-d / 2, 1, 0], [d / 2, -1, Math.PI / 3]]) {
    lobePath(x, 0, R, dir * ang + ph);
    c.fillStyle = heat > 0 ? heatCol(0.25 + 0.5 * heat) : '#8E9399'; c.fill();
    c.strokeStyle = '#2A2D31'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#2A2D31'; c.beginPath(); c.arc(x, 0, 26, 0, Math.PI * 2); c.fill();
  }
  // Bolsas de aire arrastradas por la periferia (puntos que recorren el contorno de la carcasa).
  if (air > 0) {
    c.save(); c.globalAlpha *= air;
    for (const [x, dir] of [[-d / 2, 1], [d / 2, -1]]) for (let k = 0; k < 9; k++) {
      const u = ((t * speed * 0.55 + k / 9) % 1);
      const aa = dir > 0 ? Math.PI / 2 + u * Math.PI : Math.PI / 2 - u * Math.PI;
      const X = x + Math.cos(aa) * (R + 6), Y = Math.sin(aa) * (R + 6);
      c.fillStyle = heat > 0 ? heatCol(0.3 + 0.6 * heat * u) : COLOR.blue;
      c.beginPath(); c.arc(X, Y, 9, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Engranajes de dientes rectos. Dibuja una rueda con `n` dientes; mesh: dos ruedas engranadas.
function gearPath(cx, cy, r, n, ang, depth = 0.14) {
  ctx.beginPath();
  const m = n * 4;
  for (let i = 0; i <= m; i++) {
    const a = ang + (i / m) * Math.PI * 2;
    const ph = i % 4; const rr2 = ph === 1 || ph === 2 ? r : r * (1 - depth);
    const x = cx + Math.cos(a) * rr2, y = cy + Math.sin(a) * rr2;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function drawGear(cx, cy, r, n, ang, { fill = '#8E9399', stroke = '#2A2D31', hole = 0.32 } = {}) {
  const c = ctx;
  gearPath(cx, cy, r, n, ang); c.fillStyle = fill; c.fill(); c.strokeStyle = stroke; c.lineWidth = 2; c.stroke();
  c.fillStyle = 'rgba(11,12,14,0.35)'; c.beginPath(); c.arc(cx, cy, r * 0.7, 0, Math.PI * 2); c.fill();
  c.fillStyle = fill; c.beginPath(); c.arc(cx, cy, r * 0.62, 0, Math.PI * 2); c.fill();
  c.fillStyle = COLOR.ink; c.beginPath(); c.arc(cx, cy, r * hole * 0.6, 0, Math.PI * 2); c.fill();
}
// Dientes rectos vistos de canto (paralelos al eje) frente a helicoidales.
function drawToothFace(x, y, w, h, n, { helical = false, phase = 0, a = 1, col = '#9EA3A9' } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = '#2A2D31'; c.fillRect(x, y, w, h);
  const pitch = w / n;
  for (let i = -2; i < n + 3; i++) {
    const x0 = x + (i + (phase % 1)) * pitch;
    c.fillStyle = col;
    c.beginPath();
    if (helical) { c.moveTo(x0, y + h); c.lineTo(x0 + pitch * 0.5, y + h); c.lineTo(x0 + pitch * 0.5 + h * 0.45, y); c.lineTo(x0 + h * 0.45, y); }
    else { c.rect(x0, y, pitch * 0.5, h); }
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x0, y, 3, h);
  }
  c.restore();
}
