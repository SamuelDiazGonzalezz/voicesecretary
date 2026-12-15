// ---------------------------------------------------------------------------
// Citroën Xsara WRC dibujado en código, calcado de la lámina de calcas que mandó el cliente (perfil, frontal y
// planta). Medidas en mm: x hacia delante desde el eje trasero, y desde el suelo. Batalla real 2.555 mm.
// En la lámina el morro mira a la izquierda; aquí se refleja para que el coche avance hacia la derecha.
const WB = 2555, TR = 305, AXY = 305;
const XC = { red: '#D32A1F', redD: '#A31D16', white: '#F2F1EC', yellow: '#F2C318', black: '#141518', glass: '#1B1E23' };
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

// Perfil: píxeles de la lámina (ruedas en x = 247 y 933, ejes a y = 284, suelo a y = 366) → mm.
const XK = WB / 686;
const XP = (px, py) => [(933 - px) * XK, (366 - py) * XK];
const XPS = (pts) => pts.map(([x, y]) => XP(x, y));
const XARCH_F = { x: WB, y: AXY, r: 372 }, XARCH_R = { x: 0, y: AXY, r: 372 };
const X_UPPER = [
  ...XPS([[1092, 304], [1106, 296], [1112, 282], [1113, 240], [1106, 233], [1104, 200], [1101, 165], [1093, 140], [1076, 121]]),
  ...smooth(XPS([[1050, 110], [1015, 82], [975, 56], [930, 36], [870, 20], [800, 12], [700, 10], [610, 13], [540, 20], [522, 23]]), 4),
  ...smooth(XPS([[522, 23], [485, 48], [445, 80], [410, 108], [385, 118]]), 4),
  ...smooth(XPS([[385, 118], [330, 123], [260, 133], [180, 149], [110, 166], [62, 184], [34, 206], [20, 235]]), 4),
  ...XPS([[16, 262], [16, 296], [20, 318], [150, 321]]),
];
const XSA = (() => {
  const yb = XP(0, 306)[1];
  const [f0, f1] = archSpan(XARCH_F, yb), [r0, r1] = archSpan(XARCH_R, yb);
  const fa = arcPts(XARCH_F.x, XARCH_F.y, XARCH_F.r, Math.atan2(yb - XARCH_F.y, f1 - XARCH_F.x), Math.PI - Math.atan2(yb - XARCH_F.y, f1 - XARCH_F.x), 26);
  const ra = arcPts(XARCH_R.x, XARCH_R.y, XARCH_R.r, Math.atan2(yb - XARCH_R.y, r1 - XARCH_R.x), Math.PI - Math.atan2(yb - XARCH_R.y, r1 - XARCH_R.x), 26);
  return [...X_UPPER, [f1, yb], ...fa, [f0, yb], [r1, yb], ...ra, [r0, yb], XP(1050, 306)];
})();
const X_GH = XPS([[383, 122], [522, 24], [700, 12], [870, 22], [975, 58], [1015, 84], [1048, 112], [935, 131], [400, 131]]);
const X_GLASS_D = XPS([[434, 126], [455, 101], [492, 66], [526, 38], [562, 29], [688, 27], [692, 126]]);
const X_GLASS_Q = [...smooth(XPS([[718, 27], [800, 22], [860, 32], [905, 55], [935, 92]]), 4), ...XPS([[926, 126], [718, 127]])];
const X_ROOF = smooth(XPS([[522, 23], [600, 14], [700, 10], [800, 12], [870, 20], [930, 36], [975, 56], [1015, 82], [992, 84], [944, 60], [884, 41], [800, 28], [700, 25], [600, 28], [540, 35], [522, 23]]), 3);
const X_YEL = [XPS([[383, 120], [432, 97], [434, 127], [398, 130]]), XPS([[936, 94], [1015, 84], [1048, 111], [990, 118]])];
const X_PLATE = smooth(XPS([[1030, 96], [1062, 70], [1095, 45], [1110, 26], [1117, 32], [1114, 70], [1106, 112], [1080, 120], [1050, 112], [1030, 96]]), 3);
const X_DOOR = [smooth(XPS([[360, 130], [352, 200], [356, 288], [368, 302]]), 3), smooth(XPS([[692, 128], [690, 200], [681, 280], [670, 302]]), 3)];
const X_LINES = [
  XPS([[20, 240], [150, 244]]), XPS([[1040, 232], [1112, 236]]),
  smooth(XPS([[150, 300], [172, 230], [212, 196], [250, 186], [300, 194], [338, 222], [356, 272]]), 4),
  smooth(XPS([[842, 300], [858, 230], [898, 196], [935, 186], [985, 194], [1025, 222], [1044, 272]]), 4),
  XPS([[352, 247], [842, 250]]),
];
const X_HEAD = smooth(XPS([[42, 206], [70, 186], [110, 172], [118, 178], [102, 200], [72, 220], [46, 224], [42, 206]]), 3);
const X_TAIL = XPS([[1050, 152], [1100, 152], [1104, 196], [1054, 196]]);
const X_SKIRT = XPS([[345, 298], [845, 298], [845, 308], [345, 308]]);
const X_LIP = XPS([[18, 300], [160, 300], [160, 322], [20, 320]]);
const X_MIRROR = smooth(XPS([[392, 100], [420, 95], [426, 112], [398, 116], [392, 100]]), 2);

function drawXRim(cx, cy, r, rot, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = '#121316'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#24272B';
  for (let i = 0; i < 44; i++) { ctx.save(); ctx.rotate((i / 44) * Math.PI * 2); ctx.fillRect(r * 0.9, -r * 0.03, r * 0.1, r * 0.06); ctx.restore(); }
  const R = r * 0.74;
  ctx.fillStyle = '#D9DADB'; ctx.beginPath(); ctx.arc(0, 0, R, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2B2E33'; ctx.beginPath(); ctx.arc(0, 0, R * 0.9, 0, Math.PI * 2); ctx.fill();
  // Llanta de 18 radios finos, como en la lámina.
  ctx.strokeStyle = '#D9DADB'; ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.1, R * 0.06);
  for (let i = 0; i < 18; i++) { const a2 = (i / 18) * Math.PI * 2; ctx.beginPath(); ctx.moveTo(Math.cos(a2) * R * 0.25, Math.sin(a2) * R * 0.25); ctx.lineTo(Math.cos(a2) * R * 0.9, Math.sin(a2) * R * 0.9); ctx.stroke(); }
  ctx.fillStyle = '#D9DADB'; ctx.beginPath(); ctx.arc(0, 0, R * 0.27, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2B2E33';
  for (let i = 0; i < 5; i++) { const a2 = (i / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a2) * R * 0.16, Math.sin(a2) * R * 0.16, R * 0.035, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}
// Ruedas: dy[i] desplaza cada rueda (mm, + arriba) para los planos de suspensión.
function xWheels(o, { rot = 0, a = 1, wire = false, dy = [0, 0] } = {}) {
  [0, WB].forEach((x, i) => {
    const X = tX(o, x), Y = tY(o, AXY + dy[i]), r = TR * o.s;
    if (wire) { ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.stroke(); ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(X, Y, r * 0.62, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
    else drawXRim(X, Y, r, rot, a);
  });
}

// mode: 'solid' | 'xray' | 'wire'. internals: la mecánica (en los modos no sólidos). body: { dy, pitch } mueve la
// carrocería (mm y radianes, giro alrededor del centro de la batalla) sin mover las ruedas.
function drawXsara(t, o, opt = {}) {
  const { mode = 'solid', draw = 1, rot = 0, internals = null, shadow = 1, wheelsA = 1, color = COLOR.paper, lw = 2.6, bodyA = 0.14, wdy = [0, 0], bdy = 0, pitch = 0 } = opt;
  const c = ctx, s = o.s;
  if (shadow > 0 && mode !== 'wire') {
    c.save(); c.globalAlpha *= 0.55 * shadow;
    const g = c.createLinearGradient(0, o.gy - 6, 0, o.gy + 26);
    g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(tX(o, -800), o.gy - 6, 4400 * s, 32); c.restore();
  }
  const bodyT = () => { c.translate(tX(o, WB / 2), tY(o, 600)); c.rotate(-pitch); c.translate(-tX(o, WB / 2), -tY(o, 600) - bdy * s); };
  if (mode === 'wire') {
    c.save(); bodyT(); c.strokeStyle = color; c.lineWidth = lw; c.lineJoin = 'round'; c.lineCap = 'round';
    trace(c, poly(XSA.map(([x, y]) => [tX(o, x), tY(o, y)])), draw);
    c.globalAlpha *= 0.55 * clamp(draw * 2 - 1); c.lineWidth = lw * 0.7;
    for (const P of [X_GLASS_D, X_GLASS_Q, X_PLATE, X_HEAD]) { mmPath(o, P); c.stroke(); }
    for (const P of [...X_DOOR, ...X_LINES]) { mmPath(o, P, false); c.stroke(); }
    c.restore();
    internals?.();
    xWheels(o, { rot, a: clamp(draw * 2 - 1) * wheelsA, wire: true, dy: wdy });
    return;
  }
  if (mode === 'solid') xWheels(o, { rot, a: wheelsA, dy: wdy });
  if (internals && mode !== 'solid') internals();
  c.save(); bodyT();
  if (mode !== 'solid') c.globalAlpha *= bodyA;
  mmPath(o, XSA); c.fillStyle = mode === 'solid' ? XC.red : '#3A3E44'; c.fill();
  if (mode === 'solid') {
    c.save(); mmPath(o, XSA); c.clip();
    c.fillStyle = XC.black; mmPath(o, X_LIP); c.fill(); mmPath(o, X_SKIRT); c.fill();
    const g = c.createLinearGradient(0, tY(o, 1380), 0, tY(o, 150));
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.42, 'rgba(255,255,255,0)'); g.addColorStop(0.6, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.32)');
    c.fillStyle = g; c.fillRect(tX(o, -900), tY(o, 1500), 4600 * s, 1500 * s);
    for (const A2 of [XARCH_F, XARCH_R]) { c.strokeStyle = 'rgba(0,0,0,0.3)'; c.lineWidth = 7 * s / 0.33; c.beginPath(); c.arc(tX(o, A2.x), tY(o, A2.y), (A2.r + 12) * s, Math.PI * 1.05, Math.PI * 1.95); c.stroke(); }
    c.strokeStyle = 'rgba(0,0,0,0.34)'; c.lineWidth = Math.max(1, 2.2 * s / 0.33);
    for (const P of [...X_DOOR, ...X_LINES]) { mmPath(o, P, false); c.stroke(); }
    c.fillStyle = 'rgba(0,0,0,0.42)'; mmPath(o, smooth(XPS([[632, 166], [640, 162], [676, 163], [680, 170], [672, 175], [638, 175], [632, 166]]), 2)); c.fill();
    c.restore();
    c.fillStyle = XC.black; mmPath(o, X_GH); c.fill();
    c.fillStyle = XC.glass; mmPath(o, X_GLASS_D); c.fill(); mmPath(o, X_GLASS_Q); c.fill();
    c.save(); mmPath(o, X_GLASS_D); c.clip(); c.fillStyle = 'rgba(255,255,255,0.07)'; mmPath(o, XPS([[520, 130], [570, 130], [640, 20], [590, 20]])); c.fill(); c.restore();
    c.fillStyle = XC.white; mmPath(o, X_ROOF); c.fill();
    c.fillStyle = XC.yellow; for (const P of X_YEL) { mmPath(o, P); c.fill(); }
    c.fillStyle = '#EDEDE8'; mmPath(o, X_HEAD); c.fill(); c.strokeStyle = 'rgba(0,0,0,0.4)'; c.lineWidth = 1.2; c.stroke();
    c.fillStyle = '#7E1712'; mmPath(o, X_TAIL); c.fill();
    c.fillStyle = XC.black; mmPath(o, X_MIRROR); c.fill();
    mmPath(o, X_PLATE); c.fillStyle = XC.black; c.fill(); c.strokeStyle = 'rgba(255,255,255,0.12)'; c.lineWidth = 1.4; c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.5; mmPath(o, XSA); c.stroke();
  } else {
    c.globalAlpha = 1; c.strokeStyle = 'rgba(232,233,230,0.85)'; c.lineWidth = 2.2; mmPath(o, XSA); c.stroke(); mmPath(o, X_PLATE); c.stroke();
    c.globalAlpha = 0.45; mmPath(o, X_GLASS_D); c.stroke(); mmPath(o, X_GLASS_Q); c.stroke(); for (const P of X_DOOR) { mmPath(o, P, false); c.stroke(); }
  }
  c.restore();
  if (mode !== 'solid') xWheels(o, { rot, a: wheelsA * 0.8, wire: true, dy: wdy });
}

// ---------------------------------------------------------------------------
// Vista frontal (de la lámina: anchura 1.770 mm). Coordenadas propias: x desde el eje del coche, y desde el suelo.
// roll: balanceo de la carrocería (rad) alrededor del centro de balanceo; lift: [izq, der] subida de cada rueda.
const FK = 1770 / 458;
const FP = (px, py) => [(px - 239) * FK, (350 - py) * FK];
const FPS = (pts) => pts.map(([x, y]) => FP(x, y));
const F_BODY = smooth(FPS([[12, 312], [10, 140], [26, 126], [62, 120], [100, 32], [128, 16], [239, 13], [350, 16], [378, 32], [416, 120], [452, 126], [468, 140], [466, 312]]), 3);
const F_WS = FPS([[70, 118], [108, 32], [370, 32], [408, 118]]);
const F_ROOFW = FPS([[110, 30], [130, 16], [348, 16], [368, 30]]);
const TRACK = 1560;
function drawXsaraFront(t, cx, gy, s, { roll = 0, lift = [0, 0], xray = 0, internals = null, a = 1 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  const P = (x, y) => [cx + x * s, gy - y * s];
  const path = (pts, close = true) => { c.beginPath(); pts.forEach(([x, y], i) => { const [X, Y] = P(x, y); i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); if (close) c.closePath(); };
  // Sombra.
  c.save(); c.globalAlpha *= 0.5; const g = c.createRadialGradient(cx, gy, 10, cx, gy, 1000 * s); g.addColorStop(0, 'rgba(0,0,0,0.8)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(cx - 1100 * s, gy - 30 * s, 2200 * s, 90 * s); c.restore();
  // Ruedas (neumático visto de frente).
  [-1, 1].forEach((sd, i) => {
    const wx = sd * TRACK / 2, wy = TR + lift[i];
    c.fillStyle = '#101113'; rr(c, cx + (wx - 115) * s, gy - (wy + TR) * s, 230 * s, 2 * TR * s, 40 * s); c.fill();
    c.fillStyle = '#25282C'; for (let k = 0; k < 9; k++) c.fillRect(cx + (wx - 115) * s, gy - (wy + TR - k * 68) * s, 230 * s, 14 * s);
  });
  internals?.(P);
  c.save();
  const [rx, ry] = P(0, 520);
  c.translate(rx, ry); c.rotate(roll); c.translate(-rx, -ry);
  c.globalAlpha *= xray ? 0.16 : 1;
  path(F_BODY); c.fillStyle = xray ? '#3A3E44' : XC.red; c.fill();
  if (!xray) {
    c.save(); path(F_BODY); c.clip();
    const g2 = c.createLinearGradient(0, gy - 1300 * s, 0, gy); g2.addColorStop(0, 'rgba(255,255,255,0.08)'); g2.addColorStop(0.55, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,0.35)'); c.fillStyle = g2; c.fillRect(cx - 1000 * s, gy - 1500 * s, 2000 * s, 1500 * s);
    c.restore();
    c.fillStyle = XC.glass; path(F_WS); c.fill();
    c.fillStyle = XC.white; path(F_ROOFW); c.fill();
    c.fillStyle = 'rgba(255,255,255,0.06)'; path(FPS([[180, 118], [230, 118], [300, 32], [250, 32]])); c.fill();
    c.fillStyle = '#ECECE6'; for (const ex of [90, 388]) { const [X, Y] = P((ex - 239) * FK, 150 * FK); c.beginPath(); c.ellipse(X, Y, 36 * FK * s, 25 * FK * s, 0, 0, Math.PI * 2); c.fill(); }
    c.fillStyle = '#2A2C30'; { const [X, Y] = P(-105 * FK, 160 * FK); rr(c, X, Y, 210 * FK * s, 34 * FK * s, 12 * FK * s); c.fill(); }
    c.fillStyle = XC.black; { const [X, Y] = P(-134 * FK, 108 * FK); rr(c, X, Y, 268 * FK * s, 58 * FK * s, 18 * FK * s); c.fill(); }
    c.fillStyle = '#16171A'; path(FPS([[16, 300], [462, 300], [462, 312], [16, 312]])); c.fill();
    c.fillStyle = XC.black; path(FPS([[4, 128], [22, 116], [36, 118], [30, 136], [8, 140]])); c.fill(); path(FPS([[474, 128], [456, 116], [442, 118], [448, 136], [470, 140]])); c.fill();
  } else {
    c.globalAlpha = a; c.strokeStyle = 'rgba(232,233,230,0.85)'; c.lineWidth = 2.2; path(F_BODY); c.stroke(); c.globalAlpha = a * 0.45; path(F_WS); c.stroke();
  }
  c.restore();
  c.restore();
}

// ---------------------------------------------------------------------------
// Planta (de la lámina, a escala real: 4.167 × 1.770 mm). x hacia delante desde el eje trasero, y a la izquierda.
const PX = (px, py) => [(px - 15) * 3.79 - 700, (278 - py) * (1770 / 535)];
const PXS = (pts) => pts.map(([x, y]) => PX(x, y));
const P_HALF = [[15, 278], [15, 150], [18, 90], [28, 55], [62, 26], [200, 15], [450, 11], [750, 18], [820, 25], [950, 42], [1030, 72], [1085, 122], [1108, 190], [1115, 278]];
const P_BODY = PXS(smooth([...P_HALF, ...P_HALF.slice(0, -1).reverse().map(([x, y]) => [x, 556 - y])], 3));
const P_GLASS = [
  PXS([[86, 104], [222, 116], [222, 440], [86, 452]]),
  PXS([[600, 96], [735, 72], [790, 122], [795, 436], [735, 486], [600, 460]]),
];
const P_ROOF = PXS([[226, 120], [606, 120], [606, 436], [226, 436]]);
function drawXsaraTop(t, o, { xray = 0, a = 1, bodyA = 0.13 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  // Sombra suave.
  c.save(); c.globalAlpha *= 0.5; c.filter = 'blur(18px)'; c.fillStyle = '#000'; mmPath(o, P_BODY.map(([x, y]) => [x + 40, y - 50])); c.fill(); c.restore();
  if (xray) c.globalAlpha *= bodyA;
  mmPath(o, P_BODY); c.fillStyle = xray ? '#3A3E44' : XC.red; c.fill();
  if (!xray) {
    c.fillStyle = XC.white; mmPath(o, P_ROOF); c.fill();
    c.fillStyle = XC.glass; for (const P of P_GLASS) { mmPath(o, P); c.fill(); }
    c.fillStyle = XC.black; mmPath(o, PXS([[18, 70], [92, 70], [92, 486], [18, 486]])); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 1.5; mmPath(o, P_BODY); c.stroke();
  } else {
    c.globalAlpha = a; c.strokeStyle = 'rgba(232,233,230,0.85)'; c.lineWidth = 2.2; mmPath(o, P_BODY); c.stroke();
    c.globalAlpha = a * 0.4; for (const P of P_GLASS) { mmPath(o, P); c.stroke(); }
  }
  c.restore();
}
// En planta, el «y» del coche va hacia arriba de la pantalla (izquierda del coche): misma cámara que el perfil.
