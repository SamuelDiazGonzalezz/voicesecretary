// ---------------------------------------------------------------------------
// Toyota Celica GT-Four ST205 dibujado en código. Medidas en mm (x hacia delante desde el eje trasero, y desde el suelo).
// Proporciones del ST205 de rally: batalla 2.540 mm, voladizo delantero ~1.000 mm, trasero ~880 mm, techo a ~1.290 mm;
// morro bajo y redondo con los faros dobles, capó largo, techo en arco que cae en un portón «fastback» y alerón alto sobre patas.
const WB = 2540, TR = 318;
const CASTROL = { red: '#D3202B', green: '#0E8A4A', white: '#F1F0EB' };
const camAt = (x, y, sx, sy, s) => ({ cx: sx - x * s, gy: sy + y * s, s });
const tX = (o, x) => o.cx + x * o.s, tY = (o, y) => o.gy - y * o.s;
function mmPath(o, pts, close = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(tX(o, x), tY(o, y)) : ctx.moveTo(tX(o, x), tY(o, y))));
  if (close) ctx.closePath();
}
const smooth = (pts, steps = 6) => catmull(pts, false, steps);
function arcPts(cx, cy, r, a0, a1, n = 18) { const out = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return out; }
const archSpan = (A, yb) => { const d = Math.sqrt(A.r * A.r - (A.y - yb) ** 2); return [A.x - d, A.x + d]; };

const ARCH_F = { x: WB, y: 330, r: 352 }, ARCH_R = { x: 0, y: 330, r: 356 };
const C_UPPER = [
  [-835, 214], [-872, 300], [-882, 470], [-876, 640], [-862, 780], [-842, 880],
  ...smooth([[-842, 880], [-780, 912], [-420, 1030], [-60, 1140], [300, 1238], [640, 1286], [920, 1302], [1220, 1294], [1440, 1268]], 5),
  ...smooth([[1440, 1268], [1700, 1160], [2000, 1040], [2260, 958]], 4),
  ...smooth([[2260, 958], [2560, 904], [2800, 866], [3000, 846], [3170, 840], [3300, 816], [3390, 768], [3450, 690], [3478, 590], [3484, 460], [3470, 330], [3430, 244]], 5),
  [3300, 214],
];
const CEL = (() => {
  const yb = 196;
  const [f0, f1] = archSpan(ARCH_F, yb), [r0, r1] = archSpan(ARCH_R, yb);
  const fa = arcPts(ARCH_F.x, ARCH_F.y, ARCH_F.r, Math.atan2(yb - ARCH_F.y, f1 - ARCH_F.x), Math.PI - Math.atan2(yb - ARCH_F.y, f1 - ARCH_F.x), 26);
  const ra = arcPts(ARCH_R.x, ARCH_R.y, ARCH_R.r, Math.atan2(yb - ARCH_R.y, r1 - ARCH_R.x), Math.PI - Math.atan2(yb - ARCH_R.y, r1 - ARCH_R.x), 26);
  return [...C_UPPER, [f1, yb], ...fa, [f0, yb], [r1, yb], ...ra, [r0, yb], [-830, 210]];
})();
// Lunas: puerta + ventanilla trasera afilada que acaba en punta sobre la rueda trasera, parabrisas muy tumbado
// visto de perfil y la luneta del portón, larga y tendida (fastback).
const CEL_GLASS = smooth([[2140, 960], [1720, 1148], [1420, 1248], [960, 1276], [640, 1258], [320, 1196], [80, 1060], [260, 1034], [900, 1000], [1600, 972], [2140, 960]], 4);
const CEL_WS = [[1470, 1262], [2240, 968], [2150, 962], [1440, 1240]];
const CEL_REARGLASS = smooth([[230, 1232], [-100, 1126], [-460, 1010], [-790, 906], [-740, 886], [-440, 978], [-100, 1088], [190, 1180], [230, 1232]], 3);
// Alerón grande sobre placas laterales altas, en el extremo de la cola.
const WING = smooth([[-1020, 1206], [-950, 1240], [-640, 1246], [-520, 1226], [-600, 1210], [-880, 1204], [-1020, 1206]], 3);
const WING_LEG = [[-1012, 1214], [-560, 1222], [-600, 1190], [-690, 980], [-760, 905], [-900, 892], [-975, 1110]];

// Librea Castrol: comas roja y verde en la aleta delantera y gran barrido en la aleta trasera (sin rótulos).
const LIV = [
  // aleta trasera: gran barrido rojo que nace en el paso de rueda y sube hacia la luneta; verde por detrás
  [CASTROL.red, smooth([[700, 260], [520, 520], [240, 760], [-120, 930], [-520, 1010], [-760, 960], [-520, 900], [-160, 800], [140, 600], [380, 330], [700, 260]], 4)],
  [CASTROL.green, smooth([[380, 330], [140, 600], [-160, 800], [-520, 900], [-760, 960], [-880, 880], [-880, 760], [-560, 760], [-240, 620], [40, 400], [220, 240], [380, 330]], 4)],
  // aleta delantera: coma roja que rodea el faro y baja por delante del paso de rueda, con el verde dentro
  [CASTROL.red, smooth([[3380, 740], [3140, 800], [2880, 820], [2640, 770], [2460, 640], [2380, 470], [2500, 560], [2680, 680], [2920, 740], [3160, 742], [3380, 740]], 4)],
  [CASTROL.green, smooth([[3360, 690], [3150, 706], [2930, 690], [2770, 640], [2900, 628], [3120, 650], [3360, 690]], 4)],
];

function drawCelRim(cx, cy, r, rot, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = '#141619'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#25282C'; ctx.beginPath(); ctx.arc(0, 0, r * 0.92, 0, Math.PI * 2); ctx.fill();
  const rr0 = r * 0.64;
  ctx.fillStyle = '#ECEBE6'; ctx.beginPath(); ctx.arc(0, 0, rr0, 0, Math.PI * 2); ctx.fill();
  // Seis radios blancos (llanta de rally del ST205): huecos oscuros entre radios.
  ctx.fillStyle = '#2A2D31';
  for (let i = 0; i < 6; i++) {
    ctx.save(); ctx.rotate((i / 6) * Math.PI * 2 + Math.PI / 6);
    ctx.beginPath(); ctx.moveTo(rr0 * 0.3, -rr0 * 0.08); ctx.lineTo(rr0 * 0.86, -rr0 * 0.3); ctx.quadraticCurveTo(rr0 * 0.94, 0, rr0 * 0.86, rr0 * 0.3); ctx.lineTo(rr0 * 0.3, rr0 * 0.08); ctx.closePath(); ctx.fill();
    ctx.restore();
  }
  ctx.fillStyle = '#B33A2E'; ctx.beginPath(); ctx.arc(rr0 * 0.55, 0, rr0 * 0.14, -0.6, 0.6); ctx.fill(); // pinza de freno roja asomando
  ctx.fillStyle = '#D9D8D2'; ctx.beginPath(); ctx.arc(0, 0, rr0 * 0.26, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#55595F'; ctx.beginPath(); ctx.arc(0, 0, rr0 * 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function celWheels(o, { rot = 0, a = 1, wire = false } = {}) {
  for (const x of [0, WB]) {
    const X = tX(o, x), Y = tY(o, TR), r = TR * o.s;
    if (wire) { ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(X, Y, r * 0.64, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    else drawCelRim(X, Y, r, rot, a);
  }
}

// mode: 'solid' | 'xray' | 'wire'. internals: función que dibuja lo de dentro (en modos no sólidos).
function drawCelica(t, o, opt = {}) {
  const { mode = 'solid', draw = 1, rot = 0, internals = null, shadow = 1, wheelsA = 1, color = COLOR.paper, lw = 2.6, bodyA = 0.16, livery = true } = opt;
  const c = ctx, s = o.s;
  if (shadow > 0 && mode !== 'wire') {
    c.save(); c.globalAlpha *= 0.55 * shadow;
    const g = c.createLinearGradient(0, o.gy - 6, 0, o.gy + 26);
    g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(tX(o, -950), o.gy - 6, 4600 * s, 32); c.restore();
  }
  if (mode === 'wire') {
    c.save(); c.strokeStyle = color; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round';
    trace(c, poly(CEL.map(([x, y]) => [tX(o, x), tY(o, y)])), draw);
    c.globalAlpha *= 0.55 * clamp(draw * 2 - 1); c.lineWidth = lw * 0.7;
    mmPath(o, CEL_GLASS); c.stroke(); mmPath(o, CEL_WS); c.stroke(); mmPath(o, WING); c.stroke(); mmPath(o, WING_LEG); c.stroke();
    mmPath(o, [[2160, 960], [2200, 200]], false); c.stroke(); mmPath(o, [[650, 1262], [560, 200]], false); c.stroke();
    c.restore();
    internals?.();
    celWheels(o, { rot, a: clamp(draw * 2 - 1) * wheelsA, wire: true });
    return;
  }
  if (mode === 'solid') celWheels(o, { rot, a: wheelsA });
  if (internals && mode !== 'solid') internals();
  c.save();
  if (mode !== 'solid') c.globalAlpha *= bodyA;
  // Alerón (detrás de la carrocería en el perfil).
  mmPath(o, WING_LEG); c.fillStyle = mode === 'solid' ? CASTROL.white : COLOR.paper; c.fill();
  mmPath(o, CEL); c.fillStyle = CASTROL.white; c.fill();
  if (mode === 'solid') {
    c.save(); mmPath(o, CEL); c.clip();
    if (livery) for (const [col, P] of LIV) { mmPath(o, P); c.fillStyle = col; c.fill(); }
    const g = c.createLinearGradient(0, tY(o, 1290), 0, tY(o, 196));
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.42, 'rgba(255,255,255,0)'); g.addColorStop(0.62, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
    c.fillStyle = g; c.fillRect(tX(o, -1000), tY(o, 1320), 4700 * s, 1300 * s);
    // Labios de los pasos de rueda (aletas ensanchadas del coche de rally).
    for (const A2 of [ARCH_F, ARCH_R]) { c.strokeStyle = 'rgba(0,0,0,0.28)'; c.lineWidth = 7 * s / 0.35; c.beginPath(); c.arc(tX(o, A2.x), tY(o, A2.y), (A2.r + 10) * s, Math.PI * 1.06, Math.PI * 1.94); c.stroke(); }
    // Línea de cintura (reflejo) y juntas de puerta.
    c.strokeStyle = 'rgba(0,0,0,0.32)'; c.lineWidth = Math.max(1, 2.2 * s / 0.35);
    mmPath(o, [[2160, 962], [2190, 560], [2240, 200]], false); c.stroke();
    mmPath(o, [[650, 1262], [620, 600], [560, 200]], false); c.stroke();
    mmPath(o, [[2300, 950], [2330, 640], [2300, 210]], false); c.globalAlpha *= 0.6; c.stroke(); c.globalAlpha /= 0.6;
    c.restore();
  }
  c.fillStyle = mode === 'solid' ? '#121417' : 'rgba(18,20,23,0.6)';
  mmPath(o, CEL_GLASS); c.fill(); mmPath(o, CEL_WS); c.fill(); mmPath(o, CEL_REARGLASS); c.fill();
  if (mode === 'solid') {
    c.save(); mmPath(o, CEL_GLASS); c.clip(); c.fillStyle = 'rgba(255,255,255,0.07)'; mmPath(o, [[1200, 1300], [1600, 1300], [1100, 880], [700, 880]]); c.fill(); c.restore();
    c.fillStyle = CASTROL.white; mmPath(o, [[640, 1262], [700, 1266], [660, 990], [600, 990]]); c.fill();
    // Faros dobles redondos (vistos de perfil asoman como una curva oscura) y piloto trasero.
    c.fillStyle = '#1B1D21'; mmPath(o, smooth([[3250, 790], [3360, 760], [3460, 696], [3510, 620], [3470, 630], [3380, 690], [3280, 740], [3250, 790]], 3)); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.4)'; mmPath(o, smooth([[3350, 748], [3430, 704], [3470, 660], [3420, 690], [3350, 748]], 2)); c.fill();
    c.fillStyle = '#C23B2C'; mmPath(o, [[-850, 720], [-875, 620], [-860, 600], [-830, 700]]); c.fill();
    c.fillStyle = '#E2A33A'; mmPath(o, [[3380, 420], [3520, 420], [3528, 450], [3380, 452]]); c.fill();
    // Toma de aire del capó y retrovisor.
    c.fillStyle = '#16181B'; mmPath(o, [[2640, 898], [2900, 846], [2900, 858], [2640, 910]]); c.fill();
    mmPath(o, smooth([[2000, 975], [2050, 1025], [2180, 1025], [2190, 978], [2100, 960], [2000, 975]], 3)); c.fill();
    // Alerón.
    mmPath(o, WING_LEG); c.fillStyle = CASTROL.white; c.fill(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.5; c.stroke();
    mmPath(o, WING); c.fillStyle = CASTROL.white; c.fill(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.5; c.stroke();
    if (livery) { c.fillStyle = CASTROL.red; mmPath(o, smooth([[-1000, 1210], [-960, 1180], [-900, 1080], [-860, 1100], [-930, 1200], [-1000, 1210]], 2)); c.fill(); c.fillStyle = CASTROL.green; mmPath(o, smooth([[-860, 1100], [-900, 1080], [-860, 980], [-820, 990], [-860, 1100]], 2)); c.fill(); }
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.5; mmPath(o, CEL); c.stroke();
  } else {
    c.globalAlpha = 1; c.strokeStyle = 'rgba(232,233,230,0.85)'; c.lineWidth = 2.2; mmPath(o, CEL); c.stroke(); mmPath(o, WING); c.stroke();
    c.globalAlpha = 0.45; mmPath(o, CEL_GLASS); c.stroke(); mmPath(o, CEL_WS); c.stroke();
  }
  c.restore();
  if (mode !== 'solid') celWheels(o, { rot, a: wheelsA * 0.8, wire: true });
}

// Mecánica del ST205 en radiografía: motor 3S-GTE transversal delante, turbo, brida, intercooler y tracción total.
const TURBO_AT = [2860, 700];
function drawCelInternals(t, o, { a = 1, hl = null, flow = 0, extra = 0 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.lineJoin = 'round';
  const box = (pts, fill, stroke = COLOR.paper, lw = 2) => { mmPath(o, pts); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };
  const dim = (k) => (hl && hl !== k ? 0.35 : 1);
  // Motor transversal (visto de lado: bloque, culata y tapa de balancines).
  c.save(); c.globalAlpha *= dim('engine');
  box([[2420, 300], [2980, 300], [3010, 640], [2440, 640]], '#3A3D42');
  box([[2450, 640], [3000, 640], [2990, 760], [2470, 760]], '#4A4E54');
  c.restore();
  // Caja, árboles y diferenciales (tracción total).
  c.save(); c.globalAlpha *= dim('drive');
  box([[2200, 280], [2420, 280], [2420, 470], [2200, 470]], '#55595F');
  c.strokeStyle = 'rgba(232,233,230,0.6)'; c.lineWidth = 3; mmPath(o, [[2200, 330], [0, 330]], false); c.stroke();
  box([[-120, 260], [120, 260], [120, 400], [-120, 400]], '#55595F');
  c.restore();
  // Turbo, brida y conducto de admisión; intercooler delante.
  c.save(); c.globalAlpha *= dim('turbo');
  const [tx, ty] = TURBO_AT;
  c.fillStyle = '#8E9399'; c.beginPath(); c.arc(tX(o, tx), tY(o, ty), 110 * o.s, 0, Math.PI * 2); c.fill(); c.strokeStyle = COLOR.paper; c.lineWidth = 2; c.stroke();
  box([[3220, 330], [3420, 330], [3440, 620], [3240, 620]], 'rgba(127,180,221,0.25)', 'rgba(127,180,221,0.8)');
  // Brida delante del compresor.
  c.fillStyle = COLOR.yellow; mmPath(o, [[tx + 110, ty + 70], [tx + 150, ty + 50], [tx + 150, ty - 50], [tx + 110, ty - 70]]); c.fill();
  c.restore();
  // Flujo de aire: filtro → brida → compresor → intercooler → motor.
  if (flow > 0) {
    const P = poly([[3600, 470], [3420, 480], [3200, 560], [3060, 660], [tx + 150, ty]].map(([x, y]) => [tX(o, x), tY(o, y)]));
    flowLine(P, t, { color: COLOR.blue, width: 6, amount: flow, speed: 0.8 });
    const P2 = poly([[tx, ty - 110], [3150, 520], [3240, 480], [3240, 600], [2980, 720], [2800, 760]].map(([x, y]) => [tX(o, x), tY(o, y)]));
    flowLine(P2, t, { color: COLOR.blue, width: 5, amount: flow * 0.8, speed: 0.8 });
  }
  if (extra > 0) {
    const P = poly([[3600, 520], [3420, 530], [3220, 610], [3080, 720], [tx + 140, ty + 70]].map(([x, y]) => [tX(o, x), tY(o, y)]));
    flowLine(P, t, { color: COLOR.red, width: 6, amount: extra, speed: 1.1 });
  }
  c.restore();
}
