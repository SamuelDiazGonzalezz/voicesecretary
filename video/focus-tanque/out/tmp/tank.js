// ---------------------------------------------------------------------------
// Componentes del sistema: circuito de admisión con anti-lag y depósito, depósito de titanio en perspectiva,
// presión y temperatura a lo largo del tubo.

// Tubo de circuito con flujo animado y color de presión. pts en px.
function pipeRun(t, pts, { w = 26, col = '#8E9399', flow = 0, flowCol = COLOR.blue, speed = 1, a = 1, rev = false, draw = 1 } = {}) {
  if (draw <= 0) return;
  const c = ctx, P = poly(pts);
  c.save(); c.globalAlpha *= a; c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = '#2A2D31'; c.lineWidth = w + 6; trace(c, P, draw);
  c.strokeStyle = col; c.lineWidth = w; trace(c, P, draw);
  c.restore();
  if (flow > 0 && draw >= 1) flowLine(rev ? poly([...pts].reverse()) : P, t, { color: flowCol, width: Math.max(4, w * 0.28), amount: flow * a, speed });
}
function boxNode(x, y, w, h, title, { a = 1, col = COLOR.ink2, stroke = COLOR.paper, hl = false, sub = null } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  rr(c, x - w / 2, y - h / 2, w, h, 14); c.fillStyle = col; c.fill(); c.strokeStyle = hl ? COLOR.yellow : stroke; c.lineWidth = hl ? 4 : 2.5; c.stroke();
  c.restore();
  label(ctx, title, x, y + h / 2 + 40, hl ? COLOR.yellow : DIM, a, { size: 22, spacing: 6, weight: 800, align: 'center' });
  if (sub) label(ctx, sub, x, y + h / 2 + 70, DIM, a, { size: 20, spacing: 0, weight: 600, align: 'center' });
}
// Mariposa en un tubo horizontal: apertura 0 (cerrada) a 1 (abierta).
function butterfly(x, y, r, open, a = 1, col = COLOR.paper) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.translate(x, y);
  c.strokeStyle = '#2A2D31'; c.lineWidth = 8; c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke();
  c.rotate(lerp(Math.PI / 2, 0.08, open)); c.fillStyle = col; rr(c, -5, -r + 4, 10, 2 * r - 8, 4); c.fill();
  c.restore();
}

// Circuito: compresor → intercooler → mariposa → motor; anti-lag; y (opcional) la válvula hacia el depósito.
// st: { thr (mariposa 0..1), als (anti-lag 0..1), valve (válvula al depósito 0..1), toTank, fromTank, tank (presión 0..1), showTank, a }
const CIRC = { comp: [420, 560], ic: [760, 380], thr: [1180, 380], eng: [1500, 520], tank: [1140, 680], valve: [940, 680], turb: [420, 820] };
function drawCircuit(t, st = {}) {
  const { thr = 1, als = 0, valve = 0, toTank = 0, fromTank = 0, tank = 0, showTank = 0, a = 1, press = 0 } = st;
  const C2 = CIRC;
  const pc = (k) => k < 0.5 ? COLOR.blue : k < 0.8 ? COLOR.yellow : COLOR.red;
  // Compresor → intercooler → mariposa → motor (presión de soplado: más amarilla/roja cuanto más acumula).
  pipeRun(t, [C2.comp, [C2.comp[0], C2.ic[1]], C2.ic], { flow: 0.8 * a, flowCol: COLOR.blue, a });
  pipeRun(t, [C2.ic, C2.thr], { flow: 0.8 * a, flowCol: pc(press), a });
  pipeRun(t, [C2.thr, [C2.eng[0], C2.thr[1]], C2.eng], { flow: thr * a, flowCol: COLOR.blue, a, speed: lerp(0.3, 1.2, thr) });
  // Escape → turbina (con el anti-lag, llamas y gases calientes que siguen moviendo la turbina).
  pipeRun(t, [C2.eng, [C2.eng[0], C2.turb[1]], C2.turb], { col: '#6B5E55', flow: lerp(0.3, 1, Math.max(thr, als)) * a, flowCol: als > 0.3 ? COLOR.red : COLOR.fire, a });
  pipeRun(t, [C2.turb, C2.comp], { col: '#55595F', w: 14, a });
  // Rama al depósito, gobernada por la válvula.
  if (showTank > 0) {
    pipeRun(t, [[C2.valve[0], C2.ic[1]], C2.valve, [C2.tank[0] - 150, C2.tank[1]]], { w: 18, col: '#A9AEB4', a: a * showTank, flow: toTank, flowCol: COLOR.yellow, speed: 0.8 });
    if (fromTank > 0) pipeRun(t, [[C2.tank[0] - 150, C2.tank[1]], C2.valve, [C2.valve[0], C2.ic[1]]], { w: 18, col: '#A9AEB4', a: a * showTank, flow: fromTank, flowCol: COLOR.fire, speed: 1.3 });
    butterfly(C2.valve[0], C2.valve[1], 30, valve, a * showTank, COLOR.yellow);
    label(ctx, 'VÁLVULA', C2.valve[0] - 50, C2.valve[1] + 8, COLOR.yellow, a * showTank, { size: 20, spacing: 6, weight: 800, align: 'right' });
    // Depósito con su presión.
    const [x, y] = C2.tank, w = 300, h = 120;
    ctx.save(); ctx.globalAlpha *= a * showTank;
    rr(ctx, x - w / 2, y - h / 2, w, h, 18); ctx.fillStyle = '#5E636A'; ctx.fill();
    ctx.save(); rr(ctx, x - w / 2, y - h / 2, w, h, 18); ctx.clip();
    ctx.fillStyle = `rgba(233,168,37,${0.2 + 0.6 * tank})`; ctx.fillRect(x - w / 2, y + h / 2 - h * tank, w, h * tank); ctx.restore();
    rr(ctx, x - w / 2, y - h / 2, w, h, 18); ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    label(ctx, 'DEPÓSITO', x, y + h / 2 + 40, COLOR.yellow, a * showTank, { size: 22, spacing: 6, weight: 800, align: 'center' });
  }
  // Nodos.
  ctx.save(); ctx.globalAlpha *= a;
  ctx.fillStyle = COLOR.ink2; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3;
  for (const p of [C2.comp, C2.turb]) { ctx.beginPath(); ctx.arc(p[0], p[1], 66, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); }
  ctx.restore();
  const spin = t * lerp(4, 9, Math.max(thr, als));
  drawWheel(spin, 0, C2.comp[0], C2.comp[1], 50, a, { housing: false, blades: 10 });
  drawWheel(spin, 0, C2.turb[0], C2.turb[1], 50, a, { housing: false, blades: 10, hot: als * 0.8 });
  label(ctx, 'COMPRESOR', C2.comp[0] - 100, C2.comp[1] + 8, DIM, a, { size: 20, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'TURBINA', C2.turb[0] - 100, C2.turb[1] + 8, als > 0.3 ? COLOR.red : DIM, a, { size: 20, spacing: 6, weight: 800, align: 'right' });
  boxNode(C2.ic[0], C2.ic[1], 170, 110, 'INTERCOOLER', { a });
  butterfly(C2.thr[0], C2.thr[1], 30, thr, a);
  label(ctx, 'MARIPOSA', C2.thr[0], C2.thr[1] - 60, thr < 0.3 ? COLOR.red : DIM, a, { size: 20, spacing: 6, weight: 800, align: 'center' });
  boxNode(C2.eng[0], C2.eng[1], 240, 200, 'MOTOR', { a });
  for (let i = 0; i < 4; i++) { ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = 'rgba(232,233,230,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(C2.eng[0] - 75 + i * 50, C2.eng[1], 18, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  // Llamas del anti-lag en el colector de escape.
  if (als > 0.05) {
    const R = rng(Math.floor(t * 24));
    ctx.save(); ctx.globalAlpha *= a * als;
    for (let k = 0; k < 14; k++) { const yy = lerp(C2.eng[1] + 110, C2.turb[1] - 20, R()); ctx.fillStyle = k % 2 ? COLOR.fire : COLOR.yellow; ctx.beginPath(); ctx.arc(C2.eng[0] + (R() - 0.5) * 18, yy, 5 + R() * 6, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
}

// Depósito de titanio en perspectiva (caja soldada de planchas de 2 mm), con despiece opcional de las planchas.
function drawTankBox(t, { cx, cy, s = 1, a = 1, explode = 0, fill = 0, seams = 1, cut = 0 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  const L = 900 * s, Hh = 260 * s, D = 220 * s;     // largo, alto, fondo (en px)
  const ox = D * 0.62, oy = -D * 0.36;               // proyección oblicua del fondo
  const e = ease.inOut(clamp(explode)) * 80 * s;
  const x0 = cx - L / 2, y0 = cy - Hh / 2;
  const tiGrad = (xa, xb) => { const g = c.createLinearGradient(xa, 0, xb, 0); g.addColorStop(0, '#6E737A'); g.addColorStop(0.5, '#A7ACB2'); g.addColorStop(1, '#73787F'); return g; };
  // Cara superior.
  c.beginPath(); c.moveTo(x0, y0 - e); c.lineTo(x0 + L, y0 - e); c.lineTo(x0 + L + ox, y0 + oy - e); c.lineTo(x0 + ox, y0 + oy - e); c.closePath();
  c.fillStyle = '#8E949B'; c.fill(); c.strokeStyle = 'rgba(11,12,14,0.5)'; c.lineWidth = 1.5; c.stroke();
  // Cara lateral derecha.
  c.beginPath(); c.moveTo(x0 + L + e, y0); c.lineTo(x0 + L + ox + e, y0 + oy); c.lineTo(x0 + L + ox + e, y0 + oy + Hh); c.lineTo(x0 + L + e, y0 + Hh); c.closePath();
  c.fillStyle = '#5E636A'; c.fill(); c.stroke();
  // Cara frontal (con corte para ver el aire comprimido).
  c.beginPath(); c.rect(x0, y0, L, Hh); c.fillStyle = tiGrad(x0, x0 + L); c.fill(); c.stroke();
  if (cut > 0) {
    c.save(); c.globalAlpha *= cut; c.beginPath(); c.rect(x0 + 16 * s, y0 + 16 * s, L - 32 * s, Hh - 32 * s); c.fillStyle = COLOR.ink; c.fill();
    // Moléculas de aire: más densas cuanto mayor es la presión (posiciones con semilla).
    const R = rng(77); const n = Math.round(30 + 220 * clamp(fill));
    c.fillStyle = fill > 0.6 ? COLOR.yellow : COLOR.blue;
    for (let i = 0; i < n; i++) { const px = x0 + 24 * s + R() * (L - 48 * s), py = y0 + 24 * s + R() * (Hh - 48 * s); const jx = Math.sin(t * 3 + i) * 3 * s; c.beginPath(); c.arc(px + jx, py, 3.2 * s + 1, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  // Cordones de soldadura y tabiques internos.
  if (seams > 0) {
    c.save(); c.globalAlpha *= seams; c.strokeStyle = '#C9B48A'; c.lineWidth = 3 * s + 1; c.setLineDash([5 * s + 2, 4 * s + 1]);
    for (const f of [1 / 3, 2 / 3]) { c.beginPath(); c.moveTo(x0 + L * f, y0); c.lineTo(x0 + L * f, y0 + Hh); c.stroke(); c.beginPath(); c.moveTo(x0 + L * f, y0 - e); c.lineTo(x0 + L * f + ox, y0 + oy - e); c.stroke(); }
    c.beginPath(); c.moveTo(x0, y0); c.lineTo(x0 + L, y0); c.stroke(); c.beginPath(); c.moveTo(x0 + L, y0); c.lineTo(x0 + L, y0 + Hh); c.stroke();
    c.restore();
  }
  // Toma del tubo de 30 mm.
  c.fillStyle = '#A9AEB4'; c.beginPath(); c.ellipse(x0 + L * 0.08, y0 + Hh * 0.5, 22 * s, 30 * s, 0, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(11,12,14,0.5)'; c.stroke();
  c.fillStyle = COLOR.ink; c.beginPath(); c.ellipse(x0 + L * 0.08, y0 + Hh * 0.5, 12 * s, 17 * s, 0, 0, Math.PI * 2); c.fill();
  c.restore();
  return { x0, y0, L, Hh, ox, oy };
}
