// ---------------------------------------------------------------------------
// Ford Focus RS WRC 03 dibujado en código. Medidas en mm (x hacia delante desde el eje trasero, y desde el suelo),
// calcadas del esquema del cliente (perfil con motor, tubo de titanio, válvula de mariposa y depósito) y de la foto de
// perfil del Acrópolis 2003: batalla 2.615 mm, unos 4,15 m de largo; voladizo delantero largo con paragolpes de grandes
// tomas, capó corto que sube hasta un parabrisas muy tumbado, techo alto con toma de aire, portón inclinado, alerón
// grande sobre placas laterales negras, aletas muy ensanchadas y faldillas.
const WB = 2615, TR = 312, AXY = 318;
const LIVC = { white: '#F2F2EE', navy: '#16243F', blue: '#2C5BB0', yellow: '#F2C318', grey: '#3B3F45', red: '#D3202B' };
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

const ARCH_F = { x: WB, y: 318, r: 400 }, ARCH_R = { x: 0, y: 318, r: 396 };
// Perfil calcado punto a punto del plano lateral que dibujó el cliente (morro a la izquierda en su plano; aquí se
// refleja para que el coche avance hacia la derecha). Escala: batalla de 627 px = 2.615 mm, 4,17 mm por píxel;
// ruedas en (270, 640) y (897, 640), suelo en y = 715. BP() pasa de píxeles del plano a milímetros del coche.
const BPK = WB / 627;
const BP = (px, py) => [(897 - px) * BPK, (715 - py) * BPK];
const BPS = (pts) => pts.map(([x, y]) => BP(x, y));
const F_UPPER = [
  ...BPS([[1060, 668], [1072, 655], [1080, 640], [1080, 592], [1072, 587], [1047, 584], [1045, 560], [1046, 525], [1038, 512]]),
  ...smooth(BPS([[1027, 500], [1000, 468], [972, 437], [945, 412], [915, 400]]), 4),
  ...smooth(BPS([[915, 400], [860, 393], [760, 389], [650, 390], [560, 397], [540, 402]]), 4),
  ...smooth(BPS([[540, 402], [480, 432], [410, 472], [345, 507]]), 4),
  ...smooth(BPS([[345, 507], [290, 512], [230, 522], [175, 537], [135, 553], [112, 570], [100, 588]]), 4),
  ...BPS([[90, 597], [84, 606], [83, 640], [84, 688], [88, 693]]),
];
const FOC = (() => {
  const yb = BP(0, 688)[1];
  const [f0, f1] = archSpan(ARCH_F, yb), [r0, r1] = archSpan(ARCH_R, yb);
  const fa = arcPts(ARCH_F.x, ARCH_F.y, ARCH_F.r, Math.atan2(yb - ARCH_F.y, f1 - ARCH_F.x), Math.PI - Math.atan2(yb - ARCH_F.y, f1 - ARCH_F.x), 26);
  const ra = arcPts(ARCH_R.x, ARCH_R.y, ARCH_R.r, Math.atan2(yb - ARCH_R.y, r1 - ARCH_R.x), Math.PI - Math.atan2(yb - ARCH_R.y, r1 - ARCH_R.x), 26);
  return [...F_UPPER, [f1, yb], ...fa, [f0, yb], [r1, yb], ...ra, [r0, yb], BP(985, 688), BP(1040, 678)];
})();
const F_GLASS_D = BPS([[454, 515], [462, 497], [490, 470], [540, 443], [600, 422], [650, 412], [697, 408], [690, 455], [681, 502]]);
const F_GLASS_Q = [...smooth(BPS([[722, 415], [800, 414], [860, 420], [900, 433], [920, 450], [929, 469]]), 4), BP(721, 492)];
const F_WS = BPS([[540, 404], [348, 506], [366, 506], [546, 410]]);
const F_HATCH = BPS([[946, 412], [1018, 494], [1008, 497], [938, 418]]);
const F_SCOOP = BPS([[519, 401], [527, 388], [560, 381], [645, 380], [646, 389], [580, 395]]);
const F_MIRROR = smooth(BPS([[434, 512], [432, 496], [444, 484], [460, 486], [466, 500], [458, 512], [434, 512]]), 3);
// Alerón de cuello de cisne: placa lateral grande y plano superior que acaba a la altura del techo, por detrás del paragolpes.
const F_PLATE = smooth(BPS([[948, 410], [1000, 398], [1050, 390], [1078, 387], [1075, 405], [1060, 438], [1042, 472], [1028, 502], [1012, 480], [990, 452], [966, 428], [948, 410]]), 3);
const F_WING = smooth(BPS([[946, 409], [1000, 396], [1078, 385], [1078, 395], [1002, 406], [952, 416], [946, 409]]), 3);
// Líneas de carrocería del plano: puertas, línea de cintura, nervio de hombro, estribo, aletas, faro y tomas.
const F_DOOR = [BPS([[388, 512], [386, 600], [392, 650], [405, 688]]), BPS([[705, 408], [698, 500], [702, 600], [712, 688]])];
const F_LINES = [
  BPS([[452, 516], [1028, 472]]),
  BPS([[360, 549], [1030, 503]]),
  BPS([[415, 606], [790, 596]]),
  smooth(BPS([[162, 586], [205, 555], [270, 541], [332, 549], [378, 573], [396, 596]]), 4),
  smooth(BPS([[712, 688], [733, 632], [778, 588], [848, 560], [930, 556], [990, 574], [1010, 592]]), 4),
  BPS([[1047, 586], [1080, 590]]), BPS([[990, 652], [1062, 664]]), BPS([[84, 688], [190, 688]]),
];
const F_HEAD = smooth(BPS([[108, 576], [122, 560], [148, 551], [168, 548], [172, 559], [152, 576], [118, 586], [108, 576]]), 3);
// Librea Castrol del 2003 (sin rótulos) sobre las líneas del plano: zaga azul marino bajo la cintura, bandas azul y
// amarilla en diagonal detrás de la puerta, estría azul sobre el faro y estribo gris.
const F_LIV = [
  [LIVC.navy, BPS([[712, 692], [736, 490], [1030, 470], [1046, 525], [1082, 588], [1082, 670], [1062, 692]])],
  [LIVC.blue, BPS([[630, 692], [705, 692], [733, 491], [716, 492]])],
  [LIVC.yellow, BPS([[520, 692], [600, 692], [708, 493], [690, 494]])],
  [LIVC.blue, smooth(BPS([[110, 568], [150, 548], [200, 533], [262, 520], [258, 528], [200, 541], [152, 556], [116, 576]]), 3)],
  [LIVC.grey, BPS([[392, 692], [712, 692], [712, 676], [392, 678]])],
];
function drawFocRim(cx, cy, r, rot, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = '#141619'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  // Taqueado del neumático de tierra en el borde.
  ctx.fillStyle = '#25282C';
  for (let i = 0; i < 40; i++) { ctx.save(); ctx.rotate((i / 40) * Math.PI * 2); ctx.fillRect(r * 0.9, -r * 0.035, r * 0.1, r * 0.07); ctx.restore(); }
  ctx.fillStyle = '#25282C'; ctx.beginPath(); ctx.arc(0, 0, r * 0.88, 0, Math.PI * 2); ctx.fill();
  // Llanta de 16 radios y 5 tuercas, como en el plano.
  const rr0 = r * 0.76;
  ctx.fillStyle = '#E9E8E3'; ctx.beginPath(); ctx.arc(0, 0, rr0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2A2D31'; ctx.beginPath(); ctx.arc(0, 0, rr0 * 0.9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#E9E8E3'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.2, rr0 * 0.075);
  for (let i = 0; i < 16; i++) { const a2 = (i / 16) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a2) * rr0 * 0.24, Math.sin(a2) * rr0 * 0.24); ctx.lineTo(Math.cos(a2 + 0.06) * rr0 * 0.9, Math.sin(a2 + 0.06) * rr0 * 0.9); ctx.stroke(); }
  ctx.fillStyle = '#E9E8E3'; ctx.beginPath(); ctx.arc(0, 0, rr0 * 0.27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2A2D31';
  for (let i = 0; i < 5; i++) { const a2 = (i / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a2) * rr0 * 0.17, Math.sin(a2) * rr0 * 0.17, rr0 * 0.035, 0, Math.PI * 2); ctx.fill(); }
  ctx.beginPath(); ctx.arc(0, 0, rr0 * 0.06, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}
function focWheels(o, { rot = 0, a = 1, wire = false } = {}) {
  for (const x of [0, WB]) {
    const X = tX(o, x), Y = tY(o, AXY), r = TR * o.s;
    if (wire) { ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(X, Y, r * 0.6, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    else drawFocRim(X, Y, r, rot, a);
  }
}

// mode: 'solid' | 'xray' | 'wire'. internals: dibuja la mecánica (en modos no sólidos).
function drawFocus(t, o, opt = {}) {
  const { mode = 'solid', draw = 1, rot = 0, internals = null, shadow = 1, wheelsA = 1, color = COLOR.paper, lw = 2.6, bodyA = 0.15, livery = true } = opt;
  const c = ctx, s = o.s;
  if (shadow > 0 && mode !== 'wire') {
    c.save(); c.globalAlpha *= 0.55 * shadow;
    const g = c.createLinearGradient(0, o.gy - 6, 0, o.gy + 26);
    g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(tX(o, -800), o.gy - 6, 4400 * s, 32); c.restore();
  }
  if (mode === 'wire') {
    c.save(); c.strokeStyle = color; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round';
    trace(c, poly(FOC.map(([x, y]) => [tX(o, x), tY(o, y)])), draw);
    c.globalAlpha *= 0.55 * clamp(draw * 2 - 1); c.lineWidth = lw * 0.7;
    for (const P of [F_GLASS_D, F_GLASS_Q, F_WING, F_PLATE, F_SCOOP, F_MIRROR]) { mmPath(o, P); c.stroke(); }
    for (const P of [...F_DOOR, ...F_LINES]) { mmPath(o, P, false); c.stroke(); }
    c.restore();
    internals?.();
    focWheels(o, { rot, a: clamp(draw * 2 - 1) * wheelsA, wire: true });
    return;
  }
  if (mode === 'solid') focWheels(o, { rot, a: wheelsA });
  if (internals && mode !== 'solid') internals();
  c.save();
  if (mode !== 'solid') c.globalAlpha *= bodyA;
  mmPath(o, FOC); c.fillStyle = LIVC.white; c.fill();
  mmPath(o, F_SCOOP); c.fill();
  if (mode === 'solid') {
    c.save(); mmPath(o, FOC); c.clip();
    if (livery) for (const [col, P] of F_LIV) { mmPath(o, P); c.fillStyle = col; c.fill(); }
    // Paragolpes delantero: toma inferior con lamas y toma lateral, como en el plano.
    c.fillStyle = '#16181B'; mmPath(o, BPS([[100, 622], [180, 624], [178, 652], [100, 650]])); c.fill(); mmPath(o, BPS([[84, 620], [96, 620], [96, 646], [84, 646]])); c.fill();
    c.strokeStyle = 'rgba(255,255,255,0.25)'; c.lineWidth = 1.2; for (const yy of [631, 640]) { mmPath(o, BPS([[102, yy], [177, yy + 1]]), false); c.stroke(); }
    const g = c.createLinearGradient(0, tY(o, 1340), 0, tY(o, 190));
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(0.62, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
    c.fillStyle = g; c.fillRect(tX(o, -900), tY(o, 1500), 4500 * s, 1500 * s);
    for (const A2 of [ARCH_F, ARCH_R]) { c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 7 * s / 0.33; c.beginPath(); c.arc(tX(o, A2.x), tY(o, A2.y), (A2.r + 12) * s, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
    c.strokeStyle = 'rgba(0,0,0,0.32)'; c.lineWidth = Math.max(1, 2.2 * s / 0.33);
    for (const P of [...F_DOOR, ...F_LINES]) { mmPath(o, P, false); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,0.4)'; mmPath(o, smooth(BPS([[630, 530], [640, 524], [662, 524], [668, 532], [660, 539], [636, 539], [630, 530]]), 2)); c.fill();
    c.restore();
  }
  c.fillStyle = mode === 'solid' ? '#121417' : 'rgba(18,20,23,0.6)';
  for (const P of [F_GLASS_D, F_GLASS_Q, F_WS, F_HATCH]) { mmPath(o, P); c.fill(); }
  if (mode === 'solid') {
    c.save(); mmPath(o, F_GLASS_D); c.clip(); c.fillStyle = 'rgba(255,255,255,0.07)'; mmPath(o, BPS([[560, 520], [610, 520], [680, 400], [630, 400]])); c.fill(); c.restore();
    // Faro, piloto trasero, retrovisor, toma del techo y antenas.
    c.fillStyle = '#1B1D21'; mmPath(o, F_HEAD); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.38)'; mmPath(o, smooth(BPS([[124, 568], [146, 556], [164, 553], [150, 566], [124, 576], [124, 568]]), 2)); c.fill();
    c.fillStyle = '#B8241D'; mmPath(o, BPS([[1036, 506], [1046, 516], [1046, 532], [1038, 524]])); c.fill();
    mmPath(o, F_MIRROR); c.fillStyle = LIVC.white; c.fill(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#16181B'; mmPath(o, BPS([[540, 392], [640, 386], [640, 389], [542, 395]])); c.fill();
    c.strokeStyle = '#8A8F96'; c.lineWidth = Math.max(1, 1.6 * s / 0.33); mmPath(o, BPS([[760, 389], [775, 322]]), false); c.stroke(); mmPath(o, BPS([[860, 393], [868, 362]]), false); c.stroke();
    // Alerón: placa lateral negra y plano superior blanco.
    mmPath(o, F_PLATE); c.fillStyle = '#15171A'; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1.5; c.stroke();
    mmPath(o, F_WING); c.fillStyle = LIVC.white; c.fill(); c.strokeStyle = 'rgba(0,0,0,0.35)'; c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.5; mmPath(o, FOC); c.stroke();
  } else {
    c.globalAlpha = 1; c.strokeStyle = 'rgba(232,233,230,0.85)'; c.lineWidth = 2.2; mmPath(o, FOC); c.stroke(); mmPath(o, F_WING); c.stroke(); mmPath(o, F_PLATE); c.stroke();
    c.globalAlpha = 0.45; mmPath(o, F_GLASS_D); c.stroke(); mmPath(o, F_GLASS_Q); c.stroke(); mmPath(o, F_WS); c.stroke(); for (const P of F_DOOR) { mmPath(o, P, false); c.stroke(); }
  }
  c.restore();
  if (mode !== 'solid') focWheels(o, { rot, a: wheelsA * 0.8, wire: true });
}

// ---------------------------------------------------------------------------
// El sistema en el coche (según el esquema del cliente): motor y turbo delante, válvula de mariposa electrónica bajo
// el pilar A, tubo de titanio de unos 4 m y 30 mm por el estribo, y el depósito de 45 l en el paragolpes trasero.
const ENGINE_BOX = [[2380, 430], [3060, 430], [3070, 660], [2400, 770]];
const TURBO_P = [3240, 470];
const VALVE_P = [2080, 280];
const PIPE = [[2420, 790], [2300, 660], [2190, 510], [2110, 370], [2080, 280], [1940, 240], [1000, 232], [0, 232], [-380, 250], [-500, 320]];
const TANK = [[-670, 230], [-500, 230], [-490, 590], [-630, 610]];
function drawSystem(t, o, { a = 1, hl = null, fill = 0, toTank = 0, fromTank = 0, als = 0, valve = 0, draw = 1, pipeA = 1 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.lineJoin = 'round'; c.lineCap = 'round';
  const dim = (k) => (hl && hl !== k ? 0.35 : 1);
  // Motor y turbo.
  c.save(); c.globalAlpha *= dim('engine');
  mmPath(o, ENGINE_BOX); c.fillStyle = '#3A3D42'; c.fill(); c.strokeStyle = COLOR.paper; c.lineWidth = 2; c.stroke();
  mmPath(o, [[2400, 770], [3070, 660], [3070, 700], [2420, 812]]); c.fillStyle = '#4A4E54'; c.fill(); c.stroke();
  c.fillStyle = '#8E9399'; c.beginPath(); c.arc(tX(o, TURBO_P[0]), tY(o, TURBO_P[1]), 120 * o.s, 0, Math.PI * 2); c.fill(); c.stroke();
  drawWheel(t * 20 * (0.4 + als), 0, tX(o, TURBO_P[0]), tY(o, TURBO_P[1]), 90 * o.s, 1, { housing: false, blades: 8, hot: als * 0.7 });
  c.restore();
  // Tubo de titanio (se traza con `draw`).
  const P = poly(PIPE.map(([x, y]) => [tX(o, x), tY(o, y)]));
  c.save(); c.globalAlpha *= pipeA * dim('pipe');
  c.strokeStyle = '#2A2D31'; c.lineWidth = 34 * o.s + 4; trace(c, P, draw);
  c.strokeStyle = '#A9AEB4'; c.lineWidth = 30 * o.s; trace(c, P, draw);
  c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 8 * o.s; trace(c, P, draw);
  c.restore();
  if (toTank > 0) flowLine(P, t, { color: COLOR.yellow, width: 5, amount: toTank, speed: 0.9 });
  if (fromTank > 0) flowLine(poly([...P.pts].reverse()), t, { color: COLOR.fire, width: 5, amount: fromTank, speed: 1.2 });
  // Válvula de mariposa electrónica.
  c.save(); c.globalAlpha *= dim('valve');
  const [vx, vy] = [tX(o, VALVE_P[0]), tY(o, VALVE_P[1])];
  c.fillStyle = '#15171A'; rr(c, vx - 70 * o.s, vy - 90 * o.s, 140 * o.s, 180 * o.s, 18 * o.s); c.fill(); c.strokeStyle = COLOR.yellow; c.lineWidth = 2; c.stroke();
  c.save(); c.translate(vx, vy); c.rotate(lerp(Math.PI / 2, 0.15, valve)); c.fillStyle = COLOR.yellow; c.fillRect(-6, -55 * o.s, 12, 110 * o.s); c.restore();
  c.restore();
  // Depósito de titanio en el paragolpes trasero, con su nivel de presión.
  c.save(); c.globalAlpha *= dim('tank');
  mmPath(o, TANK); c.fillStyle = '#6C7178'; c.fill();
  c.save(); mmPath(o, TANK); c.clip();
  const lv = clamp(fill);
  c.fillStyle = lv > 0.02 ? `rgba(233,168,37,${0.25 + 0.55 * lv})` : 'rgba(0,0,0,0)'; c.fillRect(tX(o, -720), tY(o, 230 + 380 * lv), 260 * o.s, 380 * lv * o.s);
  c.strokeStyle = 'rgba(11,12,14,0.35)'; c.lineWidth = 1.5; for (const yy of [330, 420, 510]) { mmPath(o, [[-720, yy], [-480, yy]], false); c.stroke(); }
  c.restore();
  mmPath(o, TANK); c.strokeStyle = COLOR.paper; c.lineWidth = 2.5; c.stroke();
  c.restore();
  c.restore();
}
