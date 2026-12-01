
// ---------------------------------------------------------------------------
// Rally1 de perfil, en milímetros reales (x hacia el morro, y hacia arriba desde el suelo).
// Batalla 2.630, voladizos 835 / 645, alto 1.300 (1.380 con la toma de techo), rueda de 650 mm.
// Todo se dibuja en un sistema con escala s (px/mm) y suelo en gy.

const XF = 1315, XR = -1315, WR = 340, ARCH = 392;
const CARC = { body: '#1C1F24', body2: '#262A30', glass: '#0E1013', edge: 'rgba(232,233,230,0.92)', line: 'rgba(232,233,230,0.32)' };

function carT(o) {
  const { cx, gy, s } = o;
  return { X: (x) => cx + x * s, Y: (y) => gy - y * s, P: (x, y) => [cx + x * s, gy - y * s] };
}
// Recorre una lista de nodos [x, y] o ['q', cx, cy, x, y] o ['arc', cx, cy, r, a0, a1, ccw] en mm.
function mmPath(c, o, nodes, close = true) {
  const { X, Y } = carT(o);
  c.beginPath();
  nodes.forEach((n, i) => {
    if (n[0] === 'q') c.quadraticCurveTo(X(n[1]), Y(n[2]), X(n[3]), Y(n[4]));
    else if (n[0] === 'c') c.bezierCurveTo(X(n[1]), Y(n[2]), X(n[3]), Y(n[4]), X(n[5]), Y(n[6]));
    else if (n[0] === 'arc') c.arc(X(n[1]), Y(n[2]), n[3] * o.s, n[4], n[5], n[6]);
    else if (i === 0) c.moveTo(X(n[0]), Y(n[1]));
    else c.lineTo(X(n[0]), Y(n[1]));
  });
  if (close) c.closePath();
}
// Ángulos de pantalla para los pasos de rueda (el eje y de pantalla va hacia abajo).
const archA = (yCut) => Math.asin(clamp((yCut - WR) / ARCH, -1, 1));
const BODY = (() => {
  const a = archA(215); // corte del paso de rueda con la línea del faldón
  return [
    [2120, 140], ['q', 2185, 150, 2178, 250], // labio del splitter
    ['c', 2196, 360, 2190, 470, 2150, 580], // cara del paragolpes
    ['c', 2110, 680, 2060, 740, 1980, 770], // esquina del capó
    ['c', 1600, 830, 1150, 900, 860, 960], // capó
    ['c', 620, 1090, 380, 1230, 180, 1290], // parabrisas
    ['c', 0, 1316, -650, 1322, -1080, 1300], // techo
    ['c', -1170, 1294, -1230, 1280, -1290, 1255], // remate del techo
    ['c', -1500, 1160, -1690, 1060, -1830, 990], // portón
    ['c', -1890, 950, -1925, 880, -1940, 780], // trasera
    ['c', -1960, 620, -1968, 450, -1948, 320], // paragolpes trasero
    ['q', -1925, 215, -1830, 200], // difusor
    [XR - ARCH * Math.cos(a), 215],
    ['arc', XR, WR, ARCH, Math.PI + a, -a, false],
    [XF - ARCH * Math.cos(a), 215],
    ['arc', XF, WR, ARCH, Math.PI + a, -a, false],
    [2040, 165],
  ];
})();
const GLASS = [[820, 1000], ['c', 620, 1110, 400, 1220, 210, 1262], ['c', 0, 1284, -620, 1290, -1060, 1272], ['q', -1150, 1262, -1185, 1215], ['q', -1150, 1110, -1080, 1085], ['c', -500, 1050, 300, 1020, 820, 1000]];
// Toma de techo (perfil elevado sobre los asientos delanteros) y alerón trasero con su placa lateral.
const SCOOP = [[90, 1300], ['c', 70, 1340, 40, 1372, -20, 1378], [-330, 1372], ['q', -400, 1366, -430, 1316]];
const WING_PLATE = [[-1470, 1405], [-2075, 1418], ['q', -2112, 1416, -2112, 1385], [-2106, 1110], ['q', -2100, 1050, -2030, 1030], ['c', -1940, 1010, -1880, 1025, -1830, 1040], ['c', -1680, 1120, -1540, 1230, -1470, 1330]];
const WING_FOIL = [[-1540, 1392], ['c', -1620, 1420, -1870, 1424, -2050, 1398], ['q', -2072, 1392, -2050, 1382], ['c', -1870, 1364, -1650, 1362, -1540, 1392]];
const FLAP = [[-1940, 1352], ['q', -2020, 1366, -2070, 1346], [-2068, 1306], ['q', -2010, 1324, -1940, 1352]];

function strokeMM(c, o, nodes, width, color, close = false, dash = null) {
  mmPath(c, o, nodes, close);
  c.save(); c.strokeStyle = color; c.lineWidth = width; if (dash) c.setLineDash(dash); c.lineJoin = 'round'; c.lineCap = 'round'; c.stroke(); c.restore();
}
function fillMM(c, o, nodes, color) { mmPath(c, o, nodes, true); c.fillStyle = color; c.fill(); }

// Banda de color de la marca a lo largo del costado (rojo, naranja y amarillo del logotipo).
function liveryStripe(c, o, appear = 1) {
  if (appear <= 0) return;
  const cols = [COLOR.red, COLOR.fire, COLOR.yellow];
  c.save(); c.globalAlpha *= appear;
  mmPath(c, o, BODY, true); c.clip();
  cols.forEach((col, i) => {
    const y0 = 470 - i * 42;
    fillMM(c, o, [[2200, y0 + 150], ['c', 900, y0 + 60, -600, y0 + 30, -2000, y0 + 10], [-2000, y0 - 22], ['c', -600, y0 - 2, 900, y0 + 28, 2200, y0 + 118]], col);
  });
  c.restore();
}

// opts: mode 'solid' | 'xray' | 'wire'; draw: progreso del trazo (modo wire); wheelRot; details; parts (función que dibuja el interior).
function drawRally1(t, o) {
  const c = ctx;
  const { s } = o;
  const mode = o.mode ?? 'solid';
  const { X, Y } = carT(o);
  const lw = Math.max(1.5, 2.6 * s / 0.3);
  c.save(); c.globalAlpha *= o.appear ?? 1;
  // Sombra de contacto.
  if (mode === 'solid' && (o.shadow ?? 1) > 0) {
    const g = c.createRadialGradient(X(0), Y(0), 10, X(0), Y(0), 2300 * s);
    g.addColorStop(0, 'rgba(0,0,0,0.55)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.save(); c.translate(X(0), Y(0)); c.scale(1, 0.06); c.translate(-X(0), -Y(0));
    c.fillStyle = g; c.beginPath(); c.arc(X(0), Y(0), 2300 * s, 0, Math.PI * 2); c.fill(); c.restore();
  }
  const wheels = () => {
    for (const x of [XR, XF]) drawWheelSide(t, { cx: X(x), cy: Y(WR) + (o.susp ?? 0), R: WR * s, rimR: 228 * s, rot: o.wheelRot ?? 0, kind: o.tyre ?? 'street', appear: mode === 'solid' ? 1 : (o.wheelA ?? 0.35) });
  };
  if (mode === 'solid') {
    // Pasos de rueda: interior oscuro, rueda y luego carrocería.
    for (const x of [XR, XF]) { c.beginPath(); c.arc(X(x), Y(WR), (ARCH - 8) * s, 0, Math.PI * 2); c.fillStyle = '#08090B'; c.fill(); }
    wheels();
    // Carrocería con un sombreado vertical sutil (luz cenital).
    mmPath(c, o, BODY, true);
    const g = c.createLinearGradient(0, Y(1300), 0, Y(150));
    g.addColorStop(0, CARC.body2); g.addColorStop(0.55, CARC.body); g.addColorStop(1, '#14161A');
    c.fillStyle = g; c.fill();
    if (!o.street) liveryStripe(c, o, o.livery ?? 1);
    fillMM(c, o, GLASS, CARC.glass);
    // Reflejo diagonal del cristal.
    c.save(); mmPath(c, o, GLASS, true); c.clip();
    c.fillStyle = 'rgba(232,233,230,0.06)'; mmPath(c, o, [[520, 1300], [300, 1300], [-100, 900], [120, 900]], true); c.fill(); c.restore();
  } else {
    if (mode === 'xray') { mmPath(c, o, BODY, true); c.fillStyle = 'rgba(28,31,36,0.55)'; c.fill(); }
    wheels();
  }
  // Interior visible en rayos X (lo dibuja quien llama, en coordenadas de pantalla).
  if (mode !== 'solid' && o.parts) o.parts(carT(o));
  const edge = mode === 'solid' ? CARC.edge : COLOR.line;
  const P = o.draw ?? 1;
  if (P < 1) {
    // Trazado progresivo de la silueta.
    mmPath(c, o, BODY, true);
    c.save(); c.strokeStyle = edge; c.lineWidth = lw; c.setLineDash([P * 30000 * s, 1e6]); c.stroke(); c.restore();
  } else strokeMM(c, o, BODY, lw, edge, true);
  const det = (o.details ?? 1) * clamp(P * 1.2 - 0.2);
  if (det > 0) {
    c.save(); c.globalAlpha *= det;
    strokeMM(c, o, GLASS, lw * 0.8, mode === 'solid' ? 'rgba(232,233,230,0.5)' : COLOR.line, true);
    // Montante B y líneas de puertas.
    strokeMM(c, o, [[-250, 1286], ['q', -235, 1160, -240, 1050]], lw * 2.2, mode === 'solid' ? '#0B0C0E' : CARC.line);
    strokeMM(c, o, [[830, 990], ['c', 850, 760, 880, 460, 860, 240]], lw * 0.6, CARC.line);
    strokeMM(c, o, [[-240, 1050], [-240, 225]], lw * 0.6, CARC.line);
    strokeMM(c, o, [[-1090, 1080], ['c', -1060, 900, -950, 760, -930, 690]], lw * 0.6, CARC.line);
    const R1 = !o.street;
    // Faldón lateral y labio del splitter.
    strokeMM(c, o, [[-900, 215], [900, 215]], lw * 1.6, edge);
    if (R1) strokeMM(c, o, [[1900, 152], [2140, 140]], lw * 1.4, edge);
    // Pasos de rueda ensanchados (labio).
    if (R1) for (const x of [XR, XF]) { c.beginPath(); c.arc(X(x), Y(WR), (ARCH + 30) * s, Math.PI * 1.08, Math.PI * 1.92); c.strokeStyle = edge; c.lineWidth = lw * 1.2; c.stroke(); }
    // Faro, piloto, toma del paragolpes y canards.
    fillMM(c, o, [[2100, 700], ['q', 1960, 745, 1800, 765], ['q', 1810, 722, 1860, 705], ['q', 1990, 680, 2110, 655]], mode === 'solid' ? 'rgba(232,233,230,0.8)' : CARC.line);
    fillMM(c, o, [[-1915, 930], ['q', -1870, 960, -1830, 985], [-1830, 905], ['q', -1880, 890, -1928, 860]], mode === 'solid' ? COLOR.red : CARC.line);
    fillMM(c, o, [[2183, 290], [2190, 450], ['q', 2120, 452, 2060, 440], ['q', 2050, 350, 2070, 290]], mode === 'solid' ? '#08090B' : 'rgba(232,233,230,0.12)');
    if (R1) { strokeMM(c, o, [[2170, 510], [2050, 535]], lw * 1.2, edge); strokeMM(c, o, [[2160, 590], [2075, 610]], lw * 1.2, edge); }
    // Retrovisor.
    fillMM(c, o, [[760, 1060], ['q', 700, 1110, 630, 1100], [630, 1035], ['q', 700, 1025, 760, 1040]], mode === 'solid' ? CARC.body2 : 'rgba(0,0,0,0)');
    strokeMM(c, o, [[760, 1060], ['q', 700, 1110, 630, 1100], [630, 1035], ['q', 700, 1025, 760, 1040]], lw * 0.7, edge, true);
    // Rejillas del capó (vistas de perfil: lamas inclinadas).
    if (R1) for (let k = 0; k < 6; k++) { const x = 1660 - k * 85, y = 822 + (1660 - x) * 0.165; fillMM(c, o, [[x, y], [x - 55, y + 9], [x - 62, y + 34], [x - 4, y + 25]], o.louvres ?? (mode === 'solid' ? '#08090B' : CARC.line)); strokeMM(c, o, [[x - 4, y + 25], [x - 62, y + 34]], lw * 0.7, mode === 'solid' ? 'rgba(232,233,230,0.55)' : CARC.line); }
    if (R1) {
    // Toma de la aleta trasera (sobre el paso de rueda).
    fillMM(c, o, [[-1540, 860], ['q', -1600, 905, -1700, 900], [-1690, 855], ['q', -1610, 850, -1540, 860]], o.fenderIntake ?? (mode === 'solid' ? '#08090B' : CARC.line));
    // Toma lateral trasera (delante del paso de rueda trasero).
    fillMM(c, o, [[-760, 700], ['q', -800, 760, -880, 760], [-880, 650], ['q', -810, 650, -760, 700]], o.sideIntake ?? (mode === 'solid' ? '#08090B' : CARC.line));
    // Toma de techo, alerón y difusor.
    fillMM(c, o, SCOOP, mode === 'solid' ? CARC.body2 : 'rgba(0,0,0,0)');
    strokeMM(c, o, SCOOP, lw, o.scoopEdge ?? edge);
    fillMM(c, o, [[-20, 1376], [-20, 1306], ['q', 40, 1306, 90, 1300]], mode === 'solid' ? '#08090B' : 'rgba(0,0,0,0)');
    c.save(); c.globalAlpha *= mode === 'solid' ? 0.92 : 0.6;
    fillMM(c, o, WING_PLATE, mode === 'solid' ? CARC.body2 : 'rgba(28,31,36,0.3)'); c.restore();
    strokeMM(c, o, WING_PLATE, lw, edge, true);
    fillMM(c, o, WING_FOIL, mode === 'solid' ? '#0E1013' : 'rgba(232,233,230,0.2)'); strokeMM(c, o, WING_FOIL, lw * 0.8, edge, true);
    fillMM(c, o, FLAP, mode === 'solid' ? '#0E1013' : 'rgba(232,233,230,0.2)'); strokeMM(c, o, FLAP, lw * 0.8, edge, true);
    strokeMM(c, o, [[-1600, 1380], [-1580, 1205]], lw * 1.3, edge);
    }
    for (let k = 0; k < 4; k++) strokeMM(c, o, [[-1950 + k * 30, 300 - k * 22], [-1790 + k * 20, 190]], lw * 0.6, CARC.line);
    c.restore();
  }
  c.restore();
}

// Contorno superior de la carrocería (para las líneas de corriente), en mm.
const TOP_RAW = [[-2600, 900], [-2110, 1300], [-2075, 1418], [-1470, 1405], [-1290, 1340], [-1080, 1300], [-330, 1372], [-20, 1378], [90, 1300], [180, 1290], [600, 1070], [860, 960], [1500, 850], [1980, 770], [2150, 580], [2190, 330], [2300, 260], [3200, 200]];
function topAt(x) {
  if (x <= TOP_RAW[0][0]) return TOP_RAW[0][1];
  for (let i = 1; i < TOP_RAW.length; i++) if (x <= TOP_RAW[i][0]) { const [x0, y0] = TOP_RAW[i - 1], [x1, y1] = TOP_RAW[i]; return lerp(y0, y1, (x - x0) / (x1 - x0)); }
  return TOP_RAW.at(-1)[1];
}
// Línea de corriente sobre el coche: el contorno suavizado más un desplazamiento que crece con la distancia.
const streamCache = new Map();
function streamline(d, { x0 = -3400, x1 = 3400, wake = 1 } = {}) {
  const key = `${d}|${x0}|${x1}|${wake}`;
  if (streamCache.has(key)) return streamCache.get(key);
  const pts = [];
  const rad = 160 + d * 0.9;
  for (let x = x1; x >= x0; x -= 30) {
    let acc = 0, wsum = 0;
    for (let k = -8; k <= 8; k++) { const w = Math.exp(-(k * k) / 18); acc += topAt(x + (k / 8) * rad * 2) * w; wsum += w; }
    let y = acc / wsum + d * (1 - 0.35 * Math.exp(-d / 500));
    // Estela: detrás del coche las líneas bajas caen y se abren.
    if (x < -1960) y -= wake * (x + 1960) * -0.12 * Math.exp(-d / 300);
    pts.push([x, y]);
  }
  streamCache.set(key, pts);
  return pts;
}
// Dibuja una línea de corriente en pantalla con trazos que avanzan (velocidad local por color).
function drawStream(t, o, pts, { color = COLOR.blue, width = 3, speed = 1, appear = 1, dash = [28, 26], phase = 0, reveal = 1 } = {}) {
  if (appear <= 0) return;
  const { X, Y } = carT(o);
  const c = ctx;
  const n = Math.max(2, Math.floor(pts.length * clamp(reveal)));
  c.save(); c.globalAlpha *= appear; c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round';
  c.beginPath(); c.moveTo(X(pts[0][0]), Y(pts[0][1]));
  for (let i = 1; i < n; i++) c.lineTo(X(pts[i][0]), Y(pts[i][1]));
  c.globalAlpha *= 0.22; c.stroke(); c.globalAlpha /= 0.22;
  c.setLineDash(dash); c.lineDashOffset = -(t * 260 * speed) - phase; c.stroke();
  c.restore();
}
