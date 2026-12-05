// ---------------------------------------------------------------------------
// Escenas: el motor, los números, el recuento de los 200, la zona gris, 1983 y cierre.

// Turbo frente a compresor: presión de soplado tras pisar el acelerador.
function sLag(t, s0, s1) {
  bg(); dots(0.03);
  const x = 860, y = 300, w = 900, h = 480;
  const ap = prog(t, s0 + 0.1, s0 + 0.7);
  axes(x, y, w, h, ap, { xl: 'TIEMPO', yl: 'PRESIÓN DE SOPLADO' });
  const step = 0.12;
  refLine(x + w * step, y, x + w * step, y + h, prog(t, s0 + 0.4, s0 + 0.9), 'rgba(232,233,230,0.5)', 'ACELERADOR', { size: 20, dx: 10, dy: 14 });
  const turbo = (u) => u < step ? 0.05 : 0.05 + 0.85 * ease.inOut(clamp((u - step - 0.28) / 0.42));
  const vol = (u) => u < step ? 0.05 : 0.05 + 0.85 * ease.outExpo(clamp((u - step) / 0.06));
  const dp = prog(t, s0 + 0.8, s0 + 3.2);
  plot(x, y, w, h, turbo, dp, 'rgba(232,233,230,0.55)', 5, { dash: [12, 10] });
  plot(x, y, w, h, vol, dp, COLOR.yellow, 6);
  // Hueco del turbo lag.
  const lg = ease.out(prog(t, s0 + 2.6, s0 + 3.2));
  if (lg > 0) {
    ctx.save(); ctx.globalAlpha = lg * 0.18; ctx.fillStyle = COLOR.red;
    ctx.beginPath(); ctx.moveTo(x + w * step, y + h - 0.05 * h);
    for (let i = 0; i <= 60; i++) { const u = step + (0.7 - step) * i / 60; ctx.lineTo(x + u * w, y + h - vol(u) * h); }
    for (let i = 60; i >= 0; i--) { const u = step + (0.7 - step) * i / 60; ctx.lineTo(x + u * w, y + h - turbo(u) * h); }
    ctx.closePath(); ctx.fill(); ctx.restore();
    label(ctx, 'TURBO LAG', x + w * 0.36, y + h * 0.42, COLOR.red, lg, { size: 26, spacing: 7, weight: 800, align: 'center' });
  }
  label(ctx, 'COMPRESOR', x + w - 10, y + h * 0.1 - 20, COLOR.yellow, prog(t, s0 + 2.0, s0 + 2.5), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'TURBO', x + w - 10, y + h * 0.22 + 26, DIM, prog(t, s0 + 2.8, s0 + 3.3), { size: 22, spacing: 6, weight: 800, align: 'right' });
  side(t, 'DESCARTADO', ['El turbo', 'tradicional'], s0 + 0.3, { y: 450, size: 96, maxW: 600 });
}

// Volumex de Abarth: compresor volumétrico mecánico movido por correa.
function sRoots(t, s0, s1) {
  bg(); dots(0.03);
  const ap = ease.outExpo(prog(t, s0, s0 + 0.7));
  const th = spinRot(t, s0, 0.3, 1.6, 2.0);
  drawRoots(t, { cx: 1300, cy: 560, s: lerp(0.9, 1.15, ap), a: ap, th, speed: lerp(0.4, 1.6, clamp((t - s0) / 2)), air: ap });
  label(ctx, 'ENTRA EL AIRE', 1300, 560 + 300, COLOR.blue, prog(t, s0 + 1.0, s0 + 1.5), { size: 22, spacing: 7, weight: 800, align: 'center' });
  label(ctx, 'SALE A PRESIÓN', 1300, 560 - 290, COLOR.paper, prog(t, s0 + 1.3, s0 + 1.8), { size: 22, spacing: 7, weight: 800, align: 'center' });
  tag(t, 'COMPRESOR VOLUMÉTRICO MECÁNICO', M, 430, s0 + 0.2);
  lines(t, ['Volumex'], M, 560, 140, 140, s0 + 0.35);
  label(ctx, 'desarrollado por Abarth', M, 650, DIM, prog(t, at(43, 0.5), at(43, 1.0)), { size: 40, spacing: 0, weight: 600 });
}

// Factor 1,4: la cilindrada «crece» a efectos del reglamento.
function sFactor(t, s0, s1) {
  bg(); dots(0.03);
  const base = 260, k = ease.inOut(prog(t, at(45, 4.2), at(45, 5.6)));
  const s = lerp(1, Math.sqrt(1.4), k);
  const cx = 1340, cy = 600;
  // Bloque de volumen real (sólido) y su equivalente reglamentario (contorno).
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.2, s0 + 0.7));
  ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 4; ctx.setLineDash([12, 8]);
  ctx.strokeRect(cx - base * s / 2, cy - base * s / 2, base * s, base * s);
  ctx.setLineDash([]); ctx.fillStyle = '#3A3D42'; ctx.fillRect(cx - base / 2, cy - base / 2, base, base);
  ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3; ctx.strokeRect(cx - base / 2, cy - base / 2, base, base);
  ctx.restore();
  label(ctx, 'CILINDRADA REAL', cx, cy + 8, COLOR.paper, prog(t, s0 + 0.5, s0 + 1.0), { size: 22, spacing: 6, weight: 800, align: 'center' });
  label(ctx, '× 1,4 PARA EL REGLAMENTO', cx, cy - base * s / 2 - 30, COLOR.yellow, prog(t, at(45, 4.6), at(45, 5.2)), { size: 24, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'MOTORES SOBREALIMENTADOS', M, 400, s0 + 0.2);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.4, s0 + 0.9));
  ctx.font = FONT.display(800, 200); ctx.fillStyle = COLOR.paper; ctx.fillText('× 1,4', M - 6, 620); ctx.restore();
  label(ctx, 'factor de multiplicación', M, 700, DIM, prog(t, s0 + 1.0, s0 + 1.5), { size: 40, spacing: 0, weight: 600 });
}

// Si superaba el límite: el coche estaría obligado a pesar mucho más (lastre sobre la báscula).
function sWeight(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1220, 0, 1180, 820, 0.26);
  // Báscula.
  ctx.fillStyle = '#2A2D31'; ctx.fillRect(tX(o, -700), o.gy, (WB + 1400 + 1500) * o.s, 26);
  ctx.fillStyle = COLOR.paper; ctx.fillRect(tX(o, -700), o.gy, (WB + 2900) * o.s, 3);
  const drops = 4;
  let sink = 0;
  for (let i = 0; i < drops; i++) {
    const t0 = at(46, 2.2) + i * 0.55;
    const p = ease.inExpo(prog(t, t0, t0 + 0.42));
    if (p <= 0) continue;
    const land = t >= t0 + 0.42;
    if (land) sink += 1;
    const x = tX(o, 800 + i * 260), y0 = 60, y1 = tY(o, 1180) - 70 - i * 0;
    const y = lerp(y0, tY(o, 1180) - 66 - (i % 2) * 64, p);
    ctx.fillStyle = '#55595F'; ctx.fillRect(x - 60, y, 120, 60); ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2; ctx.strokeRect(x - 60, y, 120, 60);
    label(ctx, 'LASTRE', x, y + 38, COLOR.paper, 1, { size: 16, spacing: 4, weight: 800, align: 'center' });
  }
  const s = 10 * sink;
  drawL037(t, { ...o, gy: o.gy }, { mode: 'solid', livery: 'martini', travelF: -s * 0.4, travelR: -s * 0.4 });
  // Aguja de peso.
  const gx = W - M - 120, gy = 360, gr = 110;
  const v = 0.25 + 0.17 * sink + 0.03 * Math.sin(t * 9) * (sink > 0 && sink < drops ? 1 : 0);
  arcGauge(t, gx, gy, gr, v, 1, ease.out(prog(t, s0 + 0.3, s0 + 0.8)), 8, sink > 2 ? COLOR.red : COLOR.yellow);
  label(ctx, 'PESO MÍNIMO', gx, gy + gr + 40, DIM, prog(t, s0 + 0.4, s0 + 0.9), { size: 22, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'SI SUPERABA EL LÍMITE', M, 200, s0 + 0.2);
  lines(t, ['Obligado a pesar', 'mucho más'], M, 300, 96, 92, at(47, -0.3), { maxW: 900 });
}

// Ecuación: 1.995 cc × 1,4 = 2.793 cc.
const fmtN = (v) => Math.round(v).toLocaleString('es-ES').replace(/ /g, '.').replace(/,/g, '.');
function fmtCC(v) { const s = String(Math.round(v)); return s.length > 3 ? s.slice(0, -3) + '.' + s.slice(-3) : s; }
function sMath(t, s0, s1, { cc = 1995, res = 2793, t1 = null, t2 = null, tagStr = 'MOTOR ORIGINAL DEL 037' } = {}) {
  bg(); dots(0.03);
  const T1 = t1 ?? s0 + 0.2, T2 = t2 ?? at(51, 0.2);
  const y = 600;
  tag(t, tagStr, M, 380, s0 + 0.1);
  const a1 = ease.outExpo(prog(t, T1, T1 + 0.6));
  ctx.save(); ctx.globalAlpha = a1; ctx.font = FONT.display(800, 190); ctx.fillStyle = COLOR.paper;
  const str1 = fmtCC(cc);
  ctx.fillText(str1, M, y + (1 - a1) * 40);
  const w1 = ctx.measureText(str1).width;
  ctx.font = FONT.display(700, 64); ctx.fillStyle = DIM; ctx.fillText('cc', M + w1 + 20, y);
  ctx.restore();
  const a2 = ease.outExpo(prog(t, T2, T2 + 0.5));
  ctx.save(); ctx.font = FONT.display(800, 190); const wN = ctx.measureText(fmtCC(cc)).width; ctx.globalAlpha = a2; ctx.font = FONT.display(800, 120); ctx.fillStyle = COLOR.yellow; ctx.fillText('× 1,4', M + wN + 150, y - 10 + (1 - a2) * 30); ctx.restore();
  const a3 = prog(t, T2 + 1.0, T2 + 2.4);
  if (a3 > 0) {
    ctx.save(); ctx.globalAlpha = ease.out(clamp(a3 * 3)); ctx.font = FONT.display(800, 190); ctx.fillStyle = res > 2800 ? COLOR.red : COLOR.paper;
    const v = lerp(cc, res, ease.outExpo(a3));
    const str = '= ' + fmtCC(v);
    ctx.fillText(str, M, y + 230);
    const w3 = ctx.measureText(str).width;
    ctx.font = FONT.display(700, 64); ctx.fillStyle = DIM; ctx.fillText('cc', M + w3 + 20, y + 230);
    ctx.restore();
  }
}

// Regla del reglamento: la marca de 2.793 cc se queda a milímetros del límite de 2.800 cc (o lo supera).
function sRuler(t, s0, s1, { value = 2793, appearT = null, title = ['Por debajo', 'del límite'], over = false } = {}) {
  bg(); dots(0.03);
  const T = appearT ?? s0 + 0.3;
  const x0 = M, x1 = W - M, y = 720;
  // La escala se amplía: primero 0–3.000 cc, luego 2.700–3.000 cc.
  const zz = ease.inOut(prog(t, T + 1.6, T + 3.2));
  const lo = lerp(0, 2700, zz), hi = 3000;
  const X = (v) => lerp(x0, x1, (v - lo) / (hi - lo));
  const ap = ease.out(prog(t, s0, s0 + 0.5));
  ctx.save(); ctx.globalAlpha = ap;
  ctx.strokeStyle = 'rgba(232,233,230,0.6)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  const stepV = zz > 0.5 ? 50 : 250;
  for (let v = Math.ceil(lo / stepV) * stepV; v <= hi; v += stepV) {
    const xx = X(v); if (xx < x0 - 1) continue;
    const major = v % (stepV * 2) === 0;
    ctx.beginPath(); ctx.moveTo(xx, y); ctx.lineTo(xx, y + (major ? 26 : 14)); ctx.stroke();
    if (major) label(ctx, fmtCC(v), xx, y + 64, DIM, 1, { size: 20, spacing: 2, weight: 700, align: 'center' });
  }
  ctx.restore();
  // Límite de 2.800 cc.
  const xl = X(2800);
  ctx.save(); ctx.globalAlpha = ap; ctx.fillStyle = 'rgba(215,38,45,0.12)'; ctx.fillRect(xl, y - 260, x1 - xl, 260); ctx.restore();
  refLine(xl, y - 280, xl, y + 30, prog(t, s0 + 0.3, s0 + 0.9), COLOR.red, 'LÍMITE 2.800 CC', { size: 22, dx: 14, dy: 10 });
  // Barra de la cilindrada equivalente.
  const pv = ease.outExpo(prog(t, T, T + 1.4));
  const xv = lerp(x0, X(value), pv);
  ctx.fillStyle = over ? COLOR.red : COLOR.yellow; ctx.fillRect(x0, y - 90, Math.max(0, xv - x0), 60);
  label(ctx, `${fmtCC(value)} CC`, xv - 16, y - 50, COLOR.ink, prog(t, T + 1.0, T + 1.4), { size: 24, spacing: 3, weight: 800, align: 'right' });
  // Margen de 7 cc.
  if (!over) {
    const gp = ease.out(prog(t, T + 3.0, T + 3.6));
    if (gp > 0) {
      ctx.save(); ctx.globalAlpha = gp; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2;
      ctx.beginPath(); ctx.moveTo(X(value), y - 120); ctx.lineTo(X(value), y - 150); ctx.moveTo(xl, y - 120); ctx.lineTo(xl, y - 150); ctx.moveTo(X(value), y - 135); ctx.lineTo(xl, y - 135); ctx.stroke(); ctx.restore();
      label(ctx, '7 CC', (X(value) + xl) / 2, y - 170, COLOR.paper, gp, { size: 26, spacing: 4, weight: 800, align: 'center' });
    }
  }
  side(t, null, title, s0 + 0.3, { y: 260, size: 96, maxW: 1300, colors: over ? [COLOR.paper, COLOR.red] : null });
}

// Evolution 1 y 2: más diámetro de cilindro (sección superior del cilindro con el pistón).
function sBore(t, s0, s1) {
  bg(); dots(0.03);
  const cx = 1320, cy = 600;
  const g = ease.inOut(prog(t, at(55, 1.8), at(55, 3.4)));
  const bore = lerp(300, 330, g);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.5));
  // Camisa vista desde arriba: anillo del bloque y círculo del pistón.
  ctx.fillStyle = '#2A2D31'; ctx.beginPath(); ctx.arc(cx, cy, 250, 0, Math.PI * 2); ctx.fill();
  hatch(ctx, () => { ctx.beginPath(); ctx.arc(cx, cy, 250, 0, Math.PI * 2); ctx.arc(cx, cy, bore / 2 + 14, 0, Math.PI * 2, true); }, 16, 0.14);
  ctx.fillStyle = '#B9BDC2'; ctx.beginPath(); ctx.arc(cx, cy, bore / 2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(11,12,14,0.4)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, bore / 2 - 18, 0, Math.PI * 2); ctx.stroke();
  // Contorno original (discontinuo) para comparar.
  if (g > 0) { ctx.save(); ctx.globalAlpha *= g; ctx.setLineDash([10, 8]); ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 150, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  ctx.restore();
  dimLine(cx - bore / 2, cx + bore / 2, cy + 320, ease.out(prog(t, s0 + 0.5, s0 + 1.0)), COLOR.yellow, 'DIÁMETRO');
  tag(t, 'EVOLUTION 1 · EVOLUTION 2', M, 380, s0 + 0.1);
  const v = lerp(1995, 2111, g);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.3, s0 + 0.8));
  ctx.font = FONT.display(800, 190); ctx.fillStyle = g > 0.5 ? COLOR.yellow : COLOR.paper; ctx.fillText(fmtCC(v), M - 6, 620);
  const wv = ctx.measureText(fmtCC(v)).width;
  ctx.font = FONT.display(700, 64); ctx.fillStyle = DIM; ctx.fillText('cc', M + wv + 20, 620);
  ctx.restore();
  label(ctx, 'más diámetro de cilindro', M, 710, DIM, prog(t, at(55, 0.6), at(55, 1.1)), { size: 40, spacing: 0, weight: 600 });
}

// Pistones forjados y márgenes de tolerancia.
function sPiston(t, s0, s1) {
  bg(); dots(0.03);
  const cx = 1320, cy = 560;
  const ap = ease.outExpo(prog(t, s0, s0 + 0.7));
  ctx.save(); ctx.globalAlpha = ap; ctx.translate(cx, cy + (1 - ap) * 60);
  // Pistón en sección: cabeza, segmentos, falda y bulón.
  ctx.fillStyle = '#B9BDC2';
  ctx.beginPath(); ctx.moveTo(-200, -170); ctx.lineTo(200, -170); ctx.lineTo(200, 40); ctx.lineTo(170, 200); ctx.lineTo(-170, 200); ctx.lineTo(-200, 40); ctx.closePath(); ctx.fill();
  ctx.fillStyle = COLOR.ink; for (const y of [-130, -96, -62]) ctx.fillRect(-200, y, 400, 12);
  ctx.fillStyle = '#2A2D31'; ctx.beginPath(); ctx.arc(0, 60, 56, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8E9399'; ctx.beginPath(); ctx.arc(0, 60, 38, 0, Math.PI * 2); ctx.fill();
  // Fibra de la forja: líneas que siguen la forma.
  ctx.strokeStyle = 'rgba(11,12,14,0.18)'; ctx.lineWidth = 2;
  for (let k = 1; k < 7; k++) { ctx.beginPath(); ctx.moveTo(-200 + k * 12, -40); ctx.quadraticCurveTo(0, -150 + k * 16, 200 - k * 12, -40); ctx.stroke(); }
  ctx.restore();
  // Tolerancias: cota con ± que respira.
  const tp = ease.out(prog(t, at(58, 0.3), at(58, 0.9)));
  dimLine(cx - 200, cx + 200, cy + 300, tp, COLOR.yellow, 'TOLERANCIAS');
  const wob = 6 * Math.sin((t - s0) * 5) * tp;
  ctx.save(); ctx.globalAlpha = tp * 0.6; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
  ctx.strokeRect(cx - 200 - 10 - wob, cy - 180 - wob, 420 + wob * 2, 390 + wob * 2); ctx.restore();
  tag(t, 'LOS MÁRGENES', M, 420, s0 + 0.1);
  lines(t, ['Pistones', 'forjados'], M, 540, 120, 116, at(59, -0.2), { maxW: 700 });
  label(ctx, 'especiales', M, 720, DIM, prog(t, at(59, 0.8), at(59, 1.3)), { size: 40, spacing: 0, weight: 600 });
}

// Las Evoluzione: 20 unidades adicionales homologadas como piezas «opcionales».
function sEvoluzione(t, s0, s1) {
  bg(); dots(0.03);
  const cols = 5, cw = 180;
  for (let i = 0; i < 20; i++) {
    const p = ease.outExpo(prog(t, s0 + 0.4 + i * 0.07, s0 + 0.9 + i * 0.07));
    carIcon(930 + (i % cols) * cw, 380 + Math.floor(i / cols) * 130 + (1 - p) * 30, 160, { fill: i % 2 ? COLOR.paper : '#D9D8D2', a: p });
  }
  tag(t, 'PIEZAS «OPCIONALES»', M, 400, s0 + 0.1);
  lines(t, ['Evoluzione'], M, 530, 130, 130, s0 + 0.3);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.8, s0 + 1.3));
  counter(20, M - 6, 720, 130, COLOR.yellow); ctx.restore();
  label(ctx, 'unidades adicionales', M + 170, 712, COLOR.paper, prog(t, s0 + 1.0, s0 + 1.5), { size: 40, spacing: 0, weight: 700 });
}

// 325 CV de competición frente a 205 CV del coche de calle.
function sPower(t, s0, s1) {
  bg(); dots(0.03);
  const x0 = M, w = 1100, y1 = 520, y2 = 760, scale = w / 340;
  const p1 = ease.outExpo(prog(t, s0 + 0.2, s0 + 1.4));
  const p2 = ease.outExpo(prog(t, at(61, 0.2), at(61, 1.2)));
  meter(t, x0, y1, w, (325 * p1) / 340, ease.out(prog(t, s0, s0 + 0.4)), 'EVOLUCIONES DE COMPETICIÓN', COLOR.red, { h: 70 });
  meter(t, x0, y2, w, (205 * p2) / 340, ease.out(prog(t, at(60, 0), at(60, 0.4))), 'COCHE DE CALLE ENTREGADO A LOS CLIENTES', 'rgba(232,233,230,0.7)', { h: 70 });
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.6, s0 + 1.2)); counter(325 * p1, x0 + w + 40, y1 + 66, 110, COLOR.paper); ctx.restore();
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(61, 0.6), at(61, 1.2))); counter(205 * p2, x0 + w + 40, y2 + 66, 110, DIM); ctx.restore();
  label(ctx, 'CV', x0 + w + 260, y1 + 66, DIM, prog(t, s0 + 0.9, s0 + 1.4), { size: 40, spacing: 2, weight: 700 });
  label(ctx, 'CV', x0 + w + 260, y2 + 66, DIM, prog(t, at(61, 0.9), at(61, 1.4)), { size: 40, spacing: 2, weight: 700 });
  tag(t, 'UN BLOQUE DE CUATRO CILINDROS', M, 250, s0 + 0.1);
  label(ctx, 'inyección y carburación completamente distintas', M, 940, DIM, prog(t, at(61, 3.6), at(61, 4.2)), { size: 36, spacing: 0, weight: 600 });
}

// Producción artesanal lenta: de 200 plazas, apenas la mitad con coche terminado.
function sHalf(t, s0, s1) {
  bg(); dots(0.03);
  const cols = 20, rows = 10, cw = 82;
  const x0 = M + 4, y0 = 450;
  const n = Math.round(104 * ease.inOut(prog(t, s0 + 0.6, at(64, 7.0))));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = i * rows + j; // se llena por columnas, como una nave
    const app = ease.out(prog(t, s0 + k * 0.003, s0 + 0.4 + k * 0.003));
    if (k < n) carIcon(x0 + i * cw, y0 + j * 54 + 24, 70, { fill: COLOR.paper, a: app });
    else carIcon(x0 + i * cw, y0 + j * 54 + 24, 70, { fill: 'rgba(232,233,230,0.3)', a: app, ghost: true });
  }
  tag(t, 'ABARTH · PININFARINA', M, 170, s0 + 0.1);
  if (t < at(64, 4.4)) lines(t, ['Producción artesanal'], M, 290, 100, 96, s0 + 0.5, { exit: [at(64, 4.0), at(64, 4.4)], maxW: 1400 });
  else lines(t, ['Apenas la mitad'], M, 290, 100, 96, at(64, 4.5), { maxW: 1400 });
  label(ctx, 'terminados y operativos', M, 370, DIM, prog(t, at(64, 6.4), at(64, 6.9)), { size: 40, spacing: 0, weight: 600 });
}

// ---------------------------------------------------------------------------
// Mapa genérico de la «coreografía»: nave 1 (Turín), restaurante y nave 2.
const N1 = [430, 760], REST = [1010, 470], N2 = [1520, 760];
const ROAD_MAIN = poly(catmull([N1, [560, 650], [760, 540], REST], false, 10));
const ROAD_SEC = poly(catmull([N1, [560, 880], [760, 920], [920, 990], [1120, 960], [1300, 890], N2], false, 10));
const ROAD_BG = [
  [[100, 420], [400, 460], [700, 400], [1100, 380], [1500, 430], [1820, 380]],
  [[80, 600], [300, 680], [N1[0], N1[1]], [700, 720], [1000, 690], [1300, 720], [N2[0], N2[1]], [1840, 680]],
  [[260, 1060], [500, 1010], [800, 1060], [1200, 1070], [1600, 1030], [1860, 1070]],
  [[1010, 470], [1200, 560], [1380, 660], [N2[0], N2[1]]],
  [[1600, 360], [1500, 500], [1380, 660]],
];
const ROAD_BG_P = ROAD_BG.map((r) => poly(catmull(r, false, 8)));
function drawMapBase(t, p, { rest = 1, n2 = 1 } = {}) {
  ctx.save(); ctx.globalAlpha = p; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  ctx.strokeStyle = 'rgba(232,233,230,0.12)'; ctx.lineWidth = 3;
  for (const P of ROAD_BG_P) trace(ctx, P, 1);
  ctx.strokeStyle = 'rgba(232,233,230,0.3)'; ctx.lineWidth = 5; trace(ctx, ROAD_MAIN, 1);
  ctx.strokeStyle = 'rgba(232,233,230,0.22)'; ctx.lineWidth = 4; ctx.setLineDash([3, 10]); trace(ctx, ROAD_SEC, 1); ctx.setLineDash([]);
  ctx.restore();
  const place = (pt, name, sub, a, col = COLOR.paper, kind = 'hall') => {
    if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = p * a; ctx.translate(pt[0], pt[1]);
    if (kind === 'hall') { ctx.fillStyle = COLOR.ink; ctx.strokeStyle = col; ctx.lineWidth = 3; ctx.fillRect(-44, -30, 88, 60); ctx.strokeRect(-44, -30, 88, 60); ctx.beginPath(); ctx.moveTo(-44, -30); ctx.lineTo(0, -52); ctx.lineTo(44, -30); ctx.stroke(); }
    else { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, 16, 0, Math.PI * 2); ctx.fill(); ctx.strokeStyle = col; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(0, 0, 28, 0, Math.PI * 2); ctx.stroke(); }
    ctx.restore();
    label(ctx, name, pt[0], pt[1] + 82, col, p * a, { size: 22, spacing: 6, weight: 800, align: 'center' });
    if (sub) label(ctx, sub, pt[0], pt[1] + 114, DIM, p * a, { size: 20, spacing: 2, weight: 600, align: 'center' });
  };
  place(N1, 'NAVE 1', 'Turín', 1);
  place(REST, 'RESTAURANTE', 'a varios kilómetros', rest, COLOR.yellow, 'pin');
  place(N2, 'NAVE 2', 'otra instalación', n2);
}
function sChoreo(t, s0, s1) {
  bg(); dots(0.02);
  const p = ease.out(prog(t, s0 + 0.2, s0 + 1.2));
  drawMapBase(t, p, { rest: ease.out(prog(t, s0 + 1.0, s0 + 1.6)), n2: ease.out(prog(t, s0 + 1.4, s0 + 2.0)) });
  tag(t, 'SEGÚN SUS PROTAGONISTAS', M, 150, s0 + 0.2);
  lines(t, ['Una coreografía logística'], M, 250, 90, 84, at(67, -0.2), { maxW: 1400 });
}
function sLunch(t, s0, s1) {
  bg(); dots(0.02);
  drawMapBase(t, 1);
  // Los inspectores (punto ámbar) van de la nave 1 al restaurante.
  const p = ease.inOut(prog(t, at(70, 1.0), at(70, 4.6)));
  ctx.save(); ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 5; trace(ctx, ROAD_MAIN, p); ctx.restore();
  const [x, y] = pointAt(ROAD_MAIN, p);
  ctx.fillStyle = COLOR.yellow; ctx.beginPath(); ctx.arc(x, y, 14, 0, Math.PI * 2); ctx.fill();
  label(ctx, 'INSPECTORES DE LA FIA', x + 30, y + 40, COLOR.yellow, prog(t, at(70, 0.6), at(70, 1.1)), { size: 20, spacing: 5, weight: 800 });
  tag(t, 'A CONTINUACIÓN', M, 150, s0 + 0.1);
  lines(t, ['Un largo y copioso almuerzo'], M, 250, 90, 84, at(70, 3.8), { maxW: 1500 });
}
function sConvoy(t, s0, s1) {
  bg(); dots(0.02);
  drawMapBase(t, 1);
  // El restaurante «late»: la comida sigue.
  const pul = 0.5 + 0.5 * Math.sin((t - s0) * 3);
  ctx.save(); ctx.strokeStyle = `rgba(233,168,37,${0.5 * pul})`; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(REST[0], REST[1], 40 + 14 * pul, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  // Convoy: coches por la carretera secundaria de la nave 1 a la nave 2.
  const go = prog(t, at(72, 0.5), s1 + 4);
  for (let k = 0; k < 26; k++) {
    const u = clamp((t - at(72, 0.5)) * 0.16 - k * 0.035);
    if (u <= 0 || u >= 1) continue;
    const [x, y, a] = pointAt(ROAD_SEC, u);
    ctx.save(); ctx.translate(x, y); ctx.rotate(a);
    ctx.fillStyle = MARTINI.white; rr(ctx, -16, -8, 32, 16, 4); ctx.fill();
    ctx.fillStyle = MARTINI.red; ctx.fillRect(-16, -2, 32, 4);
    ctx.restore();
  }
  void go;
  tag(t, 'MIENTRAS COMÍAN', M, 150, s0 + 0.1);
  lines(t, ['Los mismos coches,', 'a otra nave'], M, 250, 90, 84, at(72, 0.4), { maxW: 1400 });
  label(ctx, 'por carreteras secundarias', 980, 1040, DIM, prog(t, at(72, 4.0), at(72, 4.5)), { size: 30, spacing: 0, weight: 600, align: 'center' });
}

// Matrículas provisionales que cambian.
function plate(x, y, str, flip, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(x, y); ctx.scale(1, Math.abs(Math.cos(flip * Math.PI)) || 0.001);
  rr(ctx, -210, -56, 420, 112, 10); ctx.fillStyle = '#EDEBE4'; ctx.fill(); ctx.strokeStyle = '#121417'; ctx.lineWidth = 5; ctx.stroke();
  ctx.font = FONT.display(800, 64); ctx.fillStyle = '#121417'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(str, 0, 4);
  ctx.restore();
}
function sPlates(t, s0, s1) {
  bg(); dots(0.03);
  const R = rng(21);
  const codes = Array.from({ length: 12 }, () => `TO ${String(Math.floor(R() * 90000) + 10000).slice(0, 2)} ${String(Math.floor(R() * 9000) + 1000)}`);
  [[560, 600], [1020, 600], [1480, 600]].forEach(([x, y], i) => {
    const ph = (t - s0 - 0.4 - i * 0.18) / 1.1;
    const k = Math.max(0, Math.floor(ph));
    const f = ph > 0 ? ph - k : 0;
    const flip = f < 0.3 ? f / 0.3 : 0;
    const str = codes[(i * 3 + k + (flip > 0.5 ? 1 : 0)) % codes.length];
    plate(x, y, str, flip, ease.out(prog(t, s0 + i * 0.1, s0 + 0.5 + i * 0.1)));
  });
  tag(t, 'MATRÍCULAS PROVISIONALES', W / 2, 360, s0 + 0.1, COLOR.yellow, { align: 'center' });
  label(ctx, 'mezclados con unas pocas unidades nuevas', W / 2, 820, DIM, prog(t, at(73, 2.6), at(73, 3.1)), { size: 38, spacing: 0, weight: 600, align: 'center' });
}

// Nave vista desde arriba con coches en filas; el contador acumula el recuento.
function hangar(t, x, y, cols, rows, n, { a = 1, ghostFrom = 999, ghostA = 0, cw = 70, ch = 120 } = {}) {
  ctx.save(); ctx.globalAlpha *= a;
  ctx.strokeStyle = 'rgba(232,233,230,0.5)'; ctx.lineWidth = 3; ctx.strokeRect(x - 30, y - 30, cols * cw + 60, rows * ch + 60);
  for (let i = 0; i < cols; i++) for (let j = 0; j < rows; j++) {
    const k = i * rows + j;
    const cx = x + i * cw + cw / 2, cy = y + j * ch + ch / 2;
    const on = k < n;
    const P = planT(cx, cy, 0.024, Math.PI / 2);
    if (on) {
      const g = k % 9 === 4 ? 0 : ghostA; // unas pocas unidades nuevas; el resto, los mismos coches
      ctx.save(); ctx.globalAlpha *= 1 - 0.75 * g;
      planPath(P, P037); ctx.fillStyle = MARTINI.white; ctx.fill();
      planPath(P, P037_GL); ctx.fillStyle = '#121417'; ctx.fill();
      planPath(P, [[-450, 60], [3480, 60], [3480, -60], [-450, -60]]); ctx.fillStyle = MARTINI.red; ctx.fill();
      ctx.restore();
      if (g > 0) { ctx.save(); ctx.globalAlpha *= g; planPath(P, P037); ctx.strokeStyle = COLOR.red; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.stroke(); ctx.restore(); }
    } else { planPath(P, P037); ctx.strokeStyle = 'rgba(232,233,230,0.12)'; ctx.lineWidth = 1; ctx.stroke(); }
  }
  ctx.restore();
}
function sHangar1(t, s0, s1) {
  bg(); dots(0.02);
  const n = Math.round(100 * ease.inOut(prog(t, s0 + 0.6, at(68, 4.8))));
  hangar(t, 770, 250, 20, 5, n, { a: ease.out(prog(t, s0, s0 + 0.5)), cw: 52, ch: 124 });
  tag(t, 'PRIMER LOTE · NAVE DE TURÍN', M, 380, s0 + 0.1);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.3, s0 + 0.7)); counter(n, M - 8, 620, 200, COLOR.paper, 'left', 3); ctx.restore();
  label(ctx, 'coches alineados', M, 710, DIM, prog(t, s0 + 1.0, s0 + 1.5), { size: 40, spacing: 0, weight: 600 });
}
function sHangar2(t, s0, s1) {
  bg(); dots(0.02);
  const n = Math.round(100 * ease.inOut(prog(t, at(75, 0.4), at(75, 3.4))));
  const ghost = ease.inOut(prog(t, at(76, 4.0), at(76, 5.2)));
  hangar(t, 770, 250, 20, 5, n, { a: ease.out(prog(t, s0, s0 + 0.5)), ghostA: ghost, cw: 52, ch: 124 });
  const total = 100 + n;
  tag(t, 'POR LA TARDE · SEGUNDA NAVE', M, 380, s0 + 0.1);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.3, s0 + 0.7)); counter(total, M - 8, 620, 200, ghost > 0.5 ? COLOR.red : COLOR.paper, 'left', 3); ctx.restore();
  // Sello de homologación al llegar a 200; luego la verdad: poco más de la mitad.
  const st = at(76, 0.6), sp = ease.outExpo(prog(t, st, st + 0.35));
  if (sp > 0) {
    ctx.save(); ctx.translate(M + 230, 790); ctx.rotate(-0.08); ctx.scale(lerp(1.6, 1, sp), lerp(1.6, 1, sp)); ctx.globalAlpha = sp * (1 - 0.6 * ghost);
    ctx.strokeStyle = COLOR.red; ctx.lineWidth = 6; rr(ctx, -220, -46, 440, 92, 12); ctx.stroke();
    ctx.font = FONT.display(800, 46); ctx.fillStyle = COLOR.red; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('HOMOLOGADO', 0, 4);
    ctx.restore();
  }
  label(ctx, 'en realidad, poco más de la mitad', M, 950, COLOR.paper, prog(t, at(76, 4.6), at(76, 5.1)), { size: 40, spacing: 0, weight: 700 });
}

// Bloques vacíos para que la altura de la suspensión pareciera correcta.
function sEmpty(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1220, 0, 1060, 900, 0.36);
  drawL037(t, o, { mode: 'xray', bodyA: 0.14, internals: () => {
    drawTubes(o, FRAME_R, 1, { lw: 3, color: 'rgba(232,233,230,0.4)' });
    drawTubes(o, FRAME_F, 1, { lw: 3, color: 'rgba(232,233,230,0.4)' });
    drawEngineSide(t, o, { empty: ease.inOut(prog(t, s0 + 0.8, s0 + 2.0)), volumex: 1 - prog(t, s0 + 0.8, s0 + 1.4), gearbox: 0.6 });
  } });
  pin(t, tX(o, 340), tY(o, 360), tX(o, 340) + 260, tY(o, 1500), 'BLOQUE VACÍO', s0 + 1.8, COLOR.paper, 'left');
  // Altura de la suspensión: cota entre suelo y paso de rueda.
  const hp = ease.out(prog(t, at(78, 0.6), at(78, 1.2)));
  dimV(tX(o, -650), tY(o, 0), tY(o, 680), hp, 'ALTURA CORRECTA', 'right');
  tag(t, 'SE CUENTA QUE', M, 200, s0 + 0.1);
  lines(t, ['Sin el motor', 'completo'], M, 300, 96, 92, s0 + 0.3, { maxW: 800 });
}

// El Volumex calienta el aire al comprimirlo.
function sHeat(t, s0, s1) {
  bg(); dots(0.03);
  const heat = ease.inOut(prog(t, s0 + 0.6, s1 - 0.4));
  drawRoots(t, { cx: 1320, cy: 560, s: 1.05, th: spinRot(t, s0, 1.2, 1.6, 1), speed: 1.4, heat, air: 1 });
  // Termómetro lateral.
  const tx = 1760, ty0 = 300, ty1 = 820;
  ctx.fillStyle = 'rgba(232,233,230,0.12)'; rr(ctx, tx - 16, ty0, 32, ty1 - ty0, 16); ctx.fill();
  ctx.fillStyle = heatCol(0.3 + 0.7 * heat); rr(ctx, tx - 16, lerp(ty1 - 60, ty0, heat), 32, lerp(60, ty1 - ty0, heat), 16); ctx.fill();
  label(ctx, 'AIRE COMPRIMIDO', tx, ty1 + 50, DIM, prog(t, s0 + 0.3, s0 + 0.8), { size: 20, spacing: 5, weight: 800, align: 'center' });
  tag(t, 'LA ZONA GRIS', M, 430, s0 + 0.1);
  lines(t, ['Calentaba', 'muchísimo el aire'], M, 550, 110, 100, s0 + 0.3, { maxW: 820, colors: [COLOR.paper, COLOR.fire] });
}

// Detonación (picado de biela): presión del cilindro con oscilaciones.
function sKnock(t, s0, s1) {
  bg(); dots(0.03);
  const crank = spinRot(t, s0, 1.2, 1.2, 1);
  drawCylinder(t, { cx: 560, cy: 520, s: 0.95, crank, ducts: false, turbo: false, direct: true, inj: 0, knock: 1, hot: 0.4, appear: ease.out(prog(t, s0, s0 + 0.5)) });
  const x = 980, y = 330, w = 800, h = 380;
  axes(x, y, w, h, prog(t, s0 + 0.2, s0 + 0.7), { xl: 'GIRO DEL CIGÜEÑAL', yl: 'PRESIÓN EN EL CILINDRO' });
  const base = (u) => 0.08 + 0.72 * Math.exp(-Math.pow((u - 0.42) / 0.11, 2));
  const knock = (u) => base(u) + (u > 0.42 ? 0.16 * Math.exp(-(u - 0.42) * 14) * Math.sin((u - 0.42) * 140) : 0);
  plot(x, y, w, h, base, prog(t, s0 + 0.5, s0 + 1.6), 'rgba(232,233,230,0.45)', 4, { dash: [10, 8] });
  plot(x, y, w, h, knock, prog(t, s0 + 1.2, s0 + 2.6), COLOR.red, 5);
  label(ctx, 'DETONACIÓN', x + w * 0.5 + 20, y + 40, COLOR.red, prog(t, s0 + 2.0, s0 + 2.5), { size: 24, spacing: 6, weight: 800 });
  tag(t, 'PICADO DE BIELA', x, 840, s0 + 0.2, COLOR.red);
  label(ctx, 'un riesgo altísimo', x, 900, COLOR.paper, prog(t, s0 + 1.4, s0 + 1.9), { size: 44, spacing: 0, weight: 700 });
}

// «Equipo opcional de serie»: la línea de la ficha que lo permitió.
function sOptional(t, s0, s1) {
  bg(); dots(0.03);
  ctx.save(); ctx.translate(1300, 560); ctx.rotate(-0.03);
  ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
  rulePage(t, -380, -440, 760, 880, { head: 'FICHA DE HOMOLOGACIÓN', art: 'GRUPO B', seed: 31, hl: { line: 9, text: 'Equipo opcional de serie' }, hlT: s0 + 1.0, a: ease.out(prog(t, s0, s0 + 0.5)) });
  ctx.restore();
  tag(t, 'LA SOLUCIÓN DE ABARTH', M, 430, s0 + 0.1);
  lines(t, ['Inyección', 'de agua'], M, 550, 120, 116, at(85, 2.2), { maxW: 700, colors: [COLOR.paper, COLOR.blue] });
  label(ctx, 'en la admisión', M, 730, DIM, prog(t, at(85, 3.6), at(85, 4.1)), { size: 40, spacing: 0, weight: 600 });
}

// Niebla de agua en el colector de admisión: el agua se evapora y enfría la mezcla.
function sWater(t, s0, s1) {
  bg(); dots(0.03);
  const y = 560, x0 = 620, x1 = 1820, r = 120;
  const ap = ease.out(prog(t, s0, s0 + 0.6));
  ctx.save(); ctx.globalAlpha = ap;
  ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(x0, y - r); ctx.lineTo(x1, y - r); ctx.moveTo(x0, y + r); ctx.lineTo(x1, y + r); ctx.stroke();
  ctx.restore();
  // Inyector de agua arriba, a un tercio del colector.
  const nx = 930;
  ctx.save(); ctx.globalAlpha = ap; ctx.fillStyle = COLOR.paper; rr(ctx, nx - 18, y - r - 90, 36, 90, 6); ctx.fill(); ctx.fillStyle = COLOR.blue; ctx.fillRect(nx - 18, y - r - 90, 36, 22); ctx.restore();
  const spray = prog(t, s0 + 0.8, s0 + 1.2);
  const cool = ease.inOut(prog(t, at(87, 0.2), at(88, 1.6)));
  // Partículas de aire: calientes antes del inyector, cada vez más frías después.
  const R = rng(5);
  for (let i = 0; i < 70; i++) {
    const lane = R() * 2 - 1, sp = 0.8 + R() * 0.4, ph = R();
    const u = ((t - s0) * 0.22 * sp + ph) % 1;
    const x = lerp(x0, x1, u), yy = y + lane * (r - 22);
    const after = clamp((x - nx) / 300);
    const hot = 0.85 * (1 - cool * after);
    ctx.fillStyle = heatCol(hot, 0.9);
    ctx.beginPath(); ctx.arc(x, yy, 7, 0, Math.PI * 2); ctx.fill();
  }
  // Niebla: gotas finas en abanico, cada vez más pequeñas al evaporarse.
  if (spray > 0) {
    const Rr = rng(Math.floor(t * 30));
    for (let k = 0; k < 60; k++) {
      const d = Rr() * 220, a = Math.PI / 2 + (Rr() - 0.5) * 0.9;
      const xx = nx + Math.cos(a) * d * 1.1 + d * 0.6, yy = y - r + Math.sin(a) * d;
      if (yy > y + r - 6) continue;
      ctx.globalAlpha = spray * (1 - d / 240) * 0.9; ctx.fillStyle = COLOR.blue;
      ctx.beginPath(); ctx.arc(xx, yy, 3.2 * (1 - d / 300), 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
  label(ctx, 'NIEBLA DE AGUA', nx, y - r - 120, COLOR.blue, prog(t, s0 + 1.0, s0 + 1.5), { size: 22, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'AIRE CALIENTE', x0 + 40, y + r + 50, COLOR.fire, prog(t, s0 + 0.4, s0 + 0.9), { size: 22, spacing: 6, weight: 800 });
  label(ctx, 'MEZCLA MÁS FRÍA', x1 - 20, y + r + 50, COLOR.blue, prog(t, at(88, 0.3), at(88, 0.8)), { size: 22, spacing: 6, weight: 800, align: 'right' });
  tag(t, 'A PLENA CARGA', M, 180, s0 + 0.1);
  if (t < at(87, -0.2)) lines(t, ['Una fina niebla de agua'], M, 280, 90, 84, s0 + 0.3, { exit: [at(87, -0.6), at(87, -0.2)], maxW: 1600 });
  else lines(t, ['Calor latente de vaporización'], M, 280, 90, 84, at(87, -0.1), { maxW: 1600 });
}

// Más presión de soplado y más avance de encendido: +30 CV.
function sAdvance(t, s0, s1) {
  bg(); dots(0.03);
  const b = ease.inOut(prog(t, s0 + 0.5, s0 + 2.2)), adv = ease.inOut(prog(t, s0 + 2.0, s0 + 3.6));
  arcGauge(t, 560, 560, 200, lerp(0.45, 0.8, b), 1, ease.out(prog(t, s0, s0 + 0.5)), 10, COLOR.yellow);
  label(ctx, 'PRESIÓN DE SOPLADO', 560, 860, DIM, prog(t, s0 + 0.2, s0 + 0.7), { size: 22, spacing: 6, weight: 800, align: 'center' });
  // Avance de encendido: aguja sobre una escala de grados antes del punto muerto superior.
  const cx = 1180, cy = 560, R = 200;
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.2, s0 + 0.7));
  ctx.strokeStyle = 'rgba(232,233,230,0.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, R, -Math.PI, 0); ctx.stroke();
  for (let k = 0; k <= 8; k++) { const a = -Math.PI + (k / 8) * Math.PI; ctx.beginPath(); ctx.moveTo(cx + Math.cos(a) * (R - 16), cy + Math.sin(a) * (R - 16)); ctx.lineTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); ctx.stroke(); }
  const a = -Math.PI / 2 - lerp(0.25, 0.9, adv);
  ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + Math.cos(a) * (R - 30), cy + Math.sin(a) * (R - 30)); ctx.stroke();
  ctx.fillStyle = COLOR.paper; ctx.beginPath(); ctx.arc(cx, cy, 12, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  label(ctx, 'PMS', cx, cy - R - 24, DIM, prog(t, s0 + 0.4, s0 + 0.9), { size: 20, spacing: 4, weight: 800, align: 'center' });
  label(ctx, 'AVANCE DEL ENCENDIDO', cx, 860, DIM, prog(t, s0 + 0.4, s0 + 0.9), { size: 22, spacing: 6, weight: 800, align: 'center' });
  // +30 CV.
  const g = at(90, 0.4), gp = ease.outExpo(prog(t, g, g + 0.6));
  ctx.save(); ctx.globalAlpha = gp; ctx.font = FONT.display(800, 200); ctx.fillStyle = COLOR.yellow; ctx.textAlign = 'right';
  ctx.fillText(`+${Math.round(30 * gp)}`, W - M, 600); ctx.restore();
  label(ctx, 'CV extra', W - M, 680, COLOR.paper, prog(t, g + 0.3, g + 0.8), { size: 48, spacing: 0, weight: 700, align: 'right' });
  label(ctx, 'dentro de las lagunas del reglamento', W - M, 740, DIM, prog(t, at(90, 3.0), at(90, 3.5)), { size: 32, spacing: 0, weight: 600, align: 'right' });
  tag(t, 'SIN QUE EL MOTOR EXPLOTARA', M, 200, s0 + 0.1);
}

// Caja ZF de dientes rectos, camuflada en una carcasa homologada para calle.
function sZF(t, s0, s1) {
  bg(); dots(0.03);
  const r1 = 200, n1 = 30, r2 = 140, n2 = 21;
  const a1 = spinRot(t, s0, 0.15, 0.5, 2);
  const cx = 1150, cy = 560;
  const house = ease.inOut(prog(t, at(92, 0.4), at(92, 2.0)));
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.6));
  drawGear(cx, cy, r1, n1, a1);
  drawGear(cx + r1 + r2 - 22, cy, r2, n2, -a1 * n1 / n2 + Math.PI / n2);
  ctx.restore();
  // Dientes rectos vistos de canto.
  drawToothFace(1520, 300, 300, 90, 8, { phase: -a1 * n1 / (Math.PI * 2), a: ease.out(prog(t, s0 + 1.2, s0 + 1.8)) });
  label(ctx, 'DIENTES RECTOS', 1670, 270, COLOR.paper, prog(t, s0 + 1.4, s0 + 1.9), { size: 22, spacing: 6, weight: 800, align: 'center' });
  // Carcasa de calle que lo tapa todo.
  if (house > 0) {
    ctx.save(); ctx.globalAlpha = house * 0.92;
    rr(ctx, cx - r1 - 60, cy - r1 - 60, (r1 + r2) * 2 + 80, (r1 + 60) * 2, 60); ctx.fillStyle = '#55595F'; ctx.fill();
    ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    label(ctx, 'CARCASA HOMOLOGADA PARA CALLE', cx + r2, cy + 10, COLOR.paper, house, { size: 26, spacing: 6, weight: 800, align: 'center' });
  }
  tag(t, 'DERIVADA DE LOS PROTOTIPOS DE RESISTENCIA', M, 170, s0 + 0.1);
  lines(t, ['Caja de cambios ZF'], M, 270, 96, 90, s0 + 0.3, { maxW: 1300 });
}

// Resumen: subchasis, Volumex y las 200 unidades → 1983.
function sRecap(t, s0, s1) {
  bg(); dots(0.03);
  const items = [['Subchasis tubulares', at(94, -0.1)], ['Compresor Volumex', at(95, 0)], ['200 unidades homologadas', at(95, 1.6)]];
  items.forEach(([str, t0], i) => {
    const p = ease.outExpo(prog(t, t0, t0 + 0.5));
    const y = 360 + i * 130;
    ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = COLOR.yellow; ctx.fillRect(M, y - 52, 10, 64); ctx.restore();
    revealText(ctx, str, M + 40, y, FONT.display(700, 76), COLOR.paper, prog(t, t0, t0 + 0.6), { stagger: 0.012 });
  });
  const y83 = at(95, 4.6), p = ease.outExpo(prog(t, y83, y83 + 0.9));
  if (p > 0) {
    ctx.save(); ctx.globalAlpha = p; ctx.font = FONT.display(800, 300); ctx.fillStyle = COLOR.paper; ctx.textAlign = 'right';
    ctx.fillText('1983', W - M, 900 + (1 - p) * 40); ctx.restore();
    stripesH(ctx, 950, 12, prog(t, y83 + 0.4, y83 + 1.2), 0, { x0: W - M - 720, x1: W - M });
  }
  tag(t, 'TODA AQUELLA INGENIERÍA AL LÍMITE', M, 230, s0 + 0.1);
}

// El último coche de propulsión trasera en ganar el título mundial.
function sLastRWD(t, s0, s1) {
  bg(); dots(0.03);
  const P = planT(1220, 610, 0.18);
  drawPlanCar(t, P, { kind: 'lancia', power: clamp((t - s0 - 0.5) / 1.0), a: ease.out(prog(t, s0, s0 + 0.6)) });
  tag(t, 'EL ÚLTIMO', M, 200, s0 + 0.1);
  lines(t, ['De propulsión trasera'], M, 300, 96, 92, s0 + 0.3, { maxW: 1300 });
  label(ctx, 'en ganar el título mundial de rallys', M, 380, DIM, prog(t, s0 + 1.4, s0 + 1.9), { size: 40, spacing: 0, weight: 600 });
}

// Ligereza, rigidez torsional y brillantez técnica sobre la fuerza bruta.
function sTriad(t, s0, s1) {
  bg(); dots(0.03);
  const words = [['Ligereza', at(99, 1.4)], ['Rigidez torsional', at(100, 0)], ['Brillantez técnica', at(100, 1.2)]];
  words.forEach(([w, t0], i) => revealText(ctx, w, M, 400 + i * 140, FONT.display(800, 110), COLOR.paper, prog(t, t0, t0 + 0.6), { stagger: 0.014 }));
  const fb = at(100, 2.4);
  const p = ease.out(prog(t, fb, fb + 0.5));
  label(ctx, 'sobre la fuerza bruta', M, 860, DIM, p, { size: 44, spacing: 0, weight: 600 });
  tag(t, 'LA VICTORIA DEFINITIVA', M, 230, s0 + 0.1);
}

// El reglamento no es un muro, sino un plano: el texto se convierte en el plano del 037.
function sWallPlan(t, s0, s1) {
  bg();
  const k = ease.inOut(prog(t, at(103, -0.2), at(103, 1.6)));
  // Muro: páginas apiladas como ladrillos.
  if (k < 1) {
    ctx.save(); ctx.globalAlpha = 1 - k;
    for (let j = 0; j < 6; j++) for (let i = -1; i < 7; i++) {
      const x = i * 300 + (j % 2) * 150, y = 90 + j * 160;
      const p = ease.outExpo(prog(t, s0 + 0.05 * (i + j), s0 + 0.5 + 0.05 * (i + j)));
      rulePage(t, x + 6, y + 6 + (1 - p) * 40, 288, 148, { a: p * 0.9, seed: i * 7 + j, lines: 3, head: 'REGLAMENTO', art: 'GRUPO B' });
    }
    ctx.restore();
  }
  // Plano: retícula azul y el 037 trazado con cotas.
  if (k > 0) {
    ctx.save(); ctx.globalAlpha = k;
    ctx.fillStyle = '#0E1B2C'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(127,180,221,0.12)'; ctx.lineWidth = 1;
    for (let x = 0; x < W; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, H); ctx.stroke(); }
    for (let y = 0; y < H; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke(); }
    const o = camAt(1500, 0, 1000, 820, 0.33);
    drawL037(t, o, { mode: 'wire', draw: ease.inOut(prog(t, at(103, 0.6), at(103, 3.4))), color: COLOR.blue, lw: 2.5, internals: () => {
      drawTubes(o, FRAME_R, prog(t, at(103, 2.4), at(104, 0.6)), { lw: 2, color: 'rgba(127,180,221,0.7)' });
      drawTubes(o, FRAME_F, prog(t, at(103, 2.6), at(104, 0.8)), { lw: 2, color: 'rgba(127,180,221,0.7)' });
    } });
    dimLine(tX(o, 0), tX(o, WB), o.gy + 70, ease.out(prog(t, at(103, 3.0), at(103, 3.6))), COLOR.blue, 'BATALLA 2.440 MM');
    ctx.restore();
  }
  ctx.save(); ctx.fillStyle = `rgba(11,12,14,${0.55 * (1 - k)})`; ctx.fillRect(0, 0, 1100, H); ctx.restore();
  if (t < at(103, -0.3)) lines(t, ['El reglamento', 'no es un muro'], M, 470, 140, 136, s0 + 0.3, { exit: [at(103, -0.7), at(103, -0.3)], maxW: 1000 });
  else lines(t, ['Sino un plano'], M, 230, 120, 116, at(103, -0.2), { colors: [COLOR.paper] });
}

// Cierre del canal: logotipo, «Suscríbete» y la pregunta del cliente.
function sChannel(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, s0 + 0.1, s0 + 0.8));
  const w = 480, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a; zoomAbout(lerp(1.04, 1, ease.outExpo(prog(t, s0, s0 + 2.5))));
  ctx.drawImage(lg, W / 2 - w / 2, 290 - h / 2, w, h); ctx.restore();
  pill(t, 'Suscríbete', W / 2, 590, at(108, -0.1), { press: at(108, 0.5) });
  label(ctx, '¿Qué otro secreto oculto del rally', W / 2, 800, COLOR.paper, prog(t, at(110, 0), at(110, 0.6)), { size: 48, spacing: 0, weight: 700, align: 'center' });
  label(ctx, 'quieres que destapemos?', W / 2, 866, COLOR.paper, prog(t, at(110, 0.4), at(110, 1.0)), { size: 48, spacing: 0, weight: 700, align: 'center' });
  label(ctx, 'Nos vemos en el próximo tramo', W / 2, 960, DIM, prog(t, at(111, 0), at(111, 0.6)), { size: 34, spacing: 0, weight: 600, align: 'center' });
}
