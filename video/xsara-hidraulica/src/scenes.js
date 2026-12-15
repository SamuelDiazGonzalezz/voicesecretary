// Escenas del documental sobre la evolución de los neumáticos en el rally. Todo depende solo de `t`.
import { W, H, V, cut, brk, BREAKS, DURATION, CLIP_FPS, SECTIONS } from './timeline.js';
import {
  clamp, lerp, prog, ease, noise1, punch, COLOR, FONT, GRID, makeCanvas, drawCover,
  revealText, fitSize, label, stripesH, stripeWipe, smear, grain, vignette, STRIPES, rng,
} from './lib.js';

let A; // imágenes cargadas
let ctx;
const layers = {};
const M = GRID.m;
const DIM = 'rgba(232,233,230,0.68)';

// ---------------------------------------------------------------------------
// Primitivas de composición.

function bg(color = COLOR.ink) {
  ctx.fillStyle = color;
  ctx.fillRect(-300, -300, W + 600, H + 600);
}

function zoomAbout(z, x = W / 2, y = H / 2) {
  ctx.translate(x, y);
  ctx.scale(z, z);
  ctx.translate(-x, -y);
}

// Foto en un rectángulo, con velo plano opcional. Devuelve la proyección de la imagen.
function photo(key, x, y, w, h, opts = {}, { dark = 0, vig = 0.4, open = 1, gray = false } = {}) {
  if (open <= 0) return null;
  const im = gray ? grayOf(key) : A[key];
  ctx.save();
  ctx.beginPath();
  const hh = h * open;
  ctx.rect(x, y + (h - hh) / 2, w, hh);
  ctx.clip();
  const map = drawCover(ctx, im, x, y, w, h, opts);
  if (dark > 0) {
    ctx.fillStyle = `rgba(11,12,14,${dark})`;
    ctx.fillRect(x, y, w, h);
  }
  if (vig > 0) vignette(ctx, x, y, w, h, vig);
  ctx.restore();
  return map;
}

// Titular de varias líneas con el mismo cuerpo, revelado por máscara.
function lines(t, list, x, y0, lead, maxPx, t0, { color = COLOR.paper, weight = 700, exit = null, step = 0.12, colors = null, maxW = GRID.w, align = 'left' } = {}) {
  const size = Math.min(...list.map((l) => fitSize(ctx, l, (px) => FONT.display(weight, px), maxW, maxPx)));
  list.forEach((l, i) => {
    revealText(ctx, l, x, y0 + i * lead, FONT.display(weight, size), colors?.[i] ?? color, prog(t, t0 + i * step, t0 + i * step + 0.75), {
      stagger: 0.016, align, exit: exit ? prog(t, exit[0] + i * 0.05, exit[1] + i * 0.05) : 0,
    });
  });
  return size;
}

function tag(t, str, x, y, t0, color = COLOR.yellow, opts = {}) {
  label(ctx, str, x, y, color, prog(t, t0, t0 + 0.5), { size: 26, spacing: 7, weight: 700, ...opts });
}

function accent(t, x, y, t0, len = 300, u = 9) {
  stripesH(ctx, y, u, prog(t, t0, t0 + 0.8), 0, { x0: x, x1: x + len });
}

function slam(t, str, x, y, t0, size, color = COLOR.paper, align = 'left') {
  if (t < t0) return;
  const s = ease.outExpo(prog(t, t0, t0 + 0.32));
  ctx.save();
  ctx.globalAlpha = clamp(s * 5);
  ctx.translate(x, y);
  ctx.scale(lerp(1.3, 1, s), lerp(1.3, 1, s));
  ctx.font = FONT.display(800, size);
  ctx.textAlign = align;
  ctx.fillStyle = color;
  ctx.fillText(str, 0, 0);
  ctx.restore();
}

// Cifra con dígitos de ancho fijo.
function counter(value, x, y, size, color = COLOR.paper, align = 'left', digits = 0) {
  const str = String(Math.round(value)).padStart(digits, ' ');
  ctx.save();
  ctx.font = FONT.display(700, size);
  const slot = ctx.measureText('0').width;
  const total = slot * str.length;
  const x0 = align === 'right' ? x - total : align === 'center' ? x - total / 2 : x;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  [...str].forEach((d, i) => ctx.fillText(d, x0 + slot * (i + 0.5), y));
  ctx.restore();
  return total;
}

function pill(t, str, cx, cy, t0, { press = null, color = COLOR.red, pressed = COLOR.fire, text = COLOR.paper, size = 40 } = {}) {
  const a = ease.outExpo(prog(t, t0, t0 + 0.45));
  if (a <= 0) return;
  const p = press ? Math.sin(Math.PI * prog(t, press, press + 0.3)) : 0;
  ctx.save();
  ctx.globalAlpha = a;
  ctx.font = FONT.text(700, size);
  const tw = ctx.measureText(str).width;
  const bw = tw + size * 2.6, bh = size * 2.4;
  ctx.translate(cx, cy);
  const s = lerp(0.92, 1, a) * (1 - 0.05 * p);
  ctx.scale(s, s);
  ctx.fillStyle = press && t >= press ? pressed : color;
  ctx.beginPath();
  ctx.roundRect(-bw / 2, -bh / 2, bw, bh, bh / 2);
  ctx.fill();
  ctx.fillStyle = text;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(str, 0, 2);
  ctx.restore();
}

// ---------------------------------------------------------------------------
// Geometría.

function catmull(points, closed = true, steps = 8) {
  const out = [];
  const n = points.length;
  const get = (i) => points[closed ? (i + n) % n : clamp(i, 0, n - 1)];
  const last = closed ? n : n - 1;
  for (let i = 0; i < last; i++) {
    const p0 = get(i - 1), p1 = get(i), p2 = get(i + 1), p3 = get(i + 2);
    for (let s = 0; s < steps; s++) {
      const u = s / steps, u2 = u * u, u3 = u2 * u;
      out.push([
        0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * u + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * u2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * u3),
        0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * u + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * u2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * u3),
      ]);
    }
  }
  out.push(closed ? out[0] : points[n - 1]);
  return out;
}
const mirror = (half) => [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])];

function poly(pts) {
  let len = 0;
  const acc = [0];
  for (let i = 1; i < pts.length; i++) {
    len += Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
    acc.push(len);
  }
  return { pts, len, acc };
}
function trace(c, P, p) {
  if (p <= 0) return;
  const target = P.len * clamp(p);
  c.beginPath();
  c.moveTo(P.pts[0][0], P.pts[0][1]);
  for (let i = 1; i < P.pts.length; i++) {
    if (P.acc[i] >= target) {
      const f = (target - P.acc[i - 1]) / (P.acc[i] - P.acc[i - 1] || 1);
      c.lineTo(lerp(P.pts[i - 1][0], P.pts[i][0], f), lerp(P.pts[i - 1][1], P.pts[i][1], f));
      break;
    }
    c.lineTo(P.pts[i][0], P.pts[i][1]);
  }
  c.stroke();
}
function pointAt(P, p) {
  const target = P.len * clamp(p);
  let i = 1;
  while (i < P.pts.length - 1 && P.acc[i] < target) i++;
  const f = clamp((target - P.acc[i - 1]) / (P.acc[i] - P.acc[i - 1] || 1));
  const a = P.pts[i - 1], b = P.pts[i];
  return [lerp(a[0], b[0], f), lerp(a[1], b[1], f), Math.atan2(b[1] - a[1], b[0] - a[0])];
}
function rr(c, x, y, w, h, r) {
  c.beginPath();
  c.roundRect(x, y, w, h, r);
}

// Cota horizontal bajo la planta.
function dimLine(x0, x1, y, p, color = COLOR.yellow, text = null) {
  if (p <= 0) return;
  const c = ctx;
  c.save();
  c.globalAlpha = ease.out(p);
  c.strokeStyle = color;
  c.fillStyle = color;
  c.lineWidth = 2.5;
  c.beginPath();
  c.moveTo(x0, y - 20); c.lineTo(x0, y + 20);
  c.moveTo(x1, y - 20); c.lineTo(x1, y + 20);
  c.moveTo(x0, y); c.lineTo(x1, y);
  c.stroke();
  for (const [x, d] of [[x0, 1], [x1, -1]]) {
    c.beginPath();
    c.moveTo(x, y); c.lineTo(x + 16 * d, y - 8); c.lineTo(x + 16 * d, y + 8);
    c.closePath();
    c.fill();
  }
  c.restore();
  if (text) label(ctx, text, (x0 + x1) / 2, y + 56, color, p, { size: 22, spacing: 7, weight: 700, align: 'center' });
}

// Anotación: punto en la foto, línea y etiqueta.
function callout(t, x, y, lx, ly, str, t0, color = COLOR.yellow) {
  const p = ease.outExpo(prog(t, t0, t0 + 0.5));
  if (p <= 0) return;
  ctx.save();
  ctx.strokeStyle = color;
  ctx.fillStyle = color;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 9 * p, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y, 22 * p, 0, Math.PI * 2);
  ctx.globalAlpha = 0.6;
  ctx.stroke();
  ctx.globalAlpha = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.lineTo(lerp(x, lx, p), lerp(y, ly, p));
  ctx.stroke();
  ctx.restore();
  label(ctx, str, lx + (lx < x ? -14 : 14), ly + 9, COLOR.paper, prog(t, t0 + 0.25, t0 + 0.7), { size: 30, spacing: 5, weight: 700, align: lx < x ? 'right' : 'left' });
}

let TURBO_T0 = 0;
function turboAngle(t) {
  const tau = clamp(t - TURBO_T0, 0, 30);
  return Math.PI * 2 * (0.25 * tau + 0.18 * Math.min(tau, 4) * tau);
}

// Indicador en arco genérico (presión del turbo).
function arcGauge(t, cx, cy, r, v, vmax, appear, ticks = 10, color = COLOR.yellow) {
  const c = ctx;
  const a0 = Math.PI * 0.75, span = Math.PI * 1.5;
  c.save();
  c.globalAlpha = appear;
  c.lineCap = 'butt';
  c.strokeStyle = 'rgba(244,242,238,0.16)';
  c.lineWidth = 20;
  c.beginPath();
  c.arc(cx, cy, r, a0, a0 + span);
  c.stroke();
  c.strokeStyle = color;
  c.beginPath();
  c.arc(cx, cy, r, a0, a0 + span * clamp(v / vmax));
  c.stroke();
  for (let k = 0; k <= ticks; k++) {
    const a = a0 + span * (k / ticks);
    c.strokeStyle = k / ticks <= v / vmax ? COLOR.paper : 'rgba(244,242,238,0.35)';
    c.lineWidth = k % 2 === 0 ? 4 : 2;
    c.beginPath();
    c.moveTo(cx + Math.cos(a) * (r - 36), cy + Math.sin(a) * (r - 36));
    c.lineTo(cx + Math.cos(a) * (r - (k % 2 === 0 ? 64 : 52)), cy + Math.sin(a) * (r - (k % 2 === 0 ? 64 : 52)));
    c.stroke();
  }
  c.restore();
}


// --- Reutilizado de la serie (Anti-lag) ---
function dots(alpha = 0.07) {
  ctx.save();
  ctx.fillStyle = `rgba(236,239,242,${alpha})`;
  for (let y = 40; y < H; y += 40) for (let x = 40; x < W; x += 40) ctx.fillRect(x - 1, y - 1, 2, 2);
  ctx.restore();
}

// Ángulo acumulado de una rueda cuyo régimen (rpm visual, en vueltas por segundo) varía con el tiempo.
function spinAngle(t, t0, rps) {
  if (t <= t0) return 0;
  let a = 0;
  const dt = 1 / 240;
  for (let u = t0; u < t; u += dt) a += rps(Math.min(u, t)) * dt;
  return a * Math.PI * 2;
}

// Rueda de turbina o compresor vista de frente, con desenfoque de giro (copias en el obturador).
function drawWheel(th, dth, cx, cy, r, appear, { housing = true, hot = 0, blades = 12 } = {}) {
  const c = ctx;
  c.save();
  c.translate(cx, cy);
  c.globalAlpha = appear;
  if (housing) {
    c.strokeStyle = COLOR.line;
    c.lineWidth = 3;
    c.beginPath();
    for (let i = 0; i <= 200; i++) {
      const a = (i / 200) * Math.PI * 2;
      const rr2 = r * (1.18 + 0.24 * (i / 200));
      if (i === 0) c.moveTo(Math.cos(a) * rr2, Math.sin(a) * rr2); else c.lineTo(Math.cos(a) * rr2, Math.sin(a) * rr2);
    }
    c.lineTo(r * 1.42 + 150, 0);
    c.stroke();
    c.globalAlpha = appear * 0.3;
    c.beginPath();
    c.arc(0, 0, r * 1.06, 0, Math.PI * 2);
    c.stroke();
  }
  const N = Math.min(12, 2 + Math.round(Math.abs(dth) * 6));
  const col = hot > 0 ? `rgb(${Math.round(lerp(236, 240, hot))},${Math.round(lerp(239, 122, hot))},${Math.round(lerp(242, 26, hot))})` : COLOR.paper;
  for (let k = 0; k < N; k++) {
    c.globalAlpha = appear * (1 / (k + 1));
    const base = th - dth * (k / Math.max(1, N - 1));
    for (let b = 0; b < blades; b++) {
      const a0 = base + (b / blades) * Math.PI * 2;
      const full = b % 2 === 0;
      c.beginPath();
      for (let i = 0; i <= 14; i++) {
        const u = i / 14;
        const rad = lerp(r * 0.22, r * (full ? 1 : 0.9), u);
        const a = a0 + u * u * 0.85;
        if (i === 0) c.moveTo(Math.cos(a) * rad, Math.sin(a) * rad); else c.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      c.strokeStyle = full ? col : COLOR.steel;
      c.lineWidth = full ? r * 0.05 : r * 0.032;
      c.lineCap = 'round';
      c.stroke();
    }
  }
  c.globalAlpha = appear;
  c.fillStyle = COLOR.ink;
  c.beginPath();
  c.arc(0, 0, r * 0.22, 0, Math.PI * 2);
  c.fill();
  c.strokeStyle = COLOR.line;
  c.lineWidth = 3;
  c.stroke();
  c.restore();
}

// Flujo animado a lo largo de una polilínea (aire, mezcla, gases).
function flowLine(P, t, { color, width = 10, speed = 1, amount = 1, dash = [26, 22], offset = 0 }) {
  if (amount <= 0) return;
  ctx.save();
  ctx.globalAlpha *= amount;
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.lineCap = 'round';
  ctx.setLineDash(dash);
  ctx.lineDashOffset = -(t * 160 * speed) - offset;
  ctx.beginPath();
  ctx.moveTo(P.pts[0][0], P.pts[0][1]);
  for (const p of P.pts.slice(1)) ctx.lineTo(p[0], p[1]);
  ctx.stroke();
  ctx.restore();
}

// Estallido: forma irregular con ruido con semilla, de rápido decaimiento.
function burst(x, y, r, k, seed = 1) {
  if (k <= 0 || r <= 0) return;
  ctx.save();
  for (const [col, f] of [[COLOR.red, 1], [COLOR.fire, 0.72], [COLOR.yellow, 0.42]]) {
    ctx.fillStyle = col;
    ctx.globalAlpha = clamp(k * 1.4);
    ctx.beginPath();
    for (let i = 0; i <= 36; i++) {
      const a = (i / 36) * Math.PI * 2;
      const rr2 = r * f * (0.75 + 0.35 * noise1(i * 0.9 + seed * 17) + 0.15 * noise1(i * 2.7 + seed * 5));
      if (i === 0) ctx.moveTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2); else ctx.lineTo(x + Math.cos(a) * rr2, y + Math.sin(a) * rr2);
    }
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

// Onda de presión: anillos que se expanden desde la detonación.
function shock(x, y, p, rmax = 260) {
  if (p <= 0 || p >= 1) return;
  ctx.save();
  for (let k = 0; k < 3; k++) {
    const q = clamp(p * 1.3 - k * 0.15);
    if (q <= 0 || q >= 1) continue;
    ctx.strokeStyle = COLOR.fire;
    ctx.globalAlpha = (1 - q) * 0.8;
    ctx.lineWidth = 6 * (1 - q) + 1;
    ctx.beginPath();
    ctx.arc(x, y, rmax * ease.out(q), 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

function hatch(c, drawShape, step = 14, alpha = 0.16) {
  c.save();
  drawShape();
  c.clip();
  c.strokeStyle = `rgba(236,239,242,${alpha})`;
  c.lineWidth = 2;
  for (let k = -1400; k < 1400; k += step) { c.beginPath(); c.moveTo(k, -700); c.lineTo(k + 700, 700); c.stroke(); }
  c.restore();
}

function drawTurboSection(t, { cx, cy, s = 1, th = 0, air = 1, ex = 1, hot = 0, labels = 1, appear = 1 }) {
  const c = ctx;
  c.save();
  c.translate(cx, cy);
  c.scale(s, s);
  c.globalAlpha = appear;
  c.lineJoin = 'round';
  const solid = (shape) => { shape(); c.fillStyle = COLOR.ink2; c.fill(); hatch(c, shape); shape(); c.strokeStyle = COLOR.line; c.lineWidth = 3; c.stroke(); };
  const ring = (x, y, r1, r2) => () => { c.beginPath(); c.arc(x, y, r1, 0, Math.PI * 2); c.arc(x, y, r2, 0, Math.PI * 2, true); };
  const box = (x, y, w, h, r = 10) => () => { c.beginPath(); c.roundRect(x, y, w, h, r); };
  for (const side of [-1, 1]) {
    const xv = 250 * side;
    // Volutas (sección de la espiral) arriba y abajo del rodete.
    solid(ring(xv, -200, 96, 70));
    solid(ring(xv, 200, 84, 60));
    // Placa trasera y boca axial.
    solid(box(side < 0 ? -170 : 150, -300, 20, 600, 6));
    solid(box(side < 0 ? -620 : 360, -112, 260, 22, 6));
    solid(box(side < 0 ? -620 : 360, 90, 260, 22, 6));
    // Conducto vertical: salida de aire (compresor) o entrada de gases (turbina).
    solid(box(xv - 60, -560, 22, 270, 6));
    solid(box(xv + 38, -560, 22, 270, 6));
  }
  // Carcasa central con rodamientos y paso de aceite.
  solid(box(-150, -80, 300, 160, 14));
  c.strokeStyle = COLOR.yellow;
  c.lineWidth = 3;
  c.setLineDash([8, 8]);
  c.beginPath(); c.moveTo(0, -80); c.lineTo(0, -34); c.stroke();
  c.setLineDash([]);
  // Eje.
  c.fillStyle = COLOR.steel;
  c.fillRect(-360, -9, 720, 18);
  // Rodetes en perfil: cubo cónico y álabes que pasan según el ángulo de giro.
  for (const [side, col] of [[-1, COLOR.air], [1, hot > 0 ? COLOR.fire : COLOR.paper]]) {
    const x0 = 250 * side;
    c.fillStyle = COLOR.ink;
    c.strokeStyle = COLOR.line;
    c.lineWidth = 3;
    c.beginPath();
    c.moveTo(x0 - 110 * side, -26); c.lineTo(x0 + 70 * side, -62); c.lineTo(x0 + 70 * side, 62); c.lineTo(x0 - 110 * side, 26); c.closePath();
    c.fill(); c.stroke();
    for (let k = 0; k < 11; k++) {
      const a = th + (k / 11) * Math.PI * 2;
      const vis = Math.cos(a);
      if (vis < -0.1) continue;
      const yb = Math.sin(a);
      c.strokeStyle = col;
      c.globalAlpha = appear * (0.3 + 0.7 * clamp(vis));
      c.lineWidth = 6;
      c.beginPath();
      c.moveTo(x0 - 104 * side, yb * 26);
      c.quadraticCurveTo(x0 - 10 * side, yb * 60 + 40 * Math.sign(yb || 1) * 0.3, x0 + 62 * side, yb * 150);
      c.stroke();
    }
    c.globalAlpha = appear;
  }
  // Flujos: aire axial → voluta → salida hacia el motor; gases desde el colector → voluta → escape axial.
  const fl = (pts, color, amount, speed) => flowLine(poly(catmull(pts, false, 8)), t, { color, width: 12, amount, speed });
  fl([[-900, 0], [-620, 0], [-380, 0], [-250, -130], [-230, -200], [-230, -330], [-230, -620]], COLOR.air, air, lerp(0.3, 1.5, air));
  fl([[250, -620], [250, -330], [250, -200], [270, -130], [380, 0], [620, 0], [900, 0]], COLOR.fire, ex, lerp(0.3, 1.8, ex));
  c.restore();
  if (labels > 0) {
    const pt = (x, y) => [cx + x * s, cy + y * s];
    const L = [['AIRE DE ADMISIÓN', -880, -40, COLOR.air, 'left'], ['AL MOTOR', -270, -600, COLOR.air, 'right'], ['DESDE EL COLECTOR', 290, -600, COLOR.fire, 'left'],
      ['COMPRESOR', -250, 330, COLOR.paper, 'center'], ['CARCASA CENTRAL', 0, -110, COLOR.paper, 'center'], ['TURBINA', 250, 330, COLOR.paper, 'center'], ['AL ESCAPE', 880, -40, COLOR.fire, 'right']];
    L.forEach(([str, x, y, col, al], i) => { const [qx, qy] = pt(x, y); label(ctx, str, qx, qy, col, clamp(labels * 1.6 - i * 0.12), { size: 22, spacing: 6, weight: 700, align: al }); });
  }
}

// Fotogramas del clip (pre-extraídos), elegidos por el tiempo local del clip: determinista.
function drawClip(local, { dark = 0, zoom = 1.04, fx = 0.5, fy = 0.5 } = {}) {
  const k = clamp(Math.floor(local * CLIP.fps), 0, A.clip.length - 1);
  drawCover(ctx, A.clip[k], 0, 0, W, H, { zoom, fx, fy });
  if (dark > 0) { ctx.fillStyle = `rgba(11,13,16,${dark})`; ctx.fillRect(0, 0, W, H); }
  vignette(ctx, 0, 0, W, H, 0.5);
}

// Miles con punto, como en el guion («100.000», «1.100»).
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');

// Velo plano tras la columna de texto cuando el esquema ampliado ocupa todo el cuadro.
function scrim(w = 820, alpha = 0.9) {
  const g = ctx.createLinearGradient(w - 260, 0, w + 120, 0);
  g.addColorStop(0, `rgba(11,13,16,${alpha})`);
  g.addColorStop(1, 'rgba(11,13,16,0)');
  ctx.fillStyle = `rgba(11,13,16,${alpha})`;
  ctx.fillRect(0, 0, w - 260, H);
  ctx.fillStyle = g;
  ctx.fillRect(w - 260, 0, 380, H);
}

function camera(x, y, z, fn) {
  ctx.save();
  ctx.translate(W / 2, H / 2);
  ctx.scale(z, z);
  ctx.translate(-x, -y);
  fn();
  ctx.restore();
}

// --- Planta (Peugeot) ---
const CABIN = poly(catmull(mirror([[190, 0], [182, -150], [150, -184], [-40, -186], [-90, -160], [-96, 0]]), true, 6));
const bodyCache = new Map();
function bodyHalf(stretch) {
  const r = 1 + 0.22 * stretch; // el 205 «Dakar» alarga la zaga
  return [
    [492, 0], [489, -140], [478, -200], [455, -222], [380, -232], [330, -246], [210, -246], [170, -228],
    [-120 * r, -228], [-160 * r, -246], [-360 * r, -246], [-410 * r, -232], [-458 * r, -216], [-486 * r, -168], [-492 * r, 0],
  ];
}

function body(stretch) {
  const key = Math.round(stretch * 100);
  if (!bodyCache.has(key)) bodyCache.set(key, poly(catmull(mirror(bodyHalf(key / 100)), true, 6)));
  return bodyCache.get(key);
}

function drawPlan(t, { cx, cy, scale, rot = 0, draw = 1, layout = '205', drive = 'awd', power = 0, flow = COLOR.yellow,
  stretch = 0, engineRot = null, hot = 0, spin = 0, wing = true, dim = 0 }) {
  const c = ctx;
  c.save();
  c.translate(cx, cy);
  c.rotate(rot);
  c.scale(scale, scale);
  const px = 1 / scale;
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const frontX = 290, rearX = -300 * (1 + 0.2 * stretch);

  c.strokeStyle = COLOR.paper;
  c.lineWidth = 3 * px;
  trace(c, body(stretch), draw);
  c.globalAlpha = 0.42;
  c.lineWidth = 2 * px;
  trace(c, CABIN, prog(draw, 0.25, 1));
  const d2 = prog(draw, 0.5, 1);
  if (d2 > 0 && wing) {
    c.globalAlpha = 0.42 * d2;
    rr(c, -492 * (1 + 0.22 * stretch) - 40, -250, 40, 500, 8);
    c.stroke();
  }
  c.globalAlpha = 1;

  // Motor.
  const eng = prog(draw, 0.4, 1);
  if (eng > 0) {
    c.globalAlpha = eng;
    const fill = (on) => { if (on > 0) { c.fillStyle = `rgba(215,38,45,${0.9 * on})`; c.fill(); } };
    c.strokeStyle = COLOR.paper;
    c.lineWidth = 2.4 * px;
    if (layout === 'audi') {
      rr(c, 300, -50, 186, 100, 10); fill(hot); c.stroke();
      for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(320 + i * 36, 0, 13, 0, Math.PI * 2); c.stroke(); }
      rr(c, 150, -34, 140, 68, 8); c.stroke();
    } else if (layout === 'lancia') {
      rr(c, -260, -48, 190, 96, 10); fill(hot); c.stroke();
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-235 + i * 46, 0, 15, 0, Math.PI * 2); c.stroke(); }
      rr(c, -350, -32, 80, 64, 8); c.stroke();
    } else {
      // 205: bloque detrás de los asientos; `engineRot` gira de longitudinal (0) a transversal (1).
      const k = engineRot ?? 1;
      c.save();
      c.translate(-170, 0);
      c.rotate((Math.PI / 2) * ease.inOut(k));
      rr(c, -100, -46, 200, 92, 10); fill(hot); c.stroke();
      for (let i = 0; i < 4; i++) { c.beginPath(); c.arc(-69 + i * 46, 0, 15, 0, Math.PI * 2); c.stroke(); }
      c.restore();
      // Caja de cambios al lado del motor y diferencial central.
      c.globalAlpha = eng * clamp((engineRot ?? 1) * 2 - 1);
      rr(c, -120, 110, 150, 70, 8); c.stroke();
      c.globalAlpha = eng;
    }
    c.globalAlpha = 1;
  }

  // Transmisión con flujo de par.
  const shafts = [];
  const gx = layout === '205' ? -50 : layout === 'audi' ? 150 : -300;
  if (drive === 'awd') {
    if (layout === '205') shafts.push([[30, 145], [frontX, 145], [frontX, 40]], [[-120, 145], [rearX, 145], [rearX, 40]]);
    else shafts.push([[gx, 0], [rearX + 40, 0]], [[gx + 100, 0], [frontX, 0]]);
    shafts.push([[frontX, -40], [frontX, -200]], [[frontX, 40], [frontX, 200]]);
  } else {
    shafts.push([[gx, 0], [rearX, 0]]);
  }
  shafts.push([[rearX, -40], [rearX, -200]], [[rearX, 40], [rearX, 200]]);
  if (power > 0) {
    c.save();
    c.globalAlpha = power * (1 - dim);
    c.strokeStyle = flow;
    c.lineWidth = 7 * px;
    c.setLineDash([22, 18]);
    c.lineDashOffset = -t * 260;
    for (const s of shafts) {
      c.beginPath();
      c.moveTo(s[0][0], s[0][1]);
      for (const q of s.slice(1)) c.lineTo(q[0], q[1]);
      c.stroke();
    }
    c.restore();
  }

  // Ruedas; `spin` añade trazos de patinaje en las traseras.
  const wheels = [[frontX, -226, true], [frontX, 226, true], [rearX, -226, false], [rearX, 226, false]];
  wheels.forEach(([x, y, front], i) => {
    const appear = prog(draw, 0.6 + i * 0.05, 0.9 + i * 0.025);
    if (appear <= 0) return;
    const driven = drive === 'awd' || !front;
    const on = driven ? ease.outExpo(clamp(power * 3 - i * 0.3)) * (1 - dim) : 0;
    c.globalAlpha = appear * (driven ? 1 : 0.5);
    rr(c, x - 75, y - 30, 150, 60, 14);
    c.fillStyle = COLOR.ink;
    c.fill();
    if (on > 0) { c.globalAlpha = appear * on; c.fillStyle = flow; c.fill(); c.globalAlpha = appear; }
    c.strokeStyle = COLOR.paper;
    c.lineWidth = 3 * px;
    c.stroke();
    if (spin > 0 && !front) {
      c.strokeStyle = `rgba(244,242,238,${0.5 * spin})`;
      c.lineWidth = 3 * px;
      for (let k = 0; k < 5; k++) {
        const ph = (t * 3 + k * 0.2) % 1;
        const len = 60 + 90 * ph;
        c.globalAlpha = appear * spin * (1 - ph);
        c.beginPath();
        c.moveTo(x - 80 - 20 * k * ph, y + (k - 2) * 10);
        c.lineTo(x - 80 - len - 20 * k * ph, y + (k - 2) * 14);
        c.stroke();
      }
    }
    c.globalAlpha = 1;
  });
  c.restore();
  return { frontX, rearX };
}


// Motor de 4 cilindros en línea visto de lado (orden de encendido 1-3-4-2).
const FIRE4 = [0, 3, 1, 2]; // posición de cada cilindro en el ciclo
function drawInline4(t, t0, cx, cy, s, appear) {
  const c = ctx;
  c.save();
  c.translate(cx, cy);
  c.scale(s, s);
  c.globalAlpha = appear;
  c.lineJoin = 'round';
  const crank = Math.PI * 2 * Math.max(0, t - t0) * lerp(0.6, 2.2, ease.inOut(prog(t, t0, t0 + 3)));
  const pitch = 160, bore = 112, stroke = 72, rod = 150;
  c.strokeStyle = COLOR.paper;
  c.lineWidth = 3;
  rr(c, -pitch * 2 - 26, -230, pitch * 4 + 52, 330, 18);
  c.stroke();
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * pitch;
    const a = crank - FIRE4[i] * Math.PI;
    const ox = Math.sin(a) * stroke / 2, oy = -Math.cos(a) * stroke / 2;
    const pistonY = oy - Math.sqrt(rod * rod - ox * ox);
    const cyc = ((a % (Math.PI * 4)) + Math.PI * 4) % (Math.PI * 4);
    const flash = cyc < 0.9 ? 1 - cyc / 0.9 : 0;
    c.strokeStyle = COLOR.paper;
    c.lineWidth = 2.5;
    c.strokeRect(x - bore / 2, -220, bore, 220);
    if (flash > 0) {
      c.fillStyle = `rgba(242,194,28,${0.95 * flash})`;
      c.fillRect(x - bore / 2 + 3, -217, bore - 6, pistonY - 30 + 217);
    }
    c.fillStyle = COLOR.paper;
    c.fillRect(x - bore / 2 + 6, pistonY - 30, bore - 12, 52);
    c.lineWidth = 6;
    c.beginPath();
    c.moveTo(x, pistonY);
    c.lineTo(x + ox, oy + 30);
    c.stroke();
    c.lineWidth = 2;
    c.globalAlpha = appear * 0.45;
    c.beginPath();
    c.arc(x, 30, stroke / 2, 0, Math.PI * 2);
    c.stroke();
    c.globalAlpha = appear;
    label(ctx, String(i + 1), x, 150, DIM, 1, { size: 24, spacing: 2, weight: 600, align: 'center' });
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Plantillas de plano. Cada una devuelve draw(t, s0, s1) (s0/s1: inicio y fin del plano).

const span = (t, s0, s1) => prog(t, s0 - 0.3, s1 + 0.3);

// Titular alineado a la rejilla: abajo (sobre suelo o zonas oscuras) o arriba (sobre el cielo).
function titleBlock(t, o, s0) {
  const n = o.title?.length ?? 0;
  const size = o.size ?? 116;
  const lead = size * 1.04;
  const tt = o.tt ?? s0 + 0.35;
  let y0 = o.pos === 'top' ? 330 : 975 - (n - 1) * lead;
  if (o.y0) y0 = o.y0;
  const x = o.x ?? M;
  if (o.tag) tag(t, o.tag, x, y0 - size - 34, o.tagT ?? (BREAKS.some((b) => b.t0 < s0 + 0.5 && b.t1 > s0) ? tt - 0.5 : s0 + 0.1), o.tagColor ?? COLOR.yellow, { align: o.align ?? 'left' });
  if (n) lines(t, o.title, x, y0, lead, size, tt, { colors: o.colors, color: o.color ?? COLOR.paper, maxW: o.maxW ?? GRID.w, align: o.align ?? 'left' });
  if (o.label) label(ctx, o.label, x, y0 + (n - 1) * lead + (o.labelDy ?? 74), o.labelColor ?? DIM, prog(t, o.labelT ?? tt + 0.8, (o.labelT ?? tt + 0.8) + 0.5), { size: 40, spacing: 0, weight: 600, align: o.align ?? 'left' });
}

const kPhoto = (o) => (t, s0, s1) => {
  bg();
  const u = span(t, s0, s1);
  const z = o.z ?? [1.14, 1.04];
  photo(o.img, 0, 0, W, H, { zoom: lerp(z[0], z[1], ease.out(u)), fx: o.fx ?? 0.5, fy: o.fy ?? 0.5, dx: lerp(o.dx?.[0] ?? 0, o.dx?.[1] ?? 0, u) },
    { dark: o.dark ?? 0.35, vig: 0.55, gray: o.gray });
  titleBlock(t, o, s0);
  o.extra?.(t, s0, s1);
};

const kSplit = (o) => (t, s0, s1) => {
  bg(o.bg ?? COLOR.ink);
  const u = span(t, s0, s1);
  const z = o.z ?? [1.12, 1.04];
  const x0 = o.side === 'left' ? 0 : 900, w = W - 900;
  photo(o.img, x0, 0, w, H, { zoom: lerp(z[0], z[1], ease.out(u)), fx: o.fx ?? 0.5, fy: o.fy ?? 0.5 }, { vig: 0.3, gray: o.gray });
  titleBlock(t, { pos: 'top', y0: 560, maxW: 680, x: o.side === 'left' ? w + 100 : M, ...o }, s0);
  o.extra?.(t, s0, s1);
};

const kType = (o) => (t, s0, s1) => {
  bg(o.bg ?? COLOR.ink);
  const u = span(t, s0, s1);
  ctx.save();
  zoomAbout(lerp(1.0, 1.04, ease.inOut(u)));
  const center = o.align === 'center';
  const n = o.title.length;
  const size = o.size ?? 150;
  const lead = size * 1.02;
  const y0 = o.y0 ?? (H / 2 + size * 0.35 - (n - 1) * lead / 2);
  titleBlock(t, { ...o, x: center ? W / 2 : M, y0, size, maxW: o.maxW ?? GRID.w, labelDy: o.stripes ? 140 : 74 }, s0);
  ctx.restore();
  if (o.stripes) stripesH(ctx, y0 + (n - 1) * lead + 48, 12, prog(t, s0 + 0.3, s0 + 1.1), 0, { x0: center ? W / 2 - 360 : M, x1: center ? W / 2 + 360 : M + 520 });
  o.extra?.(t, s0, s1);
};

// Cifra grande con etiqueta y unidad.
const kStat = (o) => (t, s0, s1) => {
  bg(o.bg ?? COLOR.ink);
  o.under?.(t, s0, s1);
  const x = o.x ?? M;
  tag(t, o.tag, x, 360, o.tagT ?? s0 + 0.1, o.tagColor ?? COLOR.yellow);
  const v = o.value(t);
  ctx.save();
  ctx.globalAlpha = ease.out(prog(t, o.showT ?? s0 + 0.2, (o.showT ?? s0 + 0.2) + 0.3));
  counter(v, x - 8, 660, o.size ?? 300, o.color ?? COLOR.paper, 'left', o.digits ?? 0);
  ctx.restore();
  if (o.unit) label(ctx, o.unit, x, 760, COLOR.paper, prog(t, o.unitT ?? s0 + 0.5, (o.unitT ?? s0 + 0.5) + 0.5), { size: 56, spacing: 0, weight: 700 });
  if (o.label) label(ctx, o.label, x, 840, DIM, prog(t, o.labelT, o.labelT + 0.5), { size: 40, spacing: 0, weight: 600 });
  o.extra?.(t, s0, s1);
};


// ---------------------------------------------------------------------------
// 3D con perspectiva real en Canvas 2D: una imagen plana se proyecta en franjas finas,
// cada una con su propia escala según su profundidad. Sin librerías, determinista.

const FOCAL = 1700;

// Proyecta `src` como un plano de w×h. map(x) devuelve [X, Z] del punto horizontal x ∈ [-w/2, w/2]
// (X lateral respecto a cx, Z profundidad: 0 = plano de pantalla, positivo = más lejos).
function stripsY(src, w, h, cx, cy, map, { n = 96, shade = 0, alpha = 1, sx0 = 0, sw = src.width, sh = src.height } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  for (let i = 0; i < n; i++) {
    const u0 = i / n, u1 = (i + 1) / n;
    const [X0, Z0] = map((u0 - 0.5) * w), [X1, Z1] = map((u1 - 0.5) * w);
    if (FOCAL + Z0 <= 10 || FOCAL + Z1 <= 10) continue;
    const s0 = FOCAL / (FOCAL + Z0), s1 = FOCAL / (FOCAL + Z1);
    const p0 = cx + X0 * s0, p1 = cx + X1 * s1;
    if (p1 <= p0) continue; // cara de espaldas
    const s = (s0 + s1) / 2;
    ctx.drawImage(src, sx0 + u0 * sw, 0, Math.max(1, (u1 - u0) * sw), sh, p0, cy - (h * s) / 2, p1 - p0 + 0.7, h * s);
  }
  if (shade > 0) {
    // Sombreado de la cara según su giro (se repite la silueta con negro translúcido).
    ctx.globalAlpha = alpha * shade;
    ctx.fillStyle = COLOR.ink;
    for (let i = 0; i < n; i++) {
      const u0 = i / n, u1 = (i + 1) / n;
      const [X0, Z0] = map((u0 - 0.5) * w), [X1, Z1] = map((u1 - 0.5) * w);
      const s0 = FOCAL / (FOCAL + Z0), s1 = FOCAL / (FOCAL + Z1);
      const p0 = cx + X0 * s0, p1 = cx + X1 * s1;
      if (p1 <= p0) continue;
      const s = (s0 + s1) / 2;
      ctx.fillRect(p0, cy - (h * s) / 2, p1 - p0 + 0.7, h * s);
    }
  }
  ctx.restore();
}

// Lo mismo girando alrededor del eje horizontal (franjas por filas).
function stripsX(src, w, h, cx, cy, map, { n = 120, shade = 0, alpha = 1 } = {}) {
  ctx.save();
  ctx.globalAlpha *= alpha;
  for (let i = 0; i < n; i++) {
    const v0 = i / n, v1 = (i + 1) / n;
    const [Y0, Z0] = map((v0 - 0.5) * h), [Y1, Z1] = map((v1 - 0.5) * h);
    if (FOCAL + Z0 <= 10 || FOCAL + Z1 <= 10) continue;
    const s0 = FOCAL / (FOCAL + Z0), s1 = FOCAL / (FOCAL + Z1);
    const p0 = cy + Y0 * s0, p1 = cy + Y1 * s1;
    if (p1 <= p0) continue;
    const s = (s0 + s1) / 2;
    ctx.drawImage(src, 0, v0 * src.height, src.width, Math.max(1, (v1 - v0) * src.height), cx - (w * s) / 2, p0, w * s, p1 - p0 + 0.7);
    if (shade > 0) { ctx.globalAlpha = alpha * shade; ctx.fillStyle = COLOR.ink; ctx.fillRect(cx - (w * s) / 2, p0, w * s, p1 - p0 + 0.7); ctx.globalAlpha = alpha; }
  }
  ctx.restore();
}

// Plano girado `a` radianes sobre su eje vertical, desplazado en profundidad.
const planeY = (src, a, { w = W, h = H, cx = W / 2, cy = H / 2, z = 0, x = 0, ...o } = {}) =>
  stripsY(src, w, h, cx, cy, (u) => [x + u * Math.cos(a), z + u * Math.sin(a)], o);
// Plano inclinado `a` radianes sobre su eje horizontal (positivo: la parte de arriba se aleja).
const planeX = (src, a, { w = W, h = H, cx = W / 2, cy = H / 2, z = 0, y = 0, ...o } = {}) =>
  stripsX(src, w, h, cx, cy, (v) => [y + v * Math.cos(a), z - v * Math.sin(a)], o);

// Transición de cubo: el plano saliente gira como la cara de un cubo y entra el siguiente.
function cube(t, t0, A_, B_, vertical = false, dir = 1) {
  const p = ease.inOut(prog(t, t0 - 0.22, t0 + 0.22));
  const a = toLayer('a', A_), b = toLayer('b', B_);
  const half = (vertical ? H : W) / 2;
  const pull = Math.sin(Math.PI * p) * 700;
  const face = (src, phi) => {
    const c = Math.cos(phi), s = Math.sin(phi);
    if (c <= 0.01) return;
    const map = (u) => [u * c - half * s, pull + half - u * s - half * c];
    const shade = (1 - c) * 0.75;
    if (vertical) stripsX(src, W, H, W / 2, H / 2, map, { shade });
    else stripsY(src, W, H, W / 2, H / 2, map, { shade });
  };
  bg();
  const phiA = -dir * p * Math.PI / 2, phiB = dir * (1 - p) * Math.PI / 2;
  // Primero la cara más alejada.
  if (Math.cos(phiA) < Math.cos(phiB)) { face(a, phiA); face(b, phiB); } else { face(b, phiB); face(a, phiA); }
}

// Transición de vuelo: la cámara atraviesa el plano saliente y el siguiente llega desde el fondo.
function fly(t, t0, A_, B_) {
  const p = prog(t, t0 - 0.2, t0 + 0.2);
  const a = toLayer('a', A_), b = toLayer('b', B_);
  bg();
  const pb = ease.out(clamp(p * 1.4 - 0.2));
  const zb = lerp(1400, 0, pb);
  ctx.save();
  ctx.globalAlpha = clamp(p * 2);
  const sb = FOCAL / (FOCAL + zb);
  ctx.drawImage(b, W / 2 - (W * sb) / 2, H / 2 - (H * sb) / 2, W * sb, H * sb);
  ctx.restore();
  const pa = ease.inExpo(clamp(p * 1.25));
  if (pa < 1) {
    // Desenfoque radial: copias escaladas del plano saliente.
    for (let k = 0; k < 6; k++) {
      const sa = 1 + pa * 2.4 * (1 + k * 0.06);
      ctx.save();
      ctx.globalAlpha = (1 - pa) * (k === 0 ? 1 : 0.22);
      ctx.drawImage(a, W / 2 - (W * sa) / 2, H / 2 - (H * sa) / 2, W * sa, H * sa);
      ctx.restore();
    }
  }
}

// Foto como plano 3D a sangre: sobredimensionada para que al girar nunca asomen los bordes.
function photo3D(key, t, s0, s1, { yaw = [-0.07, 0.04], pitch = null, zoom = [1.18, 1.06], fx = 0.5, fy = 0.5, dark = 0.3, gray = false } = {}) {
  const u = ease.inOut(span(t, s0, s1));
  const L = toLayer('p', () => {
    bg();
    photo(key, 0, 0, W, H, { zoom: 1, fx, fy }, { dark, vig: 0.55, gray });
  });
  bg();
  const k = lerp(zoom[0], zoom[1], u);
  const o = 1 + 0.75 * Math.max(Math.abs(yaw[0]), Math.abs(yaw[1]), Math.abs(pitch?.[0] ?? 0), Math.abs(pitch?.[1] ?? 0));
  if (pitch) planeX(L, lerp(pitch[0], pitch[1], u), { w: W * k * o, h: H * k * o });
  else planeY(L, lerp(yaw[0], yaw[1], u), { w: W * k * o, h: H * k * o });
}
// ---------------------------------------------------------------------------
// Componentes de freno. Todo es función de parámetros explícitos (y de t para el giro): determinista.
// Rampa de temperatura: el color de la incandescencia del hierro (gris → rojo oscuro → rojo → naranja → amarillo),
// con los colores de la marca. Azul = aire y líquido frío.

const HEAT = [[0, [58, 61, 66]], [0.3, [107, 31, 23]], [0.55, [215, 38, 45]], [0.8, [238, 122, 30]], [1, [242, 193, 78]]];
function heatRGB(k) {
  k = clamp(k);
  let i = 0;
  while (i < HEAT.length - 2 && k > HEAT[i + 1][0]) i++;
  const [a0, c0] = HEAT[i], [a1, c1] = HEAT[i + 1];
  const f = clamp((k - a0) / (a1 - a0));
  return c0.map((v, j) => Math.round(lerp(v, c1[j], f)));
}
const heatCol = (k, a = 1) => { const [r, g, b] = heatRGB(k); return `rgba(${r},${g},${b},${a})`; };
const STEEL = '#3A3D42', STEEL2 = '#55595F', ALU = '#9EA3A9', TI = '#7C8794';
function mixRGB(c0, c1, f) { return `rgb(${c0.map((v, j) => Math.round(lerp(v, c1[j], f))).join(',')})`; }
const BLUE = [127, 180, 221], HOT = [238, 122, 30];
const fluidCol = (h) => mixRGB(BLUE, HOT, clamp(h));

function arrowHead(x, y, ang, size = 16, color = COLOR.paper) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.translate(x, y); ctx.rotate(ang);
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(-size, -size * 0.55); ctx.lineTo(-size, size * 0.55); ctx.closePath(); ctx.fill();
  ctx.restore();
}
// Flecha que avanza por una polilínea (p: 0..1 dibujado).
function arrowPath(pts, p, color, width = 5, head = 16) {
  if (p <= 0) return;
  const P = poly(pts);
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineCap = 'round'; ctx.lineJoin = 'round';
  trace(ctx, P, p);
  ctx.restore();
  const [x, y, a] = pointAt(P, clamp(p));
  arrowHead(x + Math.cos(a) * head * 0.6, y + Math.sin(a) * head * 0.6, a, head, color);
}
function spring(x0, y0, x1, y1, n = 9, amp = 10) {
  const dx = x1 - x0, dy = y1 - y0, L = Math.hypot(dx, dy), ux = dx / L, uy = dy / L;
  ctx.beginPath(); ctx.moveTo(x0, y0);
  for (let i = 1; i < n * 2; i++) {
    const f = i / (n * 2), s = (i % 2 ? 1 : -1) * amp;
    ctx.lineTo(x0 + dx * f - uy * s, y0 + dy * f + ux * s);
  }
  ctx.lineTo(x1, y1); ctx.stroke();
}
function glow(color, blur, fn) { ctx.save(); ctx.shadowColor = color; ctx.shadowBlur = blur; fn(); ctx.restore(); }

// Burbujas deterministas que suben dentro de un rectángulo (k: cantidad 0..1).
function bubbles(x, y, w, h, k, t, seed = 3, rmax = 9) {
  if (k <= 0) return;
  const R = rng(seed);
  const n = Math.round(28 * k);
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  for (let i = 0; i < 28; i++) {
    const bx = R(), ph = R(), sp = 0.25 + R() * 0.5, rs = 0.4 + R() * 0.6;
    if (i >= n) continue;
    const yy = y + h - ((ph + t * sp) % 1) * (h + 20);
    const r = rmax * rs * clamp(k * 1.5);
    ctx.fillStyle = 'rgba(232,233,230,0.85)';
    ctx.strokeStyle = 'rgba(11,12,14,0.5)'; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.arc(x + bx * w + Math.sin(t * 3 + i) * 3, yy, r, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
}

// --- Disco de freno visto de frente ---------------------------------------
// holes: 'none' | 'drilled' | 'slots'; crack: grietas radiales 0..1; carbon: textura de carbono.
function drawDiscFront(cx, cy, R, { rot = 0, heat = 0, holes = 'none', crack = 0, carbon = false, alpha = 1, bolts = 5, vanes = 0 } = {}) {
  const c = ctx, ri = R * 0.6, rb = R * 0.42;
  c.save(); c.translate(cx, cy); c.globalAlpha *= alpha;
  // Anillo de fricción.
  const ring = () => { c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.arc(0, 0, ri, 0, Math.PI * 2, true); };
  if (heat > 0.45) glow(heatCol(heat), 60 * (heat - 0.45) * 2, () => { ring(); c.fillStyle = heatCol(heat); c.fill(); });
  ring();
  if (carbon) c.fillStyle = '#26282C';
  else {
    const g = c.createRadialGradient(0, 0, ri, 0, 0, R);
    g.addColorStop(0, heatCol(heat * 0.8)); g.addColorStop(0.55, heatCol(heat)); g.addColorStop(1, heatCol(heat * 0.85));
    c.fillStyle = g;
  }
  c.fill();
  // Huellas de mecanizado.
  c.strokeStyle = 'rgba(232,233,230,0.08)'; c.lineWidth = 1;
  for (let r = ri + 8; r < R - 4; r += 9) { c.beginPath(); c.arc(0, 0, r, 0, Math.PI * 2); c.stroke(); }
  if (carbon) {
    c.save(); ring(); c.clip(); c.rotate(rot);
    c.strokeStyle = 'rgba(232,233,230,0.07)'; c.lineWidth = 2;
    for (let k = -R; k < R; k += 16) { c.beginPath(); c.moveTo(k, -R); c.lineTo(k + R * 0.3, R); c.stroke(); }
    c.restore();
  }
  // Aletas internas asomando por el canto (disco ventilado visto de frente: solo en el borde interior).
  if (vanes > 0) {
    c.save(); c.rotate(rot); c.globalAlpha *= vanes; c.strokeStyle = 'rgba(11,12,14,0.55)'; c.lineWidth = R * 0.03;
    for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * ri, Math.sin(a) * ri); c.lineTo(Math.cos(a + 0.12) * (ri + R * 0.06), Math.sin(a + 0.12) * (ri + R * 0.06)); c.stroke(); }
    c.restore();
  }
  c.save(); c.rotate(rot);
  if (holes === 'drilled') {
    c.fillStyle = COLOR.ink;
    const rows = [ri + (R - ri) * 0.25, ri + (R - ri) * 0.5, ri + (R - ri) * 0.75];
    rows.forEach((r, j) => { for (let i = 0; i < 24; i++) { const a = ((i + j * 0.33) / 24) * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * r, Math.sin(a) * r, R * 0.022, 0, Math.PI * 2); c.fill(); } });
  } else if (holes === 'slots') {
    c.strokeStyle = 'rgba(11,12,14,0.8)'; c.lineWidth = R * 0.018; c.lineCap = 'round';
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * (ri + (R - ri) * 0.5) * 0.25, Math.sin(a) * (ri + (R - ri) * 0.5) * 0.25, (ri + (R - ri) * 0.5) * 0.8, a + 0.6, a + 0.95); c.stroke(); }
  }
  // Grietas por choque térmico: nacen en el borde y avanzan hacia dentro.
  if (crack > 0) {
    const Rr = rng(11);
    c.strokeStyle = COLOR.ink; c.lineCap = 'round';
    for (let i = 0; i < 9; i++) {
      const a0 = (i / 9) * Math.PI * 2 + Rr() * 0.4, len = (R - ri) * (0.5 + Rr() * 0.6) * clamp(crack * 1.4 - i * 0.05);
      if (len <= 0) continue;
      c.lineWidth = 3.5;
      c.beginPath(); c.moveTo(Math.cos(a0) * R, Math.sin(a0) * R);
      const steps = 8;
      for (let k = 1; k <= steps; k++) {
        const r = R - len * (k / steps), a = a0 + (noise1(i * 7 + k * 0.9) * 0.05);
        c.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      c.stroke();
    }
  }
  // Campana y tornillería.
  c.beginPath(); c.arc(0, 0, ri, 0, Math.PI * 2); c.fillStyle = STEEL2; c.fill();
  c.beginPath(); c.arc(0, 0, rb, 0, Math.PI * 2); c.fillStyle = '#6E7379'; c.fill();
  c.strokeStyle = 'rgba(232,233,230,0.35)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = COLOR.ink;
  for (let i = 0; i < bolts; i++) { const a = (i / bolts) * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * rb * 0.62, Math.sin(a) * rb * 0.62, rb * 0.1, 0, Math.PI * 2); c.fill(); }
  c.beginPath(); c.arc(0, 0, rb * 0.32, 0, Math.PI * 2); c.fill();
  // Flotantes de la campana.
  c.fillStyle = '#8A8F96';
  for (let i = 0; i < 10; i++) { const a = (i / 10) * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * ri, Math.sin(a) * ri, R * 0.025, 0, Math.PI * 2); c.fill(); }
  c.restore();
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.strokeStyle = 'rgba(232,233,230,0.5)'; c.lineWidth = 2; c.stroke();
  c.restore();
}

// --- Pinza vista de frente, abrazando el disco ------------------------------
// n: pistones por lado (solo se ven como cotas fantasma); mono: monobloque sin tornillos de unión.
function drawCaliperFront(cx, cy, R, ang = -0.75, { n = 2, span = 0.5, heat = 0, alpha = 1, ghost = 0, color = COLOR.red, mono = false } = {}) {
  const c = ctx, r0 = R * 0.6, r1 = R * 1.1;
  c.save(); c.translate(cx, cy); c.rotate(ang); c.globalAlpha *= alpha;
  c.beginPath();
  c.arc(0, 0, r1, -span, span);
  c.arc(0, 0, r0, span * 0.92, -span * 0.92, true);
  c.closePath();
  c.fillStyle = color; c.fill();
  c.strokeStyle = 'rgba(11,12,14,0.45)'; c.lineWidth = 3; c.stroke();
  // Ventana central y relieve.
  c.beginPath(); c.arc(0, 0, (r0 + r1) / 2, -span * 0.55, span * 0.55); c.strokeStyle = 'rgba(11,12,14,0.35)'; c.lineWidth = R * 0.12; c.stroke();
  if (!mono) { c.fillStyle = 'rgba(11,12,14,0.6)'; for (const s of [-1, 1]) { const a = s * span * 0.8; c.beginPath(); c.arc(Math.cos(a) * r1 * 0.95, Math.sin(a) * r1 * 0.95, R * 0.025, 0, Math.PI * 2); c.fill(); } }
  if (ghost > 0) {
    c.globalAlpha *= ghost; c.strokeStyle = COLOR.paper; c.lineWidth = 2.5; c.setLineDash([6, 6]);
    for (let i = 0; i < n; i++) {
      const a = lerp(-span * 0.62, span * 0.62, n === 1 ? 0.5 : i / (n - 1)), rp = (r0 + r1) / 2;
      const rad = R * (n === 3 ? 0.085 : 0.1);
      c.beginPath(); c.arc(Math.cos(a) * rp, Math.sin(a) * rp, rad, 0, Math.PI * 2); c.stroke();
    }
    c.setLineDash([]);
  }
  c.restore();
}

// --- Sección de pinza y disco (la anatomía del freno) -----------------------
// Unidades locales ≈ 0,5 mm. El disco es vertical, el borde exterior arriba; la pinza lo abraza.
// clamp: carrera de pistones (0 suelto, 1 apretado). gas: colchón de gas entre pastilla y disco.
// boil: burbujas en el líquido. heat: temperatura del disco. heatPath: flechas del calor (0..1 recorrido).
// vented: canal central del disco ventilado. air: flujo de aire por el canal. ti: pistones de titanio huecos.
// water: canales de refrigeración por agua. deflect: la pinza se abre bajo presión. labels: rótulos.
function drawSection(t, { cx, cy, s = 1, clamp: cl = 0, gas = 0, boil = 0, heat = 0, padHeat = null, fluidHeat = 0, heatPath = 0, vented = 0, air = 0,
  ti = 0, water = 0, deflect = 0, labels = 0, appear = 1, explode = 0, pressure = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha *= appear;
  const px = 1 / s;
  const gap = lerp(16, 0, ease.inOut(clamp(cl))) + gas * 9;
  const ex = explode * 220; // vista explosionada: las piezas se separan en horizontal
  const dTop = -320, dBot = 230;
  // Disco (con línea de rotura abajo).
  const discShape = (x0, x1) => {
    c.beginPath(); c.moveTo(x0, dTop); c.lineTo(x1, dTop); c.lineTo(x1, dBot);
    for (let k = 0; k <= 4; k++) c.lineTo(lerp(x1, x0, k / 4), dBot + (k % 2 ? 14 : -4));
    c.closePath();
  };
  const faceCol = heatCol(heat);
  if (heat > 0.5) glow(faceCol, 50 * (heat - 0.5), () => { discShape(-30, 30); c.fillStyle = faceCol; c.fill(); });
  if (vented > 0) {
    discShape(-30, -12); c.fillStyle = faceCol; c.fill();
    discShape(12, 30); c.fillStyle = faceCol; c.fill();
    // Aletas del canal en discontinua y paso hacia el buje.
    c.save(); c.globalAlpha *= vented;
    c.fillStyle = 'rgba(232,233,230,0.06)'; c.fillRect(-12, dTop, 24, dBot - dTop);
    c.strokeStyle = 'rgba(232,233,230,0.25)'; c.lineWidth = 2 * px; c.setLineDash([10, 10]);
    c.beginPath(); c.moveTo(0, dTop); c.lineTo(0, dBot); c.stroke(); c.setLineDash([]);
    c.restore();
    if (vented < 1) { c.save(); c.globalAlpha *= 1 - vented; discShape(-12, 12); c.fillStyle = faceCol; c.fill(); c.restore(); }
  } else { discShape(-30, 30); c.fillStyle = faceCol; c.fill(); }
  discShape(-30, 30); c.strokeStyle = 'rgba(232,233,230,0.55)'; c.lineWidth = 2 * px; c.stroke();
  // Aire por el canal: entra frío por el buje, sale caliente por el borde.
  if (air > 0 && vented > 0) {
    for (let k = 0; k < 3; k++) {
      const P = poly([[0, dBot + 60], [0, dTop - 70]]);
      c.save(); c.globalAlpha *= air;
      const g = c.createLinearGradient(0, dBot, 0, dTop);
      g.addColorStop(0, COLOR.blue); g.addColorStop(1, COLOR.fire);
      c.strokeStyle = g; c.lineWidth = 8 * px; c.lineCap = 'round'; c.setLineDash([22, 26]); c.lineDashOffset = -t * 220 - k * 16;
      c.beginPath(); c.moveTo(0, dBot + 60); c.lineTo(0, dTop - 70); c.stroke();
      c.restore();
      if (k === 0) arrowHead(0, dTop - 82, -Math.PI / 2, 20, COLOR.fire);
    }
  }

  for (const sd of [-1, 1]) {
    c.save(); c.scale(sd, 1);
    // Abertura de la pinza bajo presión: gira cada mitad alrededor del puente.
    const open = deflect * 0.07;
    c.translate(ex, 0);
    c.translate(0, -420); c.rotate(-open); c.translate(0, 420);
    const pad0 = 30 + gap + ex * 0.15, padW = 34, plateW = 13;
    const pistonX0 = pad0 + padW + plateW + ex * 0.25, pistonW = 92;
    const bodyX0 = 54, bodyX1 = 290;
    const yb0 = -360, yb1 = -90;
    const bx = ex * 0.4;
    c.fillStyle = '#1E2125';
    c.beginPath(); c.rect(bodyX0 + 40 + bx, yb0, bodyX1 - bodyX0 - 40, yb1 - yb0); c.fill();
    hatch(c, () => { c.beginPath(); c.rect(bodyX0 + 40 + bx, yb0, bodyX1 - bodyX0 - 40, yb1 - yb0); }, 16, 0.12);
    // Cilindro (hueco) y líquido detrás del pistón.
    const cyl0 = bodyX0 + 40 + bx, cyl1 = 236 + bx, cy0 = -282, cy1 = -150;
    c.fillStyle = COLOR.ink; c.fillRect(cyl0, cy0, cyl1 - cyl0, cy1 - cy0);
    const pBack = Math.max(cyl0 + 4, pistonX0 + pistonW);
    c.fillStyle = fluidCol(fluidHeat); c.fillRect(pBack, cy0, cyl1 - pBack, cy1 - cy0);
    if (pressure > 0) { c.save(); c.globalAlpha *= pressure * (0.5 + 0.5 * Math.sin(t * 9)); c.fillStyle = 'rgba(232,233,230,0.35)'; c.fillRect(pBack, cy0, cyl1 - pBack, cy1 - cy0); c.restore(); }
    if (boil > 0) bubbles(pBack, cy0, cyl1 - pBack, cy1 - cy0, boil, t, sd > 0 ? 4 : 9, 10);
    // Canales de agua alrededor del cilindro.
    if (water > 0) {
      c.save(); c.globalAlpha *= water;
      for (const yy of [cy0 - 26, cy1 + 26]) {
        c.fillStyle = COLOR.blue; c.fillRect(cyl0 + 8, yy - 9, cyl1 - cyl0 + 20, 18);
        c.strokeStyle = 'rgba(232,233,230,0.7)'; c.lineWidth = 3 * px; c.setLineDash([12, 12]); c.lineDashOffset = -t * 90 * (yy < -200 ? 1 : -1);
        c.beginPath(); c.moveTo(cyl0 + 10, yy); c.lineTo(cyl1 + 26, yy); c.stroke(); c.setLineDash([]);
      }
      c.restore();
    }
    c.strokeStyle = 'rgba(232,233,230,0.6)'; c.lineWidth = 2 * px;
    c.strokeRect(bodyX0 + 40 + bx, yb0, bodyX1 - bodyX0 - 40, yb1 - yb0);
    // Retén del pistón.
    c.fillStyle = '#0B0C0E'; c.fillRect(cyl0 + 14, cy0 - 7, 16, 7); c.fillRect(cyl0 + 14, cy1, 16, 7);
    // Pistón: acero macizo o titanio hueco y perforado.
    const pc = ti > 0.5 ? TI : '#8E939A';
    c.fillStyle = pc;
    c.beginPath(); c.rect(pistonX0, cy0 + 4, pistonW, cy1 - cy0 - 8); c.fill();
    if (ti > 0) {
      c.save(); c.globalAlpha *= ti;
      c.fillStyle = COLOR.ink; c.fillRect(pistonX0 + 12, cy0 + 22, pistonW - 12, cy1 - cy0 - 44);
      c.fillStyle = TI; for (const yy of [cy0 + 46, cy1 - 46]) { c.fillRect(pistonX0 + 4, yy - 6, 10, 12); }
      c.fillStyle = COLOR.ink; for (const yy of [cy0 + 46, cy1 - 46]) { c.beginPath(); c.arc(pistonX0 + 8, yy, 6, 0, Math.PI * 2); c.fill(); }
      c.restore();
    }
    c.strokeStyle = 'rgba(232,233,230,0.75)'; c.lineWidth = 2 * px; c.strokeRect(pistonX0, cy0 + 4, pistonW, cy1 - cy0 - 8);
    // Pastilla: placa de acero y material de fricción.
    const ph = padHeat ?? heat * 0.85;
    c.fillStyle = '#6E7379'; c.fillRect(pad0 + padW, -300, plateW, 170);
    c.fillStyle = heatCol(ph); c.fillRect(pad0, -296, padW, 162);
    c.save(); c.beginPath(); c.rect(pad0, -296, padW, 162); c.clip();
    c.fillStyle = 'rgba(232,233,230,0.12)';
    const Rp = rng(5); for (let i = 0; i < 40; i++) c.fillRect(pad0 + Rp() * padW, -296 + Rp() * 162, 3, 3);
    c.restore();
    c.strokeStyle = 'rgba(232,233,230,0.55)'; c.strokeRect(pad0, -296, padW + plateW, 162);
    // Colchón de gas entre pastilla y disco.
    if (gas > 0) {
      c.save(); c.globalAlpha *= clamp(gas * 1.4);
      const gx0 = 30, gx1 = pad0;
      c.fillStyle = 'rgba(232,233,230,0.28)'; c.fillRect(gx0, -296, gx1 - gx0, 162);
      const Rg = rng(21);
      for (let i = 0; i < 16; i++) {
        const yy = -296 + ((Rg() + t * (0.2 + Rg() * 0.3)) % 1) * 162;
        c.fillStyle = 'rgba(232,233,230,0.9)'; c.beginPath(); c.arc(lerp(gx0, gx1, Rg()), yy, 2 + Rg() * 2.5, 0, Math.PI * 2); c.fill();
      }
      c.restore();
    }
    c.restore();
  }
  // Puente de la pinza y paso de líquido de un lado al otro.
  if (explode < 0.5) {
    c.save(); c.globalAlpha *= 1 - explode * 2;
    c.fillStyle = '#1E2125'; c.fillRect(-290, -440, 580, 80);
    hatch(c, () => { c.beginPath(); c.rect(-290, -440, 580, 80); }, 16, 0.12);
    c.strokeStyle = 'rgba(232,233,230,0.6)'; c.lineWidth = 2 * px; c.strokeRect(-290, -440, 580, 80);
    c.strokeStyle = fluidCol(fluidHeat); c.lineWidth = 10 * px;
    c.beginPath(); c.moveTo(-215, -282); c.lineTo(-215, -400); c.lineTo(215, -400); c.lineTo(215, -282); c.stroke();
    c.restore();
  }
  // Recorrido del calor: disco → pastilla → pistón → líquido.
  if (heatPath > 0) {
    const pts = [[30, -215], [30 + gap + 40, -215], [30 + gap + 60, -255], [30 + gap + 120, -255], [30 + gap + 170, -215], [215, -215]];
    arrowPath(pts, heatPath, COLOR.fire, 7 * px, 20 * px);
  }
  // Rótulos.
  if (labels > 0) {
    const L = [['DISCO', 0, dBot + 70, 'center'], ['PASTILLA', -120, 40, 'center'], ['PISTÓN', 120 + gap, 40, 'center'], ['LÍQUIDO', 330, -196, 'left'], ['PINZA', 0, -470, 'center']];
    L.forEach(([str, x, y, al], i) => label(ctx, str, x, y, COLOR.paper, clamp(labels * 1.8 - i * 0.15), { size: 24 * px, spacing: 6, weight: 700, align: al }));
    // Guías.
    c.save(); c.globalAlpha *= clamp(labels * 1.5); c.strokeStyle = 'rgba(232,233,230,0.4)'; c.lineWidth = 1.5 * px;
    c.beginPath(); c.moveTo(-60 - gap, -150); c.lineTo(-110, 10); c.moveTo(120 + gap, -150); c.lineTo(120 + gap, 10); c.moveTo(225, -215); c.lineTo(290, -205); c.stroke();
    c.restore();
  }
  c.restore();
}

// --- Freno de tambor en corte, visto de frente -------------------------------
// apply: las zapatas giran sobre su anclaje inferior hacia el tambor; dilate: el tambor crece por el calor.
function drawDrum(t, { cx, cy, R = 300, rot = 0, apply = 0, dilate = 0, heat = 0, appear = 1, labels = 0, trapped = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.globalAlpha *= appear;
  const Rd = R * (1 + 0.085 * dilate);
  // Aire caliente atrapado.
  if (trapped > 0) {
    c.save(); c.globalAlpha *= trapped;
    const g = c.createRadialGradient(0, 0, R * 0.2, 0, 0, Rd);
    g.addColorStop(0, 'rgba(215,38,45,0.05)'); g.addColorStop(1, 'rgba(238,122,30,0.42)');
    c.fillStyle = g; c.beginPath(); c.arc(0, 0, Rd, 0, Math.PI * 2); c.fill();
    c.restore();
  }
  // Tambor: anillo con aletas exteriores y espárragos que giran.
  if (heat > 0.5) glow(heatCol(heat), 50 * (heat - 0.5), () => { c.beginPath(); c.arc(0, 0, Rd + 34, 0, Math.PI * 2); c.arc(0, 0, Rd, 0, Math.PI * 2, true); c.fillStyle = heatCol(heat); c.fill(); });
  c.beginPath(); c.arc(0, 0, Rd + 34, 0, Math.PI * 2); c.arc(0, 0, Rd, 0, Math.PI * 2, true); c.fillStyle = heatCol(heat); c.fill();
  c.save(); c.rotate(rot); c.fillStyle = heatCol(heat * 0.9);
  for (let i = 0; i < 24; i++) { c.save(); c.rotate((i / 24) * Math.PI * 2); c.fillRect(Rd + 30, -5, 22, 10); c.restore(); }
  c.restore();
  c.strokeStyle = 'rgba(232,233,230,0.55)'; c.lineWidth = 2;
  c.beginPath(); c.arc(0, 0, Rd, 0, Math.PI * 2); c.stroke();
  // Plato portafrenos (fijo).
  c.beginPath(); c.arc(0, 0, R * 0.93, 0, Math.PI * 2); c.fillStyle = 'rgba(30,33,37,0.9)'; c.fill();
  // Anclaje inferior y bombín superior.
  const anchorY = R * 0.72, cylY = -R * 0.74;
  c.fillStyle = STEEL2; rr(c, -40, anchorY - 22, 80, 44, 8); c.fill();
  const push = ease.inOut(clamp(apply));
  // Ángulo de contacto: las zapatas llegan al tambor sin dilatar; con dilatación queda holgura.
  const maxRot = 0.034, contact = 0.026;
  const th = Math.min(push * maxRot, contact);
  for (const sd of [-1, 1]) {
    c.save(); c.scale(sd, 1);
    c.translate(22, anchorY); c.rotate(-th); c.translate(-22, -anchorY);
    // Zapata: alma (web), mesa y forro de fricción.
    const a0 = -Math.PI / 2 + 0.2, a1 = Math.PI / 2 - 0.28;
    const rl = R * 0.885;
    c.beginPath(); c.arc(0, 0, rl, a0, a1); c.arc(0, 0, rl - R * 0.08, a1, a0, true); c.closePath();
    c.fillStyle = heatCol(heat * 0.8 + 0.05); c.fill(); // forro
    c.beginPath(); c.arc(0, 0, rl - R * 0.08, a0, a1); c.arc(0, 0, rl - R * 0.1, a1, a0, true); c.closePath();
    c.fillStyle = '#8E939A'; c.fill();
    c.beginPath(); c.arc(0, 0, rl - R * 0.1, a0 + 0.05, a1 - 0.05); c.lineWidth = R * 0.04; c.strokeStyle = '#6E7379'; c.stroke();
    c.restore();
  }
  // Bombín con dos pistones.
  c.fillStyle = '#6E7379'; rr(c, -70, cylY - 24, 140, 48, 10); c.fill();
  c.fillStyle = COLOR.blue; c.fillRect(-46, cylY - 12, 92, 24);
  c.fillStyle = '#B5B9BE'; for (const sd of [-1, 1]) c.fillRect(sd > 0 ? 46 + push * 10 : -66 - push * 10, cylY - 14, 20, 28);
  // Muelles de retorno.
  c.strokeStyle = COLOR.yellow; c.lineWidth = 3;
  spring(-R * 0.55, cylY + 70, R * 0.55, cylY + 70, 10, 10);
  spring(-R * 0.5, anchorY - 50, R * 0.5, anchorY - 50, 9, 9);
  // Cubo central.
  c.beginPath(); c.arc(0, 0, R * 0.2, 0, Math.PI * 2); c.fillStyle = '#6E7379'; c.fill();
  c.fillStyle = COLOR.ink; c.beginPath(); c.arc(0, 0, R * 0.07, 0, Math.PI * 2); c.fill();
  c.restore();
  if (labels > 0) {
    label(ctx, 'TAMBOR', cx, cy - Rd - 70, COLOR.paper, clamp(labels * 2), { size: 24, spacing: 6, weight: 700, align: 'center' });
    label(ctx, 'ZAPATA', cx - R * 0.6, cy + 12, COLOR.paper, clamp(labels * 2 - 0.3), { size: 22, spacing: 6, weight: 700, align: 'center' });
    label(ctx, 'ZAPATA', cx + R * 0.6, cy + 12, COLOR.paper, clamp(labels * 2 - 0.3), { size: 22, spacing: 6, weight: 700, align: 'center' });
    label(ctx, 'BOMBÍN', cx, cy - R * 0.74 - 44, COLOR.blue, clamp(labels * 2 - 0.6), { size: 22, spacing: 6, weight: 700, align: 'center' });
  }
}

// --- Pedal de freno visto de lado ---------------------------------------------
// travel: 0 arriba, 1 hasta el suelo. Devuelve la punta del vástago.
function drawPedal(x, y, travel, { appear = 1, s = 1, firm = false, floor = true, col = COLOR.paper } = {}) {
  const c = ctx;
  c.save(); c.translate(x, y); c.scale(s, s); c.globalAlpha *= appear;
  const a = lerp(0.18, 0.95, clamp(travel));
  // Pivote y brazo.
  c.strokeStyle = col; c.lineWidth = 12; c.lineCap = 'round';
  const L = 300;
  const tipX = Math.sin(a) * L, tipY = Math.cos(a) * L;
  c.beginPath(); c.moveTo(0, 0); c.lineTo(tipX, tipY); c.stroke();
  c.save(); c.translate(tipX, tipY); c.rotate(-a); c.fillStyle = col; rr(c, -46, -10, 92, 26, 6); c.fill(); c.restore();
  c.fillStyle = COLOR.ink; c.beginPath(); c.arc(0, 0, 14, 0, Math.PI * 2); c.fill(); c.strokeStyle = col; c.lineWidth = 4; c.stroke();
  // Vástago hacia la bomba.
  const rx = Math.sin(a) * 90, ry = Math.cos(a) * 90;
  c.strokeStyle = 'rgba(232,233,230,0.7)'; c.lineWidth = 6;
  c.beginPath(); c.moveTo(rx, ry); c.lineTo(-180 + rx * 0.6, 60); c.stroke();
  if (floor) {
    c.strokeStyle = 'rgba(232,233,230,0.35)'; c.lineWidth = 3;
    c.beginPath(); c.moveTo(-60, L + 34); c.lineTo(L + 120, L + 34); c.stroke();
    c.setLineDash([8, 8]); for (let k = 0; k < 10; k++) { c.beginPath(); c.moveTo(-50 + k * 36, L + 34); c.lineTo(-66 + k * 36, L + 52); c.stroke(); }
    c.setLineDash([]);
  }
  c.restore();
}

// --- Rueda con tapa Turbofan --------------------------------------------------
function drawTurbofan(t, { cx, cy, R = 300, rot = 0, extract = 0, appear = 1, heat = 0.7, blades = 14 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.globalAlpha *= appear;
  // Neumático.
  c.beginPath(); c.arc(0, 0, R * 1.32, 0, Math.PI * 2); c.arc(0, 0, R * 1.02, 0, Math.PI * 2, true); c.fillStyle = '#18191C'; c.fill();
  c.strokeStyle = 'rgba(232,233,230,0.3)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, R * 1.32, 0, Math.PI * 2); c.stroke();
  // Disco incandescente al fondo, visible entre las aspas.
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.fillStyle = heatCol(heat * 0.6); c.fill();
  // Tapa: aspas curvas que giran (con estela de movimiento).
  for (let k = 0; k < 4; k++) {
    c.save(); c.rotate(rot - k * 0.035); c.globalAlpha *= k === 0 ? 1 : 0.25;
    for (let i = 0; i < blades; i++) {
      const a = (i / blades) * Math.PI * 2;
      c.save(); c.rotate(a);
      c.beginPath();
      c.moveTo(R * 0.28, 0);
      c.quadraticCurveTo(R * 0.65, R * 0.08, R * 0.98, R * 0.28);
      c.lineTo(R * 0.98, R * 0.36);
      c.quadraticCurveTo(R * 0.6, R * 0.2, R * 0.28, R * 0.12);
      c.closePath();
      c.fillStyle = '#E8E9E6'; c.fill();
      c.restore();
    }
    c.restore();
  }
  c.beginPath(); c.arc(0, 0, R * 0.3, 0, Math.PI * 2); c.fillStyle = '#C9CBCF'; c.fill();
  c.fillStyle = COLOR.ink; for (let i = 0; i < 5; i++) { const a = rot + (i / 5) * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * R * 0.18, Math.sin(a) * R * 0.18, R * 0.035, 0, Math.PI * 2); c.fill(); }
  c.restore();
  // Aire caliente extraído: corrientes en espiral hacia fuera.
  if (extract > 0) {
    for (let i = 0; i < 10; i++) {
      const a0 = (i / 10) * Math.PI * 2;
      const pts = [];
      for (let k = 0; k <= 16; k++) { const f = k / 16; const r = lerp(R * 0.5, R * 1.75, f); const a = a0 + rot * 0.15 + f * 0.9; pts.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); }
      const P = poly(pts);
      ctx.save(); ctx.globalAlpha *= extract * appear;
      const g = ctx.createRadialGradient(cx, cy, R * 0.5, cx, cy, R * 1.75);
      g.addColorStop(0, COLOR.fire); g.addColorStop(1, 'rgba(238,122,30,0)');
      ctx.strokeStyle = g; ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.setLineDash([30, 30]); ctx.lineDashOffset = -t * 200 - i * 9;
      ctx.beginPath(); ctx.moveTo(P.pts[0][0], P.pts[0][1]); for (const p of P.pts) ctx.lineTo(p[0], p[1]); ctx.stroke();
      ctx.restore();
    }
  }
}

// --- Rueda de perfil a escala: llanta, neumático y disco (mm reales × k) ----------
// rimIn: pulgadas; disc: mm; tyreD: diámetro exterior en mm.
function drawWheelScale(t, { cx, cy, k = 0.9, rimIn = 18, disc = 380, tyreD = 650, appear = 1, discHeat = 0, rot = 0, clash = 0, labels = 1 } = {}) {
  const c = ctx;
  const rRim = (rimIn * 25.4) / 2 * k, rT = (tyreD / 2) * k, rD = (disc / 2) * k;
  c.save(); c.translate(cx, cy); c.globalAlpha *= appear;
  // Neumático (flanco).
  c.beginPath(); c.arc(0, 0, rT, 0, Math.PI * 2); c.arc(0, 0, rRim + 6 * k * 2, 0, Math.PI * 2, true); c.fillStyle = '#17181B'; c.fill();
  c.strokeStyle = 'rgba(232,233,230,0.4)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, rT, 0, Math.PI * 2); c.stroke();
  c.save(); c.rotate(rot); c.strokeStyle = 'rgba(232,233,230,0.12)'; c.lineWidth = 6;
  for (let i = 0; i < 36; i++) { const a = (i / 36) * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * (rT - 4), Math.sin(a) * (rT - 4)); c.lineTo(Math.cos(a) * (rT - 22 * k), Math.sin(a) * (rT - 22 * k)); c.stroke(); }
  c.restore();
  // Llanta: pestaña y barril.
  c.beginPath(); c.arc(0, 0, rRim + 12 * k, 0, Math.PI * 2); c.arc(0, 0, rRim - 10 * k, 0, Math.PI * 2, true); c.fillStyle = '#B5B9BE'; c.fill();
  // Disco y pinza dentro de la llanta.
  drawDiscFront(0, 0, rD, { rot, heat: discHeat, holes: 'none', vanes: 0 });
  drawCaliperFront(0, 0, rD, -0.9, { n: 3, span: 0.42 });
  if (clash > 0) {
    c.save(); c.globalAlpha *= clash; c.strokeStyle = COLOR.red; c.lineWidth = 6; c.setLineDash([14, 10]);
    c.beginPath(); c.arc(0, 0, rD * 1.1, -1.4, -0.4); c.stroke(); c.restore();
  }
  // Radios de la llanta, por encima del disco (giran).
  c.save(); c.rotate(rot); c.strokeStyle = 'rgba(181,185,190,0.9)'; c.lineWidth = 16 * k;
  for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * rRim * 0.22, Math.sin(a) * rRim * 0.22); c.lineTo(Math.cos(a) * (rRim - 8 * k), Math.sin(a) * (rRim - 8 * k)); c.stroke(); }
  c.restore();
  c.beginPath(); c.arc(0, 0, rRim * 0.2, 0, Math.PI * 2); c.fillStyle = '#B5B9BE'; c.fill();
  c.restore();
  // Cotas.
  if (labels > 0) {
    dimV(cx + rT + 60, cy - rT, cy - rRim, labels, 'FLANCO');
  }
  return { rRim, rT, rD };
}
// Cota vertical corta con rótulo.
function dimV(x, y0, y1, p, text, align = 'left') {
  if (p <= 0) return;
  const c = ctx;
  c.save(); c.globalAlpha *= ease.out(p); c.strokeStyle = COLOR.yellow; c.lineWidth = 2.5;
  c.beginPath(); c.moveTo(x - 14, y0); c.lineTo(x + 14, y0); c.moveTo(x - 14, y1); c.lineTo(x + 14, y1); c.moveTo(x, y0); c.lineTo(x, y1); c.stroke();
  c.restore();
  label(ctx, text, align === 'right' ? x - 30 : x + 30, (y0 + y1) / 2 + 8, COLOR.yellow, p, { size: 22, spacing: 6, weight: 700, align });
}

// --- Gráficas -----------------------------------------------------------------
function axes(x, y, w, h, p, { xl = '', yl = '' } = {}) {
  const c = ctx;
  c.save(); c.globalAlpha *= ease.out(p); c.strokeStyle = 'rgba(232,233,230,0.5)'; c.lineWidth = 2;
  c.beginPath(); c.moveTo(x, y); c.lineTo(x, y + h * ease.inOut(clamp(p * 1.3))); c.moveTo(x, y + h); c.lineTo(x + w * ease.inOut(clamp(p * 1.3)), y + h); c.stroke();
  c.restore();
  if (xl) label(ctx, xl, x + w, y + h + 50, DIM, p, { size: 22, spacing: 6, weight: 700, align: 'right' });
  if (yl) label(ctx, yl, x, y - 24, DIM, p, { size: 22, spacing: 6, weight: 700 });
}
// Curva y = f(u), u en [0,1] → y en [0,1]; p: fracción dibujada.
function plot(x, y, w, h, f, p, color, width = 5, { dash = null, fill = 0 } = {}) {
  if (p <= 0) return;
  const c = ctx, n = 160, m = Math.max(1, Math.round(n * clamp(p)));
  c.save(); c.strokeStyle = color; c.lineWidth = width; c.lineJoin = 'round'; c.lineCap = 'round';
  if (dash) c.setLineDash(dash);
  c.beginPath();
  for (let i = 0; i <= m; i++) { const u = i / n; const yy = y + h - f(u) * h; if (i === 0) c.moveTo(x + u * w, yy); else c.lineTo(x + u * w, yy); }
  c.stroke();
  if (fill > 0) { c.lineTo(x + (m / n) * w, y + h); c.lineTo(x, y + h); c.closePath(); c.globalAlpha *= fill; c.fillStyle = color; c.fill(); }
  c.restore();
  const u = m / n;
  return [x + u * w, y + h - f(u) * h];
}
// Línea de referencia horizontal o vertical con rótulo.
function refLine(x0, y0, x1, y1, p, color, text, { size = 24, align = 'left', dx = 12, dy = -14 } = {}) {
  if (p <= 0) return;
  const c = ctx;
  c.save(); c.globalAlpha *= ease.out(p); c.strokeStyle = color; c.lineWidth = 2.5; c.setLineDash([10, 10]);
  c.beginPath(); c.moveTo(x0, y0); c.lineTo(lerp(x0, x1, ease.inOut(p)), lerp(y0, y1, ease.inOut(p))); c.stroke(); c.restore();
  if (text) label(ctx, text, (align === 'right' ? x1 : x0) + dx, (align === 'right' ? y1 : y0) + dy, color, p, { size, spacing: 4, weight: 700, align });
}

// --- Vista en planta: tracción total con diferencial central y frenos -------------
// rearLock: ruedas traseras bloqueadas; decouple: diferencial central abierto (0..1); power: par del motor.
function drawAWD(t, { cx, cy, s = 1, rot = 0, power = 1, rearLock = 0, decouple = 0, stress = 0, appear = 1, rearPress = 0, frontPress = 0, sensor = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(s, s); c.globalAlpha *= appear;
  const px = 1 / s;
  c.strokeStyle = COLOR.paper; c.lineWidth = 3 * px; c.lineJoin = 'round';
  trace(c, body(0), 1);
  c.globalAlpha *= 0.42; c.lineWidth = 2 * px; trace(c, CABIN, 1); c.globalAlpha /= 0.42;
  const fX = 300, rX = -300;
  // Motor delante (transversal) y diferencial central.
  c.fillStyle = 'rgba(232,233,230,0.08)'; c.strokeStyle = COLOR.paper; c.lineWidth = 2.4 * px;
  rr(c, 120, -90, 140, 120, 10); c.fill(); c.stroke();
  label(ctx, 'MOTOR', 190, 130, DIM, 1, { size: 20 * px, spacing: 5, weight: 700, align: 'center' });
  // Diferencial central.
  const dcx = 0, dcy = 0;
  // Ejes: del motor al centro, del centro atrás y delante.
  const shaft = (pts, on, col = COLOR.yellow) => {
    c.save(); c.strokeStyle = 'rgba(232,233,230,0.35)'; c.lineWidth = 8 * px; c.beginPath(); c.moveTo(...pts[0]); for (const q of pts.slice(1)) c.lineTo(...q); c.stroke();
    if (on > 0) { c.globalAlpha *= on; c.strokeStyle = col; c.lineWidth = 7 * px; c.setLineDash([22, 18]); c.lineDashOffset = -t * 260; c.beginPath(); c.moveTo(...pts[0]); for (const q of pts.slice(1)) c.lineTo(...q); c.stroke(); }
    c.restore();
  };
  const rearOn = power * (1 - decouple);
  shaft([[120, 0], [dcx + 50, 0]], power);
  shaft([[dcx - 50, 0], [rX, 0]], rearOn);
  shaft([[fX, -40], [fX, -200]], power); shaft([[fX, 40], [fX, 200]], power);
  shaft([[rX, -40], [rX, -200]], rearOn); shaft([[rX, 40], [rX, 200]], rearOn);
  // Caja del diferencial central: se abre (las dos mitades se separan) al desacoplar.
  const gapD = 26 * ease.inOut(decouple);
  const dCol = stress > 0 ? mixRGB([232, 233, 230], [215, 38, 45], stress) : COLOR.paper;
  c.fillStyle = COLOR.ink; c.strokeStyle = dCol; c.lineWidth = 3 * px;
  rr(c, dcx - 50 - gapD, -44, 50, 88, 8); c.fill(); c.stroke();
  rr(c, dcx + gapD, -44, 50, 88, 8); c.fill(); c.stroke();
  if (stress > 0) { c.save(); c.globalAlpha *= stress * (0.6 + 0.4 * Math.sin(t * 30)); c.fillStyle = COLOR.red; rr(c, dcx - 50, -44, 100, 88, 8); c.fill(); c.restore(); }
  for (const [x, y] of [[fX, 0], [rX, 0]]) { rr(c, x - 40, y - 40, 80, 80, 10); c.fillStyle = COLOR.ink; c.fill(); c.strokeStyle = COLOR.paper; c.stroke(); }
  // Ruedas con freno: amarillo = tracciona, rojo = bloqueada.
  [[fX, -226, 1], [fX, 226, 1], [rX, -226, 0], [rX, 226, 0]].forEach(([x, y, front]) => {
    rr(c, x - 75, y - 30, 150, 60, 14); c.fillStyle = COLOR.ink; c.fill();
    const on = front ? power : rearOn * (1 - rearLock);
    if (on > 0) { c.save(); c.globalAlpha *= on * 0.85; c.fillStyle = COLOR.yellow; c.fill(); c.restore(); }
    if (!front && rearLock > 0) { c.save(); c.globalAlpha *= rearLock; c.fillStyle = COLOR.red; c.fill(); c.restore(); }
    c.strokeStyle = COLOR.paper; c.lineWidth = 3 * px; c.stroke();
  });
  // Línea hidráulica trasera del freno de mano.
  if (rearPress > 0) {
    c.save(); c.globalAlpha *= rearPress; c.strokeStyle = COLOR.blue; c.lineWidth = 5 * px; c.setLineDash([14, 10]); c.lineDashOffset = t * 120;
    c.beginPath(); c.moveTo(-40, -120); c.lineTo(rX + 60, -120); c.lineTo(rX + 60, -190); c.moveTo(rX + 60, -120); c.lineTo(rX + 60, 120); c.lineTo(rX + 60, 190); c.stroke(); c.restore();
  }
  if (frontPress > 0) {
    c.save(); c.globalAlpha *= frontPress; c.strokeStyle = COLOR.blue; c.lineWidth = 5 * px; c.setLineDash([14, 10]); c.lineDashOffset = t * 120;
    c.beginPath(); c.moveTo(80, -150); c.lineTo(fX - 60, -150); c.lineTo(fX - 60, -190); c.moveTo(fX - 60, -150); c.lineTo(fX - 60, 190); c.stroke(); c.restore();
  }
  // Palanca con sensor de presión y señal a la centralita.
  if (sensor > 0) {
    c.save(); c.globalAlpha *= sensor;
    c.fillStyle = COLOR.blue; c.beginPath(); c.arc(-40, -120, 16, 0, Math.PI * 2); c.fill();
    c.strokeStyle = COLOR.yellow; c.lineWidth = 3 * px; c.setLineDash([6, 8]); c.lineDashOffset = -t * 160;
    c.beginPath(); c.moveTo(-40, -120); c.lineTo(-40, -70); c.lineTo(0, -70); c.lineTo(0, -46); c.stroke();
    c.restore();
  }
  c.restore();
}
// ---------------------------------------------------------------------------
// Utilidades de plano.

function grayOf(key) {
  if (!layers.gray[key]) {
    const im = A[key];
    const c = makeCanvas(im.width, im.height);
    const g = c.getContext('2d');
    g.filter = 'grayscale(1) contrast(1.06)';
    g.drawImage(im, 0, 0);
    layers.gray[key] = c;
  }
  return layers.gray[key];
}
const at = (i, d = 0) => V(i) + d;
// Amplía alrededor de (x, y) y lo coloca en (Fx, Fy) de la pantalla.
function focus(x, y, z, Fx, Fy, fn) { ctx.save(); ctx.translate(Fx, Fy); ctx.scale(z, z); ctx.translate(-x, -y); fn(); ctx.restore(); }

// Tramos del vídeo: a cámara lenta se funden dos fotogramas vecinos.
export const CLIP_N = { salida: 249, paddock: 429, curso: 390, frenada: 234, tramo: 249, loeb: 450, final: 315 };
function drawSeg(seg, local, { zoom = 1.03, fx = 0.5, fy = 0.5, dark = 0 } = {}) {
  const fr = A.clips?.[seg];
  if (!fr) { bg(); return; }
  const f = clamp(local * CLIP_FPS, 0, CLIP_N[seg] - 1);
  const k = Math.floor(f), a = f - k;
  drawCover(ctx, fr[k], 0, 0, W, H, { zoom, fx, fy });
  if (a > 0.02 && fr[k + 1]) { ctx.save(); ctx.globalAlpha = a; drawCover(ctx, fr[k + 1], 0, 0, W, H, { zoom, fx, fy }); ctx.restore(); }
  if (dark > 0) { ctx.fillStyle = `rgba(11,12,14,${dark})`; ctx.fillRect(0, 0, W, H); }
  vignette(ctx, 0, 0, W, H, 0.5);
}
function scrimB(h = 560, a = 0.8) {
  const g = ctx.createLinearGradient(0, H - h, 0, H);
  g.addColorStop(0, 'rgba(11,12,14,0)');
  g.addColorStop(1, `rgba(11,12,14,${a})`);
  ctx.fillStyle = g;
  ctx.fillRect(0, H - h, W, h);
}
// Plano de archivo: guarda el tramo, su inicio y su velocidad para que la mezcla coloque el sonido real del coche.
const kClip = (o) => { const f = (t, s0, s1) => {
  bg();
  drawSeg(o.seg, (o.from ?? 0) + (t - s0) * (o.speed ?? 1), { zoom: lerp(o.z?.[0] ?? 1.03, o.z?.[1] ?? 1.08, ease.inOut(span(t, s0, s1))), fx: o.fx ?? 0.5, fy: o.fy ?? 0.4, dark: o.dark ?? 0.08 });
  scrimB();
  titleBlock(t, o, s0);
  o.extra?.(t, s0, s1);
}; f.seg = o.seg; f.from = o.from ?? 0; f.speed = o.speed ?? 1; return f; };
const kPhoto3 = (o) => (t, s0, s1) => {
  photo3D(o.img, t, s0, s1, { fx: o.fx ?? 0.5, fy: o.fy ?? 0.5, yaw: o.yaw ?? [-0.06, 0.03], zoom: o.zoom ?? [1.12, 1.03], dark: o.dark ?? 0.38, gray: o.gray });
  if (o.pos !== 'top') scrimB(560, 0.82);
  titleBlock(t, o, s0);
  o.extra?.(t, s0, s1);
};
function side(t, tagStr, title, tt, { y = 230, size = 96, colors, label: lab, labelT, maxW = 700, lead, labColor = DIM } = {}) {
  if (tagStr) tag(t, tagStr, M, y - size - 10, tt - 0.25);
  lines(t, title, M, y, lead ?? size * 1.05, size, tt, { maxW, colors });
  if (lab) label(ctx, lab, M, y + (title.length - 1) * (lead ?? size * 1.05) + 70, labColor, prog(t, labelT ?? tt + 0.8, (labelT ?? tt + 0.8) + 0.5), { size: 36, spacing: 0, weight: 600 });
}
const ERAS = ['AÑOS 60', 'AÑOS 70', 'AÑOS 80', 'AÑOS 90', 'WRC', 'RALLY1'];
function drawEras(t, idx, appear, y = 1000) {
  const x0 = M, x1 = W - M;
  ctx.save(); ctx.globalAlpha *= appear;
  ctx.fillStyle = 'rgba(232,233,230,0.25)'; ctx.fillRect(x0, y, x1 - x0, 2);
  ctx.fillStyle = COLOR.red; ctx.fillRect(x0, y - 1, (x1 - x0) * ease.inOut(clamp(appear)) * (idx + 0.5) / ERAS.length, 4);
  ctx.restore();
  ERAS.forEach((e, i) => {
    const x = lerp(x0, x1, (i + 0.5) / ERAS.length);
    ctx.save(); ctx.globalAlpha *= appear; ctx.fillStyle = i === idx ? COLOR.red : i < idx ? COLOR.paper : 'rgba(232,233,230,0.4)';
    ctx.beginPath(); ctx.arc(x, y + 1, i === idx ? 9 : 5, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    label(ctx, e, x, y - 22, i === idx ? COLOR.paper : DIM, appear, { size: 20, spacing: 6, weight: 700, align: 'center' });
  });
}
const kChapter = (o) => (t, s0, s1) => {
  bg();
  const u = span(t, s0, s1);
  if (o.img) photo(o.img, 0, 0, W, H, { zoom: lerp(o.z?.[0] ?? 1.12, o.z?.[1] ?? 1.03, ease.out(u)), fx: o.fx ?? 0.5, fy: o.fy ?? 0.5 }, { dark: 0.55, vig: 0.6, gray: o.gray });
  tag(t, o.tag, M, 420, o.tagT ?? o.tt - 0.2);
  lines(t, o.title, M, 560, 150, 150, o.tt, { colors: o.colors });
  if (o.label) label(ctx, o.label, M, 560 + (o.title.length - 1) * 150 + 90, COLOR.paper, prog(t, o.labelT, o.labelT + 0.5), { size: 44, spacing: 0, weight: 600 });
  if (o.era != null) drawEras(t, o.era, ease.out(prog(t, s0 + 0.2, s0 + 1.0)));
};
// Rótulo técnico pequeño con línea guía hacia un punto.
function pin(t, x, y, lx, ly, str, t0, color = COLOR.paper, align = null) {
  const p = ease.outExpo(prog(t, t0, t0 + 0.5));
  if (p <= 0) return;
  ctx.save(); ctx.globalAlpha *= p; ctx.strokeStyle = 'rgba(232,233,230,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lerp(x, lx, p), lerp(y, ly, p)); ctx.stroke();
  ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 6, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  const al = align ?? (lx < x ? 'right' : 'left');
  label(ctx, str, lx + (al === 'right' ? -12 : al === 'left' ? 12 : 0), ly + 8, color, prog(t, t0 + 0.2, t0 + 0.6), { size: 24, spacing: 6, weight: 700, align: al });
}
// Barra de magnitud con nombre y valor.
function meter(t, x, y, w, v, appear, name, color, { valueStr = null, h = 22 } = {}) {
  if (appear <= 0) return;
  ctx.save(); ctx.globalAlpha *= appear;
  ctx.fillStyle = 'rgba(232,233,230,0.14)'; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = color; ctx.fillRect(x, y, w * clamp(v), h);
  ctx.restore();
  label(ctx, name, x, y - 16, DIM, appear, { size: 22, spacing: 6, weight: 700 });
  if (valueStr) label(ctx, valueStr, x + w, y - 16, COLOR.paper, appear, { size: 22, spacing: 2, weight: 700, align: 'right' });
}
const spinRot = (t, t0, rps0, rps1 = rps0, d = 1) => {
  // giro con régimen que pasa linealmente de rps0 a rps1 en d segundos (integral exacta).
  const u = Math.max(0, t - t0), k = Math.min(u, d);
  const a = rps0 * k + (rps1 - rps0) * k * k / (2 * d) + rps1 * Math.max(0, u - d);
  return a * Math.PI * 2;
};


// ---------------------------------------------------------------------------
// Componentes de la centralita (1): motor 3D mínimo, la ECU en 3D, la placa analógica,
// el carburador en sección y el cilindro del anti-lag.

// Proyección axonométrica (ortográfica) con guiñada y cabeceo. x derecha, y hacia el fondo, z arriba.
// Devuelve [x, y, profundidad]; más profundidad = más cerca de la cámara.
function proj3(cx, cy, s, yaw, pitch) {
  const cyw = Math.cos(yaw), syw = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
  const f = (x, y, z) => {
    const X = x * cyw - y * syw, Y = x * syw + y * cyw;
    return [cx + X * s, cy + (-z * cp - Y * sp) * s, -Y * cp + z * sp];
  };
  f.n = (nx, ny, nz) => { const X = nx * cyw - ny * syw, Y = nx * syw + ny * cyw; return [X, Y, nz, -Y * cp + nz * sp]; };
  return f;
}
const LIGHT = (() => { const v = [-0.45, -0.55, 0.72]; const m = Math.hypot(...v); return v.map((x) => x / m); })();
function shadeRGB(rgb, f, n) {
  const [X, Y, Z] = f.n(...n);
  const k = 0.42 + 0.58 * clamp(X * LIGHT[0] + Y * LIGHT[1] + Z * LIGHT[2]);
  return `rgb(${rgb.map((v) => Math.round(v * k)).join(',')})`;
}
function quad(pts, fill, stroke = null, lw = 1.5) {
  const c = ctx;
  c.beginPath(); c.moveTo(pts[0][0], pts[0][1]);
  for (const p of pts.slice(1)) c.lineTo(p[0], p[1]);
  c.closePath();
  if (fill) { c.fillStyle = fill; c.fill(); }
  if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); }
}
// Textura en una cara plana: con proyección paralela, la cara es un paralelogramo y basta una transformación afín.
function texFace(img, P0, P1, P3) {
  const c = ctx;
  c.save();
  c.transform((P1[0] - P0[0]) / img.width, (P1[1] - P0[1]) / img.width, (P3[0] - P0[0]) / img.height, (P3[1] - P0[1]) / img.height, P0[0], P0[1]);
  c.drawImage(img, 0, 0);
  c.restore();
}
// Caja con las caras visibles sombreadas. `top`: textura opcional para la cara superior.
function box3(f, x0, y0, z0, x1, y1, z1, rgb, { top = null, topRGB = null, stroke = 'rgba(232,233,230,0.28)', lw = 1.2 } = {}) {
  const F = [
    [[0, 0, 1], [[x0, y1, z1], [x1, y1, z1], [x1, y0, z1], [x0, y0, z1]], 'top'],
    [[0, -1, 0], [[x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]]],
    [[0, 1, 0], [[x1, y1, z0], [x0, y1, z0], [x0, y1, z1], [x1, y1, z1]]],
    [[-1, 0, 0], [[x0, y1, z0], [x0, y0, z0], [x0, y0, z1], [x0, y1, z1]]],
    [[1, 0, 0], [[x1, y0, z0], [x1, y1, z0], [x1, y1, z1], [x1, y0, z1]]],
    [[0, 0, -1], [[x0, y0, z0], [x1, y0, z0], [x1, y1, z0], [x0, y1, z0]]],
  ];
  for (const [n, pts, kind] of F) {
    if (f.n(...n)[3] <= 1e-4) continue;
    const P = pts.map((p) => f(...p));
    quad(P, shadeRGB(kind === 'top' && topRGB ? topRGB : rgb, f, n), stroke, lw);
    if (kind === 'top' && top) texFace(top, P[0], P[1], P[3]);
  }
}
const depth3 = (f, x, y, z) => f(x, y, z)[2];

// Cilindro con eje según -y (conector circular en la cara frontal).
function cylY(f, x, z, r, y0, y1, rgb, faceFn = null) {
  const N = 28;
  const ring = (y) => Array.from({ length: N }, (_, i) => { const a = (i / N) * Math.PI * 2; return f(x + Math.cos(a) * r, y, z + Math.sin(a) * r); });
  const A0 = ring(y0), A1 = ring(y1);
  // Envolvente: cuadriláteros laterales visibles.
  for (let i = 0; i < N; i++) {
    const a = ((i + 0.5) / N) * Math.PI * 2;
    const n = [Math.cos(a), 0, Math.sin(a)];
    if (f.n(...n)[3] <= 0) continue;
    quad([A0[i], A0[(i + 1) % N], A1[(i + 1) % N], A1[i]], shadeRGB(rgb, f, n), null);
  }
  const front = f.n(0, -1, 0)[3] > 0 ? A0 : A1;
  quad(front, shadeRGB(rgb.map((v) => v * 0.55), f, [0, -1, 0]), 'rgba(232,233,230,0.35)', 1.5);
  faceFn?.(front);
}

// Textura de la placa base (estática, con semilla) y pulsos de datos animados.
const PCB_W = 980, PCB_H = 660; // 2 px por unidad: placa de 490 × 330
const CHIPS = [
  { id: 'mcu', x0: -10, y0: -60, x1: 120, y1: 70, h: 9, name: 'MICROCONTROLADOR' },
  { id: 'flash', x0: -160, y0: 40, x1: -60, y1: 90, h: 7, name: 'MEMORIA FLASH' },
  { id: 'ram', x0: -160, y0: -30, x1: -90, y1: 10, h: 7, name: 'RAM' },
  { id: 'can1', x0: -225, y0: -130, x1: -185, y1: -100, h: 6, name: 'CAN' },
  { id: 'can2', x0: -170, y0: -130, x1: -130, y1: -100, h: 6, name: 'CAN' },
  { id: 'reg', x0: 160, y0: 80, x1: 225, y1: 140, h: 12, name: 'REGULADOR' },
  ...Array.from({ length: 8 }, (_, i) => ({ id: `drv${i}`, x0: 150 + (i % 4) * 22, y0: -140 + Math.floor(i / 4) * 40, x1: 166 + (i % 4) * 22, y1: -116 + Math.floor(i / 4) * 40, h: 6, name: 'POTENCIA' })),
];
const toTex = (x, y) => [(x + 245) * 2, (165 - y) * 2];
let PCB_STATIC = null, PCB_TRACES = null;
function pcbStatic() {
  if (PCB_STATIC) return PCB_STATIC;
  const cv = makeCanvas(PCB_W, PCB_H), g = cv.getContext('2d');
  g.fillStyle = '#1E2226'; g.fillRect(0, 0, PCB_W, PCB_H);
  g.strokeStyle = 'rgba(201,162,74,0.55)'; g.lineWidth = 2;
  const R = rng(11);
  PCB_TRACES = [];
  const mcu = CHIPS[0];
  // Pistas en ángulo recto desde el microcontrolador hacia los demás integrados y el conector frontal.
  for (let i = 0; i < 60; i++) {
    const side = i % 4;
    const [sx, sy] = side === 0 ? [mcu.x0, lerp(mcu.y0 + 8, mcu.y1 - 8, R())] : side === 1 ? [mcu.x1, lerp(mcu.y0 + 8, mcu.y1 - 8, R())]
      : side === 2 ? [lerp(mcu.x0 + 8, mcu.x1 - 8, R()), mcu.y0] : [lerp(mcu.x0 + 8, mcu.x1 - 8, R()), mcu.y1];
    const tx = lerp(-235, 235, R()), ty = side === 2 ? -158 : side === 3 ? 158 : lerp(-150, 150, R());
    const mid = side < 2 ? [[sx + (side === 0 ? -1 : 1) * (10 + R() * 30), sy]] : [[sx, sy + (side === 2 ? -1 : 1) * (10 + R() * 30)]];
    const p1 = mid[0];
    const pts = side < 2 ? [[sx, sy], p1, [p1[0], ty], [tx, ty]] : [[sx, sy], p1, [tx, p1[1]], [tx, ty]];
    PCB_TRACES.push(pts.map(([x, y]) => toTex(x, y)));
  }
  // Bus del conector: pistas paralelas hacia el borde frontal.
  for (let i = 0; i < 26; i++) {
    const x = -220 + i * 17;
    PCB_TRACES.push([toTex(x, -164), toTex(x, -150 + (i % 3) * 6), toTex(lerp(-200, 200, i / 25) * 0.55, -100 + (i % 5) * 6)]);
  }
  for (const tr of PCB_TRACES) { g.beginPath(); g.moveTo(...tr[0]); for (const p of tr.slice(1)) g.lineTo(...p); g.stroke(); }
  // Vías y pads.
  g.fillStyle = 'rgba(201,162,74,0.8)';
  for (const tr of PCB_TRACES) for (const p of [tr.at(-1)]) { g.beginPath(); g.arc(p[0], p[1], 3.2, 0, Math.PI * 2); g.fill(); }
  // Serigrafía de los contornos de componente y de los condensadores.
  g.strokeStyle = 'rgba(232,233,230,0.35)'; g.lineWidth = 1.5;
  for (const ch of CHIPS) { const [a, b] = toTex(ch.x0 - 4, ch.y1 + 4), [c2, d] = toTex(ch.x1 + 4, ch.y0 - 4); g.strokeRect(a, b, c2 - a, d - b); }
  for (let i = 0; i < 18; i++) { const [x, y] = toTex(lerp(-230, 230, R()), lerp(-60, 150, R())); g.beginPath(); g.arc(x, y, 6, 0, Math.PI * 2); g.stroke(); }
  // Peine del conector en el borde frontal.
  g.fillStyle = 'rgba(201,162,74,0.9)';
  for (let i = 0; i < 26; i++) { const [x, y] = toTex(-220 + i * 17, -160); g.fillRect(x - 4, y - 6, 8, 12); }
  PCB_STATIC = cv;
  return cv;
}
function pcbTexture(t, pulse) {
  const base = pcbStatic();
  if (!layers.pcb) layers.pcb = makeCanvas(PCB_W, PCB_H);
  const cv = layers.pcb, g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.drawImage(base, 0, 0);
  if (pulse > 0) {
    g.save(); g.globalAlpha = pulse; g.strokeStyle = COLOR.yellow; g.lineWidth = 4; g.lineCap = 'round';
    PCB_TRACES.forEach((tr, i) => {
      const P = poly(tr), ph = ((t * (0.6 + (i % 7) * 0.13) + i * 0.137) % 1.4) - 0.2;
      if (ph < 0 || ph > 1) return;
      const a = pointAt(P, ph), b = pointAt(P, clamp(ph + 70 / P.len));
      g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(b[0], b[1]); g.stroke();
    });
    g.restore();
  }
  return cv;
}

// La ECU de competición en 3D: carcasa de aluminio con aletas, tres conectores circulares, placa y componentes.
// open: la tapa sube; lift: la placa sale de la carcasa; pulse: datos por las pistas. Devuelve la proyección.
function drawECU3D(t, { cx, cy, s = 1, yaw = -0.55, pitch = 0.62, open = 0, lift = 0, pulse = 0, appear = 1, tint = null, lidFade = false } = {}) {
  if (appear <= 0) return null;
  const f = proj3(cx, cy, s, yaw, pitch);
  ctx.save(); ctx.globalAlpha *= appear;
  const ALU = tint ?? [150, 155, 162], DARK = [64, 68, 74];
  const lidZ = 70 + open * 460, pcbZ = 44 + lift * 150;
  // Pestañas de anclaje.
  for (const [x, y] of [[-290, -110], [-290, 70], [260, -110], [260, 70]]) box3(f, x, y, 0, x + 30, y + 40, 8, ALU);
  // Bandeja (paredes) y fondo interior.
  box3(f, -260, -180, 0, 260, 180, 70, ALU, { topRGB: [40, 43, 48] });
  // Borde interior visible cuando la tapa no está.
  if (open > 0.02) {
    const P = [f(-246, 166, 70), f(246, 166, 70), f(246, -166, 70), f(-246, -166, 70)];
    ctx.save(); ctx.globalAlpha *= clamp(open * 4); quad(P, 'rgba(11,12,14,0.85)', 'rgba(232,233,230,0.2)'); ctx.restore();
  }
  // Conectores circulares con sus anillos de color.
  const rings = [COLOR.yellow, COLOR.red, COLOR.blue];
  [-160, -10, 140].forEach((x, i) => cylY(f, x, 36, 30, -180 - 34, -180, [70, 74, 80], (front) => {
    ctx.save(); ctx.strokeStyle = rings[i]; ctx.lineWidth = 3 * s;
    ctx.beginPath(); front.forEach((p, k) => (k ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath(); ctx.stroke();
    // Contactos.
    ctx.fillStyle = 'rgba(201,162,74,0.9)';
    for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; const p = f(x + Math.cos(a) * 16, -180 - 34, 36 + Math.sin(a) * 16); ctx.beginPath(); ctx.arc(p[0], p[1], 2.2 * s, 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }));
  // Placa y componentes (ordenados por profundidad).
  if (lift > 0 || open > 0.05) {
    box3(f, -245, -165, pcbZ, 245, 165, pcbZ + 4, [36, 40, 44], { top: pcbTexture(t, pulse) });
    const list = CHIPS.map((ch) => ({ ch, d: depth3(f, (ch.x0 + ch.x1) / 2, (ch.y0 + ch.y1) / 2, pcbZ) })).sort((a, b) => a.d - b.d);
    for (const { ch } of list) box3(f, ch.x0, ch.y0, pcbZ + 4, ch.x1, ch.y1, pcbZ + 4 + ch.h, ch.id === 'reg' ? [120, 124, 130] : [28, 30, 34], { stroke: 'rgba(232,233,230,0.22)' });
    // Marca del microcontrolador.
    const m = CHIPS[0], c0 = f((m.x0 + m.x1) / 2, (m.y0 + m.y1) / 2, pcbZ + 4 + m.h);
    ctx.save(); ctx.fillStyle = 'rgba(232,233,230,0.18)'; ctx.beginPath(); ctx.arc(c0[0] - 30 * s, c0[1] + 8 * s, 4 * s, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  // Tapa con aletas de disipación.
  const lidA = lidFade ? 1 - clamp((open - 0.75) / 0.25) : 1;
  if (lidA > 0) {
    ctx.save(); ctx.globalAlpha *= lidA;
    box3(f, -260, -180, lidZ, 260, 180, lidZ + 10, ALU);
    const fins = Array.from({ length: 13 }, (_, k) => -228 + k * 38).map((x) => ({ x, d: depth3(f, x, 0, lidZ + 20) })).sort((a, b) => a.d - b.d);
    for (const { x } of fins) box3(f, x - 7, -168, lidZ + 10, x + 7, 168, lidZ + 40, ALU);
    ctx.restore();
  }
  ctx.restore();
  f.pcbZ = pcbZ; f.lidZ = lidZ;
  return f;
}
// Rótulos de los componentes de la placa (con línea guía), en pantalla.
function ecuLabels(t, f, list, t0, step = 0.35) {
  if (!f) return;
  list.forEach(([id, lx, ly, str], i) => {
    const ch = CHIPS.find((c) => c.id === id);
    let p;
    if (ch) p = f((ch.x0 + ch.x1) / 2, (ch.y0 + ch.y1) / 2, f.pcbZ + 4 + ch.h);
    else if (id === 'conn') p = f(-10, -214, 36);
    else if (id === 'case') p = f(260, 60, 50);
    else if (id === 'lid') p = f(150, 0, f.lidZ + 40);
    pin(t, p[0], p[1], lx, ly, str, t0 + i * step, COLOR.paper);
  });
}

// ---------------------------------------------------------------------------
// Placa analógica de los primeros 80, vista desde arriba: transistores, resistencias, pistas gruesas y la ROM en su zócalo.
function drawAnalogBoard(t, { cx, cy, s = 1, appear = 1, out = 0, inn = 1, solder = 0, iron = null, highlight = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha *= appear;
  // Placa.
  rr(c, -460, -300, 920, 600, 18); c.fillStyle = '#1E2226'; c.fill(); c.strokeStyle = 'rgba(232,233,230,0.35)'; c.lineWidth = 2; c.stroke();
  // Pistas gruesas a mano alzada (curvas suaves, como las placas de la época).
  const R = rng(5);
  c.strokeStyle = 'rgba(201,162,74,0.5)'; c.lineWidth = 7; c.lineCap = 'round';
  for (let i = 0; i < 22; i++) {
    const x0 = lerp(-420, 420, R()), y0 = lerp(-260, 260, R()), x1 = lerp(-420, 420, R()), y1 = lerp(-260, 260, R());
    c.beginPath(); c.moveTo(x0, y0); c.bezierCurveTo(x0, (y0 + y1) / 2, x1, (y0 + y1) / 2, x1, y1); c.stroke();
  }
  c.fillStyle = 'rgba(201,162,74,0.85)';
  for (let i = 0; i < 40; i++) { c.beginPath(); c.arc(lerp(-430, 430, R()), lerp(-270, 270, R()), 7, 0, Math.PI * 2); c.fill(); }
  // Transistores de potencia (TO-3) y pequeños (TO-92).
  for (const [x, y] of [[-330, -180], [-200, -180], [-330, -40]]) {
    c.fillStyle = '#8C9096'; c.beginPath(); c.ellipse(x, y, 62, 44, 0, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#5A5E64'; c.beginPath(); c.arc(x, y, 30, 0, Math.PI * 2); c.fill();
    c.fillStyle = COLOR.ink; for (const d of [-46, 46]) { c.beginPath(); c.arc(x + d, y, 7, 0, Math.PI * 2); c.fill(); }
  }
  for (let i = 0; i < 6; i++) { const x = -120 + i * 44, y = -210; c.fillStyle = '#2A2D32'; c.beginPath(); c.arc(x, y, 15, Math.PI, 0); c.lineTo(x + 15, y + 10); c.lineTo(x - 15, y + 10); c.closePath(); c.fill(); }
  // Resistencias con bandas.
  const bands = [COLOR.red, COLOR.yellow, COLOR.fire, COLOR.paper];
  for (let i = 0; i < 9; i++) {
    const x = 160 + (i % 3) * 90, y = -230 + Math.floor(i / 3) * 70;
    c.strokeStyle = '#8C9096'; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 40, y); c.lineTo(x + 40, y); c.stroke();
    rr(c, -24 + x, y - 11, 48, 22, 10); c.fillStyle = '#C8B48A'; c.fill();
    for (let b = 0; b < 3; b++) { c.fillStyle = bands[(i + b) % 4]; c.fillRect(x - 14 + b * 10, y - 11, 5, 22); }
  }
  // Condensadores electrolíticos.
  for (const [x, y, r] of [[-60, 120, 34], [20, 150, 26], [-160, 170, 30]]) {
    c.fillStyle = '#3A4E6A'; c.beginPath(); c.arc(x, y, r, 0, Math.PI * 2); c.fill();
    c.strokeStyle = 'rgba(232,233,230,0.5)'; c.lineWidth = 2; c.beginPath(); c.moveTo(x - r * 0.5, y); c.lineTo(x + r * 0.5, y); c.moveTo(x, y - r * 0.5); c.lineTo(x, y + r * 0.5); c.stroke();
  }
  // Zócalo de la ROM y los dos chips (el viejo sale, el nuevo entra).
  const zx = 230, zy = 120, zw = 240, zh = 110;
  c.fillStyle = '#2A2D32'; c.fillRect(zx - zw / 2 - 12, zy - zh / 2 - 12, zw + 24, zh + 24);
  c.fillStyle = 'rgba(201,162,74,0.9)';
  const pinsX = Array.from({ length: 12 }, (_, i) => zx - zw / 2 + 10 + i * ((zw - 20) / 11));
  for (const x of pinsX) for (const y of [zy - zh / 2 - 6, zy + zh / 2 + 6]) c.fillRect(x - 4, y - 5, 8, 10);
  const chip = (dx, dy, a, fresh) => {
    if (a <= 0) return;
    c.save(); c.globalAlpha *= a; c.translate(zx + dx, zy + dy);
    c.shadowColor = 'rgba(0,0,0,0.6)'; c.shadowBlur = Math.abs(dy) * 0.3 + Math.abs(dx) * 0.1; c.shadowOffsetY = 8;
    rr(c, -zw / 2, -zh / 2, zw, zh, 6); c.fillStyle = '#121418'; c.fill(); c.shadowColor = 'transparent';
    c.strokeStyle = 'rgba(232,233,230,0.3)'; c.lineWidth = 1.5; c.stroke();
    c.fillStyle = 'rgba(232,233,230,0.25)'; c.beginPath(); c.arc(-zw / 2, 0, 12, -Math.PI / 2, Math.PI / 2); c.fill();
    if (fresh) { rr(c, -70, -24, 140, 48, 4); c.fillStyle = COLOR.yellow; c.fill(); }
    c.font = FONT.text(800, 30); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fresh ? COLOR.ink : 'rgba(232,233,230,0.7)';
    c.fillText('ROM', 0, 2);
    c.restore();
  };
  chip(lerp(0, 520, ease.inOut(out)), lerp(0, -260, ease.inOut(out)), 1 - clamp((out - 0.8) * 5), false);
  chip(lerp(-560, 0, ease.out(inn)), lerp(-300, 0, ease.out(inn)), clamp(inn * 4), true);
  // Soldaduras: los pines se iluminan uno a uno según `solder` (0..1).
  const all = pinsX.flatMap((x) => [[x, zy - zh / 2 - 6], [x, zy + zh / 2 + 6]]);
  all.forEach(([x, y], i) => {
    const k = clamp(solder * all.length - i);
    if (k <= 0) return;
    const hot = clamp(1 - (solder * all.length - i - 1) / 4);
    c.fillStyle = heatCol(0.55 + 0.45 * hot, 1); c.beginPath(); c.arc(x, y, 7, 0, Math.PI * 2); c.fill();
    if (hot > 0.2) { c.save(); c.globalAlpha *= hot * 0.5; c.fillStyle = COLOR.fire; c.beginPath(); c.arc(x, y, 16, 0, Math.PI * 2); c.fill(); c.restore(); }
  });
  // Soldador: punta que recorre los pines.
  if (iron) {
    const idx = clamp(Math.floor(solder * all.length), 0, all.length - 1);
    const [x, y] = all[idx];
    c.save(); c.globalAlpha *= iron; c.translate(x, y); c.rotate(-0.6);
    c.fillStyle = '#8C9096'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-10, -60); c.lineTo(10, -60); c.closePath(); c.fill();
    c.fillStyle = '#5A5E64'; c.fillRect(-14, -150, 28, 90);
    c.fillStyle = COLOR.red; rr(c, -22, -380, 44, 230, 18); c.fill();
    c.restore();
  }
  if (highlight > 0) {
    c.save(); c.globalAlpha *= highlight; c.strokeStyle = COLOR.yellow; c.lineWidth = 4; c.setLineDash([12, 10]);
    c.strokeRect(zx - zw / 2 - 30, zy - zh / 2 - 30, zw + 60, zh + 60); c.restore();
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Carburador horizontal en sección: difusor (venturi), mariposa, cuba con flotador, chiclé y surtidor.
// air: caudal de aire (0..1); fuel: gasolina aspirada (0..1); rich: mezcla más rica (en altura).
function drawCarb(t, { cx, cy, s = 1, appear = 1, air = 1, fuel = 1, labels = 0, throttle = 0.7, rich = 0, depress = 1, atm = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha *= appear;
  c.lineJoin = 'round';
  // Paredes del conducto: el difusor estrecha el paso en el centro.
  const wall = (sgn) => poly(catmull([[-620, sgn * 150], [-380, sgn * 150], [-150, sgn * 82], [0, sgn * 70], [150, sgn * 82], [380, sgn * 140], [620, sgn * 140]], false, 10));
  const top = wall(-1), bot = wall(1);
  const body = (P, sgn) => {
    c.beginPath(); c.moveTo(P.pts[0][0], P.pts[0][1]); for (const p of P.pts) c.lineTo(p[0], p[1]);
    c.lineTo(620, sgn * 240); c.lineTo(-620, sgn * 240); c.closePath();
  };
  for (const [P, sgn] of [[top, -1], [bot, 1]]) { body(P, sgn); c.fillStyle = COLOR.ink2; c.fill(); hatch(c, () => body(P, sgn), 16, 0.12); }
  c.strokeStyle = COLOR.line; c.lineWidth = 3;
  for (const P of [top, bot]) { c.beginPath(); c.moveTo(P.pts[0][0], P.pts[0][1]); for (const p of P.pts) c.lineTo(p[0], p[1]); c.stroke(); }
  // Cuba debajo, con nivel de gasolina y flotador.
  const bx = -360, by = 300, bw = 260, bh = 220;
  c.fillStyle = COLOR.ink; c.fillRect(bx - bw / 2, by - bh / 2 + 40, bw, bh);
  c.fillStyle = 'rgba(233,168,37,0.55)'; c.fillRect(bx - bw / 2, by - 10, bw, bh / 2 + 50);
  c.strokeStyle = COLOR.line; c.lineWidth = 3; c.strokeRect(bx - bw / 2, by - bh / 2 + 40, bw, bh);
  rr(c, bx - 70, by - 40, 140, 40, 14); c.fillStyle = '#8C9096'; c.fill();
  // Respiradero: presión atmosférica sobre la gasolina.
  if (atm > 0) {
    for (let k = 0; k < 3; k++) arrowPath([[bx - 80 + k * 80, by - 120], [bx - 80 + k * 80, by - 30]], ease.out(clamp(atm * 1.5 - k * 0.2)), COLOR.blue, 4, 14);
  }
  // Chiclé y conducto hasta el surtidor en la garganta.
  const jet = poly([[bx, by + 120], [bx + 160, by + 120], [bx + 360, by + 120], [bx + 360, 60]]);
  c.strokeStyle = 'rgba(233,168,37,0.85)'; c.lineWidth = 10; c.beginPath(); c.moveTo(...jet.pts[0]); for (const p of jet.pts) c.lineTo(...p); c.stroke();
  c.fillStyle = COLOR.yellow; c.beginPath(); c.moveTo(bx + 140, by + 104); c.lineTo(bx + 180, by + 112); c.lineTo(bx + 180, by + 128); c.lineTo(bx + 140, by + 136); c.closePath(); c.fill();
  flowLine(jet, t, { color: COLOR.paper, width: 4, amount: fuel * 0.9, speed: 0.7, dash: [10, 18] });
  // Surtidor.
  c.fillStyle = '#8C9096'; c.fillRect(-12, 50, 24, 30);
  // Mariposa a la salida.
  c.save(); c.translate(420, 0); c.rotate(lerp(Math.PI / 2, 0.15, throttle));
  rr(c, -10, -138, 20, 276, 8); c.fillStyle = '#8C9096'; c.fill(); c.restore();
  c.fillStyle = COLOR.ink; c.beginPath(); c.arc(420, 0, 10, 0, Math.PI * 2); c.fill();
  // Aire: líneas de corriente que se juntan en la garganta (más rápidas).
  for (let k = -2; k <= 2; k++) {
    const pts = [];
    for (let i = 0; i <= 40; i++) { const x = lerp(-600, 600, i / 40); const w = lerp(150, 70, Math.exp(-((x / 260) ** 2))) - 22; pts.push([x, (k / 2.6) * w]); }
    flowLine(poly(pts), t, { color: COLOR.blue, width: 5, amount: air * 0.85, speed: 1.3, dash: [30, 26], offset: k * 13 });
  }
  // Gasolina pulverizada que sale del surtidor y viaja con el aire.
  if (fuel > 0) {
    const R = rng(4);
    c.save();
    for (let i = 0; i < 46; i++) {
      const ph = (t * (0.55 + R() * 0.3) + R()) % 1;
      const x = lerp(0, 600, ph), spread = 16 + ph * 70;
      const y = 50 - ph * 60 + (R() - 0.5) * spread;
      c.globalAlpha = appear * fuel * (1 - ph * 0.6) * clamp(0.6 + rich);
      c.fillStyle = rich > 0.3 && i % 2 ? COLOR.fire : COLOR.yellow;
      c.beginPath(); c.arc(x, y, 4 + 3 * rich, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  // Depresión en la garganta.
  if (depress > 0 && labels > 0.3) {
    c.save(); c.globalAlpha *= depress * clamp(labels * 2 - 0.6); c.strokeStyle = COLOR.red; c.lineWidth = 3; c.setLineDash([6, 6]);
    c.beginPath(); c.ellipse(0, 0, 90, 50, 0, 0, Math.PI * 2); c.stroke(); c.restore();
  }
  c.restore();
  if (labels > 0) {
    const P = (x, y) => [cx + x * s, cy + y * s];
    const L = [['AIRE', -600, -175, COLOR.blue, 'left'], ['DIFUSOR', 0, -110, COLOR.paper, 'center'], ['MARIPOSA', 420, -175, COLOR.paper, 'center'],
      ['CUBA', -360, 560, COLOR.paper, 'center'], ['CHICLÉ', -200, 470, COLOR.yellow, 'center'], ['DEPRESIÓN', 0, 125, COLOR.red, 'center']];
    L.forEach(([str, x, y, col, al], i) => { const [qx, qy] = P(x, y); label(ctx, str, qx, qy, col, clamp(labels * 2.2 - i * 0.25), { size: 22, spacing: 6, weight: 700, align: al }); });
  }
}

// ---------------------------------------------------------------------------
// Cilindro en sección (un solo cilindro de un 4 en línea) con admisión, escape y turbina.
// Fases del ciclo de cuatro tiempos a partir del ángulo del cigüeñal. Opciones del anti-lag:
// spark (encendido), inj (inyección), thr (mariposa), als (gasolina sin quemar hacia el escape).
function engineAngle(t, t0, rps = 1.1) { return Math.PI * 2 * rps * Math.max(0, t - t0); }
function drawCylinder(t, { cx, cy, s = 1, appear = 1, crank = 0, spark = 1, inj = 1, thr = 1, direct = false, restrictor = 0, exhaust = 1, als = 0, turbo = true, th = 0, dth = 0, hot = 0, labels = 0, knock = 0, ducts = true } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha *= appear;
  c.lineJoin = 'round'; c.lineCap = 'round';
  const bore = 200, x0 = -bore / 2, x1 = bore / 2, yHead = -160, yBot = 220;
  // Cigüeñal y biela.
  const stroke = 120, rod = 240, ccy = 330;
  const ox = Math.sin(crank) * stroke / 2, oy = -Math.cos(crank) * stroke / 2;
  const pinY = ccy + oy - Math.sqrt(rod * rod - ox * ox);
  // Ciclo: 0..4π. Admisión (0..π), compresión (π..2π), explosión (2π..3π), escape (3π..4π).
  const cyc = ((crank % (Math.PI * 4)) + Math.PI * 4) % (Math.PI * 4);
  const intakeOpen = cyc < Math.PI ? Math.sin(cyc) : 0;
  const exhOpen = cyc > Math.PI * 3 ? Math.sin(cyc - Math.PI * 3) : 0;
  const fire = cyc >= Math.PI * 2 && cyc < Math.PI * 2.6 ? 1 - (cyc - Math.PI * 2) / (Math.PI * 0.6) : 0;
  // Bloque y culata.
  const solid = (fn) => { fn(); c.fillStyle = COLOR.ink2; c.fill(); hatch(c, fn, 16, 0.12); fn(); c.strokeStyle = COLOR.line; c.lineWidth = 3; c.stroke(); };
  solid(() => { c.beginPath(); c.rect(x0 - 60, yHead + 20, 60, yBot - yHead); });
  solid(() => { c.beginPath(); c.rect(x1, yHead + 20, 60, yBot - yHead); });
  // Culata con puertos.
  solid(() => { c.beginPath(); c.moveTo(x0 - 60, yHead + 20); c.lineTo(x0 - 60, yHead - 120); c.lineTo(-70, yHead - 120); c.lineTo(-40, yHead); c.lineTo(x0, yHead + 20); c.closePath(); });
  solid(() => { c.beginPath(); c.moveTo(x1 + 60, yHead + 20); c.lineTo(x1 + 60, yHead - 120); c.lineTo(70, yHead - 120); c.lineTo(40, yHead); c.lineTo(x1, yHead + 20); c.closePath(); });
  solid(() => { c.beginPath(); c.rect(-40, yHead - 120, 80, 100); });
  if (ducts) {
  // Conducto de admisión (izquierda) con mariposa y brida opcional.
  const inP = [[-760, -330], [-300, -330], [-160, -300], [-80, yHead - 10]];
  c.strokeStyle = COLOR.line; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-760, -390); c.lineTo(-300, -390); c.lineTo(-110, -330); c.stroke();
  c.beginPath(); c.moveTo(-760, -270); c.lineTo(-330, -270); c.lineTo(-170, -230); c.stroke();
  if (restrictor > 0) {
    c.save(); c.globalAlpha *= restrictor; c.fillStyle = COLOR.yellow;
    c.beginPath(); c.moveTo(-640, -390); c.lineTo(-600, -390); c.lineTo(-610, -360); c.lineTo(-630, -360); c.closePath(); c.fill();
    c.beginPath(); c.moveTo(-640, -270); c.lineTo(-600, -270); c.lineTo(-610, -300); c.lineTo(-630, -300); c.closePath(); c.fill();
    c.restore();
  }
  c.save(); c.translate(-460, -330); c.rotate(lerp(Math.PI / 2, 0.1, thr)); rr(c, -7, -56, 14, 112, 6); c.fillStyle = '#8C9096'; c.fill(); c.restore();
  // Conducto de escape (derecha) hasta la turbina.
  const exTop = -330;
  c.beginPath(); c.moveTo(110, -330); c.lineTo(300, -390); c.lineTo(820, -390); c.stroke();
  c.beginPath(); c.moveTo(170, -230); c.lineTo(330, -270); c.lineTo(820, -270); c.stroke();
  const glowK = clamp(hot);
  if (glowK > 0) { c.save(); c.globalAlpha *= glowK * 0.5; c.fillStyle = COLOR.red; c.beginPath(); c.moveTo(110, -330); c.lineTo(300, -390); c.lineTo(820, -390); c.lineTo(820, -270); c.lineTo(330, -270); c.lineTo(170, -230); c.closePath(); c.fill(); c.restore(); }
  }
  // Válvulas.
  const valve = (x, open, col) => {
    const dy = open * 34;
    c.strokeStyle = '#8C9096'; c.lineWidth = 10; c.beginPath(); c.moveTo(x, yHead - 110); c.lineTo(x, yHead - 6 + dy); c.stroke();
    c.fillStyle = col; c.beginPath(); c.moveTo(x - 34, yHead + dy); c.lineTo(x + 34, yHead + dy); c.lineTo(x + 12, yHead - 14 + dy); c.lineTo(x - 12, yHead - 14 + dy); c.closePath(); c.fill();
  };
  valve(-60, intakeOpen, '#8C9096');
  valve(60, exhOpen, '#8C9096');
  // Cámara: mezcla (amarilla) o llama.
  const chamberBottom = pinY - 40;
  if (fire > 0 && spark > 0.5) { c.fillStyle = `rgba(238,122,30,${0.9 * fire})`; c.fillRect(x0 + 3, yHead + 3, bore - 6, chamberBottom - yHead - 3); }
  else if (cyc >= Math.PI && cyc < Math.PI * 2 && inj > 0) { c.fillStyle = `rgba(233,168,37,${0.18 + 0.2 * (cyc - Math.PI) / Math.PI})`; c.fillRect(x0 + 3, yHead + 3, bore - 6, chamberBottom - yHead - 3); }
  // Picado: frente de llama secundario y onda en las paredes.
  if (knock > 0 && fire > 0.2) {
    c.save(); c.globalAlpha *= knock * fire; c.fillStyle = COLOR.red;
    c.beginPath(); c.arc(x1 - 30, chamberBottom - 30, 40 * (1 - fire) + 14, 0, Math.PI * 2); c.fill(); c.restore();
  }
  // Pistón y biela.
  rr(c, x0 + 6, chamberBottom, bore - 12, 80, 6); c.fillStyle = '#B9BDC2'; c.fill();
  c.fillStyle = COLOR.ink; for (const k of [12, 26]) c.fillRect(x0 + 6, chamberBottom + k, bore - 12, 4);
  c.strokeStyle = '#B9BDC2'; c.lineWidth = 18; c.beginPath(); c.moveTo(0, pinY); c.lineTo(ox, ccy + oy); c.stroke();
  c.strokeStyle = 'rgba(232,233,230,0.4)'; c.lineWidth = 3; c.beginPath(); c.arc(0, ccy, stroke / 2 + 30, 0, Math.PI * 2); c.stroke();
  c.fillStyle = '#8C9096'; c.beginPath(); c.arc(ox, ccy + oy, 16, 0, Math.PI * 2); c.fill();
  c.fillStyle = COLOR.ink; c.beginPath(); c.arc(0, ccy, 12, 0, Math.PI * 2); c.fill();
  // Bujía y chispa.
  c.fillStyle = '#E8E9E6'; c.fillRect(-12, yHead - 120, 24, 70); c.fillStyle = '#8C9096'; c.fillRect(-8, yHead - 50, 16, 46);
  const spk = spark > 0.5 && cyc > Math.PI * 1.92 && cyc < Math.PI * 2.12;
  if (spk) { c.save(); c.strokeStyle = COLOR.yellow; c.lineWidth = 4; for (let k = 0; k < 6; k++) { const a = k * 1.05 + t * 9; c.beginPath(); c.moveTo(0, yHead + 2); c.lineTo(Math.cos(a) * 30, yHead + 2 + Math.abs(Math.sin(a)) * 30); c.stroke(); } c.restore(); }
  if (spark <= 0.5) {
    c.save(); c.strokeStyle = COLOR.red; c.lineWidth = 6; c.globalAlpha *= clamp((0.5 - spark) * 4);
    c.beginPath(); c.moveTo(-30, yHead - 160); c.lineTo(30, yHead - 100); c.moveTo(30, yHead - 160); c.lineTo(-30, yHead - 100); c.stroke(); c.restore();
  }
  // Inyector: en el colector (indirecta) o en la cámara (directa).
  const ix = direct ? -100 : -210, iy = direct ? yHead - 40 : -360, ia = direct ? 0.9 : 1.15;
  c.save(); c.translate(ix, iy); c.rotate(ia);
  rr(c, -70, -12, 70, 24, 6); c.fillStyle = COLOR.paper; c.fill(); c.fillStyle = COLOR.yellow; c.fillRect(-70, -12, 18, 24);
  const sprayOn = inj > 0 && (direct ? (cyc > Math.PI * 1.0 && cyc < Math.PI * 1.6) : (cyc < Math.PI * 0.9));
  if (sprayOn) {
    const R = rng(Math.floor(t * 30));
    c.fillStyle = COLOR.yellow;
    for (let k = 0; k < 26; k++) { const d = 10 + R() * 120, a = (R() - 0.5) * 0.5; c.globalAlpha = (1 - d / 140) * inj; c.beginPath(); c.arc(Math.cos(a) * d, Math.sin(a) * d, 3.5, 0, Math.PI * 2); c.fill(); }
  }
  c.restore();
  if (ducts) {
  // Flujos: aire entrando, gases saliendo y, con anti-lag, gasolina sin quemar hacia la turbina.
  flowLine(poly([[-760, -330], [-300, -330], [-160, -300], [-100, -260]]), t, { color: COLOR.blue, width: 9, amount: lerp(0.15, 1, thr) * clamp(appear), speed: lerp(0.3, 1.2, thr) });
  flowLine(poly([[120, -260], [300, -330], [820, -330]]), t, { color: als > 0 ? COLOR.yellow : COLOR.fire, width: 9, amount: exhaust * (1 - als * 0.3), speed: lerp(0.4, 1.6, exhaust) });
  if (als > 0) {
    const R = rng(8);
    c.save();
    for (let i = 0; i < 34; i++) {
      const ph = (t * (0.45 + R() * 0.25) + R()) % 1;
      const x = lerp(140, 800, ph), y = -330 + (R() - 0.5) * 80;
      c.globalAlpha = appear * als * 0.95; c.fillStyle = i % 3 ? COLOR.yellow : COLOR.fire;
      c.beginPath(); c.arc(x, y, 6, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  if (turbo) {
    drawWheel(th, dth, 960, -330, 110, 1, { housing: true, hot: clamp(hot + als * 0.6), blades: 12 });
  }
  }
  c.restore();
  if (labels > 0) {
    const P = (x, y) => [cx + x * s, cy + y * s];
    const L = [['ADMISIÓN', -760, -420, COLOR.blue, 'left'], ['MARIPOSA', -460, -220, COLOR.paper, 'center'], ['ESCAPE', 820, -420, COLOR.fire, 'right'],
      ['BUJÍA', 0, -330, COLOR.paper, 'center'], ['TURBINA', 960, -150, COLOR.paper, 'center']];
    L.forEach(([str, x, y, col, al], i) => { const [qx, qy] = P(x, y); label(ctx, str, qx, qy, col, clamp(labels * 2 - i * 0.2), { size: 22, spacing: 6, weight: 700, align: al }); });
  }
  return { spark: spk, fire, cyc };
}

// ---------------------------------------------------------------------------
// Componentes de la centralita (2): el coche con tres diferenciales y sus sensores, el embrague multidisco,
// la red CAN, la batería, el mapa de encendido en 3D y el bucle cerrado de la sonda lambda.

// Planta del coche con la centralita en el centro. Unidades del coche: ruedas en x = ±300, y = ±226.
const CAR_ECU = [-110, -120];
const SENSORS = {
  wheel: [[300, -226], [300, 226], [-300, -226], [-300, 226]],
  accel: [[-20, 70]],
  steer: [[150, -110]],
  brake: [[230, -170]],
};
function carToScreen(o, x, y) {
  const c = Math.cos(o.rot ?? 0), s = Math.sin(o.rot ?? 0);
  return [o.cx + (x * c - y * s) * o.s, o.cy + (x * s + y * c) * o.s];
}
function drawCarECU(t, o) {
  const { cx, cy, s = 1, rot = 0, appear = 1, nerves = 0, sensors = [0, 0, 0, 0], diffs = [0, 0, 0], power = 0, split = 0.5, slip = [0, 0, 0, 0], hyd = 0, ecuGlow = 0, engine = 1, dim = 0 } = o;
  const c = ctx;
  c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(s, s); c.globalAlpha *= appear;
  const px = 1 / s;
  c.lineJoin = 'round'; c.lineCap = 'round';
  c.strokeStyle = COLOR.paper; c.lineWidth = 3 * px; trace(c, body(0), 1);
  c.save(); c.globalAlpha *= 0.4; c.lineWidth = 2 * px; trace(c, CABIN, 1); c.restore();
  const fX = 300, rX = -300;
  // Motor.
  if (engine > 0) { c.save(); c.globalAlpha *= engine; rr(c, 130, -80, 130, 110, 10); c.fillStyle = 'rgba(232,233,230,0.08)'; c.fill(); c.strokeStyle = COLOR.paper; c.lineWidth = 2.4 * px; c.stroke(); c.restore(); }
  // Ejes con flujo de par: el reparto `split` (0 = todo delante, 1 = todo detrás) cambia el grosor.
  const shaft = (pts, on, w) => {
    c.save(); c.strokeStyle = 'rgba(232,233,230,0.3)'; c.lineWidth = 8 * px; c.beginPath(); c.moveTo(...pts[0]); for (const q of pts.slice(1)) c.lineTo(...q); c.stroke();
    if (on > 0) { c.globalAlpha *= on; c.strokeStyle = COLOR.yellow; c.lineWidth = w * px; c.setLineDash([22, 18]); c.lineDashOffset = -t * 260; c.beginPath(); c.moveTo(...pts[0]); for (const q of pts.slice(1)) c.lineTo(...q); c.stroke(); }
    c.restore();
  };
  const wf = lerp(4, 14, 1 - split), wr = lerp(4, 14, split);
  shaft([[130, -20], [50, -20], [50, 0], [36, 0]], power, 9);
  shaft([[36, 0], [fX - 40, 0]], power, wf); shaft([[-36, 0], [rX + 40, 0]], power, wr);
  shaft([[fX, -40], [fX, -196]], power, wf); shaft([[fX, 40], [fX, 196]], power, wf);
  shaft([[rX, -40], [rX, -196]], power, wr); shaft([[rX, 40], [rX, 196]], power, wr);
  // Diferenciales: delantero, central y trasero (resaltados según `diffs`).
  [[fX, 0], [0, 0], [rX, 0]].forEach(([x, y], i) => {
    rr(c, x - 40, y - 40, 80, 80, 12); c.fillStyle = COLOR.ink; c.fill();
    if (diffs[i] > 0) { c.save(); c.globalAlpha *= diffs[i]; c.fillStyle = COLOR.fire; c.fill(); c.restore(); }
    c.strokeStyle = COLOR.paper; c.lineWidth = 3 * px; c.stroke();
    // Paquete de discos esquemático.
    c.save(); c.strokeStyle = diffs[i] > 0.5 ? COLOR.ink : 'rgba(232,233,230,0.5)'; c.lineWidth = 2 * px;
    for (let k = -2; k <= 2; k++) { c.beginPath(); c.moveTo(x + k * 10, y - 22); c.lineTo(x + k * 10, y + 22); c.stroke(); }
    c.restore();
  });
  // Ruedas: amarillo = tracción; rojo = patina.
  SENSORS.wheel.forEach(([x, y], i) => {
    rr(c, x - 75, y - 30, 150, 60, 14); c.fillStyle = COLOR.ink; c.fill();
    if (slip[i] > 0) { c.save(); c.globalAlpha *= clamp(slip[i]); c.fillStyle = COLOR.red; c.fill(); c.restore(); }
    c.strokeStyle = COLOR.paper; c.lineWidth = 3 * px; c.stroke();
  });
  // Línea hidráulica de la centralita al diferencial central.
  if (hyd > 0) {
    const P = poly([[CAR_ECU[0] + 30, CAR_ECU[1]], [-20, -120], [-20, -46]]);
    c.save(); c.strokeStyle = COLOR.blue; c.lineWidth = 6 * px; trace(c, P, ease.out(clamp(hyd * 2))); c.restore();
    if (hyd > 0.5) flowLine(P, t, { color: COLOR.paper, width: 3 * px, amount: 1, speed: 1.6, dash: [8, 14] });
  }
  // Nervios: de cada sensor a la centralita, con pulsos de señal.
  const nerve = (x, y, k, i) => {
    if (k <= 0) return;
    const [ex, ey] = CAR_ECU;
    const mid = [(x + ex) / 2 + (y > 0 ? 30 : -30), (y + ey) / 2 - 40];
    const P = poly(catmull([[x, y], mid, [ex, ey]], false, 10));
    c.save(); c.strokeStyle = 'rgba(127,180,221,0.65)'; c.lineWidth = 2.5 * px; trace(c, P, ease.out(clamp(k * 1.5))); c.restore();
    if (k > 0.6) {
      const ph = (t * 0.9 + i * 0.23) % 1;
      const [qx, qy] = pointAt(P, ph);
      c.fillStyle = COLOR.yellow; c.beginPath(); c.arc(qx, qy, 6 * px, 0, Math.PI * 2); c.fill();
    }
    c.fillStyle = COLOR.blue; c.beginPath(); c.arc(x, y, 10 * px * ease.outExpo(clamp(k * 3)), 0, Math.PI * 2); c.fill();
  };
  SENSORS.wheel.forEach(([x, y], i) => nerve(x + (x > 0 ? -60 : 60), y + (y > 0 ? -34 : 34), sensors[0] * nerves, i));
  SENSORS.accel.forEach(([x, y], i) => nerve(x, y, sensors[1] * nerves, 5 + i));
  SENSORS.steer.forEach(([x, y], i) => nerve(x, y, sensors[2] * nerves, 7 + i));
  SENSORS.brake.forEach(([x, y], i) => nerve(x, y, sensors[3] * nerves, 9 + i));
  // La centralita.
  const [ex, ey] = CAR_ECU;
  c.save();
  if (ecuGlow > 0) { c.shadowColor = COLOR.yellow; c.shadowBlur = 40 * ecuGlow; }
  rr(c, ex - 46, ey - 30, 92, 60, 8); c.fillStyle = COLOR.yellow; c.fill();
  c.restore();
  c.font = FONT.text(800, 22 * px > 30 ? 30 : 22 * px); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = COLOR.ink; c.fillText('ECU', ex, ey + 1);
  if (dim > 0) { c.fillStyle = `rgba(11,12,14,${dim})`; c.fillRect(-600, -400, 1200, 800); }
  c.restore();
}

// Indicador de deslizamiento junto a cada rueda (en pantalla).
function slipBars(t, o, slip, appear) {
  if (appear <= 0) return;
  SENSORS.wheel.forEach(([x, y], i) => {
    const [sx, sy] = carToScreen(o, x, y + (y > 0 ? 80 : -80));
    const w = 120, h = 14;
    ctx.save(); ctx.globalAlpha *= appear;
    ctx.fillStyle = 'rgba(232,233,230,0.16)'; ctx.fillRect(sx - w / 2, sy - h / 2, w, h);
    ctx.fillStyle = slip[i] > 0.5 ? COLOR.red : COLOR.yellow; ctx.fillRect(sx - w / 2, sy - h / 2, w * clamp(slip[i]), h);
    ctx.restore();
  });
}

// Embrague multidisco del diferencial central en sección: pistón hidráulico, discos alternos y par de salida.
function drawClutchPack(t, { cx, cy, s = 1, appear = 1, press = 0, oil = 0, torque = 0, labels = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha *= appear;
  // Campana exterior (unida al eje trasero) y cubo interior (unido al delantero).
  c.strokeStyle = COLOR.line; c.lineWidth = 3;
  const solid = (fn) => { fn(); c.fillStyle = COLOR.ink2; c.fill(); hatch(c, fn, 16, 0.12); fn(); c.strokeStyle = COLOR.line; c.lineWidth = 3; c.stroke(); };
  solid(() => { c.beginPath(); c.rect(-380, -300, 760, 40); });
  solid(() => { c.beginPath(); c.rect(-380, 260, 760, 40); });
  solid(() => { c.beginPath(); c.rect(340, -260, 40, 520); });
  // Ejes.
  c.fillStyle = '#8C9096'; c.fillRect(-720, -26, 400, 52); c.fillRect(380, -26, 380, 52);
  c.fillStyle = '#5A5E64'; c.fillRect(-330, -150, 600, 300);
  // Pistón y cámara de aceite.
  const gap0 = 26, g = lerp(gap0, 4, ease.inOut(press));
  const nP = 7, pw = 18;
  const packW = nP * 2 * pw + (nP * 2 - 1) * g;
  const px0 = 300 - packW;
  c.fillStyle = `rgba(127,180,221,${0.25 + 0.6 * oil})`;
  c.fillRect(-370, -250, px0 - 60 + 370, 500);
  rr(c, px0 - 60, -250, 40, 500, 6); c.fillStyle = '#B9BDC2'; c.fill();
  // Discos: de fricción (naranja, al cubo) y de acero (a la campana), alternos.
  for (let k = 0; k < nP * 2; k++) {
    const x = px0 + k * (pw + g);
    const friction = k % 2 === 0;
    c.fillStyle = friction ? COLOR.fire : '#B9BDC2';
    const y0 = friction ? -170 : -250, y1 = friction ? 250 : 170;
    c.fillRect(x, y0, pw, y1 - y0);
  }
  // Presión: flechas sobre el pistón.
  if (oil > 0) for (let k = -1; k <= 1; k++) arrowPath([[px0 - 200, k * 140], [px0 - 70, k * 140]], ease.out(oil), COLOR.blue, 6, 18);
  // Par transmitido al eje trasero.
  if (torque > 0) {
    c.save(); c.globalAlpha *= torque; c.strokeStyle = COLOR.yellow; c.lineWidth = 10; c.setLineDash([24, 18]); c.lineDashOffset = -t * 300;
    c.beginPath(); c.moveTo(-720, 0); c.lineTo(-330, 0); c.moveTo(380, 0); c.lineTo(760, 0); c.stroke(); c.restore();
  }
  c.restore();
  if (labels > 0) {
    const P = (x, y) => [cx + x * s, cy + y * s];
    const L = [['PISTÓN HIDRÁULICO', -360, -290, COLOR.blue, 'center'], ['DISCOS DE FRICCIÓN', 140, 320, COLOR.fire, 'center'], ['DISCOS DE ACERO', 140, -320, COLOR.paper, 'center']];
    L.forEach(([str, x, y, col, al], i) => { const [qx, qy] = P(x, y); label(ctx, str, qx, qy, col, clamp(labels * 2 - i * 0.3), { size: 22, spacing: 6, weight: 700, align: al }); });
  }
}

// ---------------------------------------------------------------------------
// Red CAN: nodos y bus diferencial (CAN-H y CAN-L) con tramas que viajan.
function node(t, x, y, w, h, title, sub, appear, color = COLOR.paper, fillA = 0) {
  if (appear <= 0) return;
  const a = ease.outExpo(appear);
  ctx.save(); ctx.globalAlpha *= clamp(appear * 2);
  ctx.translate(x, y); ctx.scale(lerp(0.9, 1, a), lerp(0.9, 1, a));
  rr(ctx, -w / 2, -h / 2, w, h, 12); ctx.fillStyle = fillA > 0 ? color : COLOR.ink2; ctx.fill();
  ctx.strokeStyle = color; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  label(ctx, title, x, y + (sub ? -4 : 9), fillA > 0 ? COLOR.ink : COLOR.paper, appear, { size: 28, spacing: 3, weight: 800, align: 'center' });
  if (sub) label(ctx, sub, x, y + 34, fillA > 0 ? COLOR.ink : DIM, appear, { size: 20, spacing: 4, weight: 700, align: 'center' });
}
function canBus(t, x0, x1, y, p, taps = [], traffic = 0) {
  if (p <= 0) return;
  const xe = lerp(x0, x1, ease.inOut(clamp(p)));
  ctx.save(); ctx.lineWidth = 4;
  ctx.strokeStyle = COLOR.yellow; ctx.beginPath(); ctx.moveTo(x0, y - 14); ctx.lineTo(xe, y - 14); ctx.stroke();
  ctx.strokeStyle = COLOR.blue; ctx.beginPath(); ctx.moveTo(x0, y + 14); ctx.lineTo(xe, y + 14); ctx.stroke();
  for (const [tx, ty] of taps) {
    if (tx > xe) continue;
    ctx.strokeStyle = 'rgba(232,233,230,0.6)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(tx - 8, ty); ctx.lineTo(tx - 8, y - 14); ctx.moveTo(tx + 8, ty); ctx.lineTo(tx + 8, y + 14); ctx.stroke();
  }
  // Tramas: bloques que recorren el bus; en CAN-H suben y en CAN-L bajan (señal diferencial).
  if (traffic > 0) {
    for (let k = 0; k < 7; k++) {
      const ph = (t * 0.32 + k / 7) % 1, dir = k % 2 ? 1 : -1;
      const xx = dir > 0 ? lerp(x0, x1, ph) : lerp(x1, x0, ph);
      if (xx > xe) continue;
      ctx.globalAlpha = traffic * Math.sin(Math.PI * ph);
      ctx.fillStyle = COLOR.yellow; ctx.fillRect(xx - 26, y - 26, 52, 10);
      ctx.fillStyle = COLOR.blue; ctx.fillRect(xx - 26, y + 16, 52, 10);
    }
  }
  ctx.restore();
}

// Batería en planta: celdas coloreadas por temperatura y su límite térmico.
function drawBattery(t, { cx, cy, s = 1, appear = 1, soc = 0.5, temp = 0.3, cols = 8, rows = 4 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha *= appear;
  const w = 560, h = 300;
  rr(c, -w / 2, -h / 2, w, h, 18); c.fillStyle = COLOR.ink2; c.fill(); c.strokeStyle = COLOR.paper; c.lineWidth = 3; c.stroke();
  const cw = (w - 60) / cols, ch = (h - 60) / rows;
  const R = rng(21);
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const local = clamp(temp + (R() - 0.5) * 0.12 + (j === 1 || j === 2 ? 0.05 : 0));
    const col = local < 0.5 ? mixRGB([127, 180, 221], [233, 168, 37], local * 2) : mixRGB([233, 168, 37], [215, 38, 45], (local - 0.5) * 2);
    rr(c, -w / 2 + 30 + i * cw + 4, -h / 2 + 30 + j * ch + 4, cw - 8, ch - 8, 6); c.fillStyle = col; c.fill();
  }
  // Bornes.
  c.fillStyle = '#8C9096'; c.fillRect(-w / 2 + 40, -h / 2 - 24, 40, 24); c.fillRect(w / 2 - 80, -h / 2 - 24, 40, 24);
  c.restore();
}

// ---------------------------------------------------------------------------
// Mapa de avance de encendido: superficie 3D (X régimen, Y carga, Z avance) con un punto de trabajo.
const MAPN = 14;
const advance = (u, v) => clamp(0.18 + 0.62 * Math.pow(u, 0.7) * (1 - 0.62 * v) + 0.08 * Math.sin(u * 3.1) * (1 - v) - 0.08 * v * v);
function heightCol(k, a = 1) {
  const [r, g, b] = k < 0.5 ? [lerp(127, 233, k * 2), lerp(180, 168, k * 2), lerp(221, 37, k * 2)] : [lerp(233, 238, (k - 0.5) * 2), lerp(168, 122, (k - 0.5) * 2), lerp(37, 30, (k - 0.5) * 2)];
  return `rgba(${Math.round(r)},${Math.round(g)},${Math.round(b)},${a})`;
}
function drawSurface(t, { cx, cy, s = 1, yaw = -0.7, pitch = 0.55, build = 1, rise = 1, appear = 1, pt = null, cell = 0, axes = 0, shade = 1, scramble = 0 } = {}) {
  const f = proj3(cx, cy, s, yaw, pitch);
  const L = 600, Hh = 380; // tamaño del mapa: X e Y de −300 a 300, Z de 0 a 340
  const P = (u, v, k = 1) => f(-L / 2 + u * L, -L / 2 + v * L, advance(u, v) * Hh * rise * k);
  ctx.save(); ctx.globalAlpha *= appear;
  // Base y ejes.
  const base = [f(-L / 2, -L / 2, 0), f(L / 2, -L / 2, 0), f(L / 2, L / 2, 0), f(-L / 2, L / 2, 0)];
  quad(base, 'rgba(232,233,230,0.04)', 'rgba(232,233,230,0.25)', 1.5);
  // Celdas de atrás adelante.
  const cells = [];
  for (let j = 0; j < MAPN; j++) for (let i = 0; i < MAPN; i++) {
    const u0 = i / MAPN, u1 = (i + 1) / MAPN, v0 = j / MAPN, v1 = (j + 1) / MAPN;
    const order = (i + (MAPN - 1 - j)) / (2 * MAPN - 2);
    const k = ease.outExpo(clamp(build * 1.6 - order * 0.9));
    if (k <= 0) continue;
    const d = depth3(f, -L / 2 + (u0 + u1) / 2 * L, -L / 2 + (v0 + v1) / 2 * L, 0);
    cells.push({ i, j, u0, u1, v0, v1, k, d });
  }
  cells.sort((a, b) => a.d - b.d);
  const R = rng(3);
  const shuf = Array.from({ length: MAPN * MAPN }, () => R());
  for (const q of cells) {
    const pts = [P(q.u0, q.v0, q.k), P(q.u1, q.v0, q.k), P(q.u1, q.v1, q.k), P(q.u0, q.v1, q.k)];
    let hv = advance((q.u0 + q.u1) / 2, (q.v0 + q.v1) / 2);
    if (scramble > 0) hv = lerp(hv, shuf[q.j * MAPN + q.i], scramble);
    // Sombreado simple por la pendiente (normal aproximada).
    const dz = (advance(q.u1, q.v0) - advance(q.u0, q.v0)) - (advance(q.u0, q.v1) - advance(q.u0, q.v0));
    const lit = clamp(0.75 + dz * 2.2 * shade, 0.45, 1.1);
    const col = heightCol(hv, 1);
    quad(pts, col, 'rgba(11,12,14,0.55)', 1.2);
    ctx.save(); ctx.globalAlpha *= clamp(1 - lit) * 0.9; quad(pts, '#0B0C0E'); ctx.restore();
    if (lit > 1) { ctx.save(); ctx.globalAlpha *= (lit - 1) * 2; quad(pts, '#FFFFFF'); ctx.restore(); }
  }
  // Ejes con rótulos.
  if (axes > 0) {
    ctx.save(); ctx.globalAlpha *= axes; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3;
    const o = f(-L / 2, -L / 2, 0), ax = f(L / 2 + 60, -L / 2, 0), ay = f(-L / 2, L / 2 + 60, 0), az = f(-L / 2, -L / 2, Hh + 80);
    for (const e of [ax, ay, az]) { ctx.beginPath(); ctx.moveTo(o[0], o[1]); ctx.lineTo(e[0], e[1]); ctx.stroke(); arrowHead(e[0], e[1], Math.atan2(e[1] - o[1], e[0] - o[0]), 16, COLOR.paper); }
    ctx.restore();
  }
  // Punto de trabajo con interpolación entre las cuatro celdas vecinas.
  let out = null;
  if (pt) {
    const [u, v] = pt;
    const i = Math.min(MAPN - 1, Math.floor(u * MAPN)), j = Math.min(MAPN - 1, Math.floor(v * MAPN));
    const corners = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]].map(([a, b]) => P(a / MAPN, b / MAPN));
    const p = P(u, v), g = f(-L / 2 + u * L, -L / 2 + v * L, 0);
    ctx.save();
    if (cell > 0) {
      ctx.globalAlpha *= cell;
      quad(corners, 'rgba(233,168,37,0.25)', COLOR.yellow, 3);
      ctx.strokeStyle = 'rgba(232,233,230,0.85)'; ctx.lineWidth = 2; ctx.setLineDash([6, 6]);
      for (const q of corners) { ctx.beginPath(); ctx.moveTo(q[0], q[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); }
      ctx.setLineDash([]);
      ctx.fillStyle = COLOR.paper; for (const q of corners) { ctx.beginPath(); ctx.arc(q[0], q[1], 6, 0, Math.PI * 2); ctx.fill(); }
      ctx.globalAlpha /= cell;
    }
    ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2; ctx.setLineDash([5, 6]);
    ctx.beginPath(); ctx.moveTo(g[0], g[1]); ctx.lineTo(p[0], p[1]); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = COLOR.paper; ctx.beginPath(); ctx.arc(p[0], p[1], 12, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = COLOR.ink; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    out = p;
  }
  ctx.restore();
  f.L = L; f.Hh = Hh;
  return { f, pt: out };
}

// ---------------------------------------------------------------------------
// Trazas genéricas: señal en un recuadro, con cursor.
function trace2(x, y, w, h, fn, p, color, width = 3) {
  if (p <= 0) return;
  ctx.save(); ctx.beginPath(); ctx.rect(x, y - 4, w * clamp(p), h + 8); ctx.clip();
  ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round';
  ctx.beginPath();
  for (let i = 0; i <= 400; i++) { const u = i / 400; const yy = y + h * (1 - fn(u)); if (i) ctx.lineTo(x + u * w, yy); else ctx.moveTo(x, yy); }
  ctx.stroke(); ctx.restore();
}
// Pulsos de mando del inyector (PWM): `duty` 0..1 de cada periodo.
function pwm(x, y, w, h, periods, duty, p, color = COLOR.yellow) {
  const f = (u) => { const k = (u * periods) % 1; return k < (typeof duty === 'function' ? duty(u) : duty) ? 1 : 0; };
  trace2(x, y, w, h, f, p, color, 4);
}

// ---------------------------------------------------------------------------
// Componentes del neumático: rueda 3D, sección con todas sus capas, lonas, malla de aramida,
// bandas de rodadura en planta, tacos en el barro, clavos en el hielo, adhesión molecular y más.

const RUBBER = '#26292E', RUBBER2 = '#33373D', MUD = '#6E5A3E', MUD2 = '#4E4030', ICE = '#9CC7E6';

// Dibujo de la banda: ¿hay taco (true) o hueco (false) en la posición (u a lo largo, v a lo ancho, 0..1)?
function treadPattern(kind, u, v, n = 40) {
  if (kind === 'slick') return true;
  if (kind === 'grooved') {
    const k = u * n * 0.5;
    if (Math.abs(v - 0.5) < 0.03 || Math.abs(v - 0.25) < 0.02 || Math.abs(v - 0.75) < 0.02) return false;
    const diag = ((k + v * 1.6) % 1 + 1) % 1;
    return !(diag < 0.12 && Math.abs(v - 0.5) > 0.06);
  }
  if (kind === 'street') {
    const k = (u * n) % 1;
    for (const g of [0.2, 0.4, 0.6, 0.8]) if (Math.abs(v - g) < 0.025) return false;
    return k > 0.14;
  }
  // Tierra: tacos escalonados y separados.
  const row = Math.floor(u * n), k = (u * n) % 1;
  const off = row % 2 ? 0.1 : 0;
  const lane = ((v + off) * 5) % 1;
  return k > 0.28 && k < 0.92 && lane > 0.2 && lane < 0.86;
}

// Rueda en 3D (eje según x), con banda dibujada, flanco y llanta. rot: giro de rodadura.
function drawTyre3D(t, { cx, cy, s = 1, yaw = -0.9, pitch = 0.25, rot = 0, R = 320, w = 230, rimR = 200, kind = 'gravel', appear = 1, studs = 0, heat = 0 } = {}) {
  if (appear <= 0) return null;
  const f = proj3(cx, cy, s, yaw, pitch);
  ctx.save(); ctx.globalAlpha *= appear;
  const N = 120, M = 8;
  const P = (th, x, r) => f(x, r * Math.cos(th), r * Math.sin(th));
  const quads = [];
  for (let k = 0; k < N; k++) {
    const a0 = (k / N) * Math.PI * 2, a1 = ((k + 1) / N) * Math.PI * 2, am = (a0 + a1) / 2;
    const n = [0, Math.cos(am), Math.sin(am)];
    if (f.n(...n)[3] <= 0) continue;
    for (let j = 0; j < M; j++) {
      const v0 = j / M, v1 = (j + 1) / M;
      const u = ((am - rot) / (Math.PI * 2) % 1 + 1) % 1;
      const block = treadPattern(kind, u, (v0 + v1) / 2, 40);
      // Hombros redondeados: el radio baja en los bordes.
      const edge = (v) => R - 26 * Math.pow(Math.abs(v - 0.5) * 2, 4);
      const r0 = edge(v0) - (block ? 0 : 16), r1 = edge(v1) - (block ? 0 : 16);
      quads.push({ pts: [P(a0, -w / 2 + v0 * w, r0), P(a1, -w / 2 + v0 * w, r0), P(a1, -w / 2 + v1 * w, r1), P(a0, -w / 2 + v1 * w, r1)], block, n, d: f(0, R * Math.cos(am), R * Math.sin(am))[2] });
    }
  }
  quads.sort((a, b) => a.d - b.d);
  const base = heat > 0 ? heatRGB(0.25 + 0.6 * heat) : [44, 47, 52];
  for (const q of quads) quad(q.pts, shadeRGB(q.block ? base : base.map((c) => c * 0.45), f, q.n), q.block ? 'rgba(11,12,14,0.35)' : null, 1);
  // Clavos: puntos metálicos en los tacos de la cara visible.
  if (studs > 0) {
    const R2 = rng(12);
    for (let k = 0; k < 140; k++) {
      const th = R2() * Math.PI * 2 + rot, x = -w / 2 + (0.1 + 0.8 * R2()) * w;
      if (f.n(0, Math.cos(th), Math.sin(th))[3] <= 0.05) continue;
      const p = P(th, x, R + 3);
      ctx.fillStyle = `rgba(201,205,210,${studs})`; ctx.beginPath(); ctx.arc(p[0], p[1], 3.2 * s, 0, Math.PI * 2); ctx.fill();
    }
  }
  // Flanco visible y llanta.
  const side = f.n(1, 0, 0)[3] > 0 ? 1 : -1;
  const xs = side * w / 2;
  const ring = (r, x) => Array.from({ length: 96 }, (_, i) => P((i / 96) * Math.PI * 2, x, r));
  const outer = ring(R - 24, xs * 0.98), inner = ring(rimR + 10, xs * 0.9);
  ctx.beginPath(); outer.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
  inner.slice().reverse().forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
  ctx.fillStyle = shadeRGB([52, 56, 62], f, [side, 0, 0]); ctx.fill('evenodd');
  // Llanta: disco hundido con radios.
  const rimP = ring(rimR + 10, xs * 0.9), hub = ring(rimR * 0.95, xs * 0.6);
  ctx.beginPath(); rimP.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1]))); ctx.closePath();
  ctx.fillStyle = '#1A1C20'; ctx.fill(); ctx.strokeStyle = '#8C9096'; ctx.lineWidth = 3 * s; ctx.stroke();
  for (let k = 0; k < 6; k++) {
    const a = rot + (k / 6) * Math.PI * 2;
    const q = [P(a - 0.16, xs * 0.75, rimR * 0.92), P(a + 0.16, xs * 0.75, rimR * 0.92), P(a + 0.3, xs * 0.6, rimR * 0.3), P(a - 0.3, xs * 0.6, rimR * 0.3)];
    quad(q, shadeRGB([150, 155, 162], f, [side, 0, 0]), null);
  }
  const c0 = P(0, xs * 0.58, 0);
  ctx.fillStyle = '#5A5E64'; ctx.beginPath(); ctx.arc(c0[0], c0[1], rimR * 0.3 * s, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return f;
}

// ---------------------------------------------------------------------------
// Sección transversal del neumático montado (corte perpendicular a la rodadura).
// Capas: banda de rodadura, cinturón de aramida, cinturones de acero, carcasa, revestimiento interior,
// flancos, núcleo del talón y relleno, y la llanta. Opciones: explode, deform (roca), mousse, bias, heat, aramid.
function centerline(h, deform = 0, bulge = 0, collapse = 0) {
  const half = [[-188, 0], [-226, -h * 0.25], [-250 - bulge, -h * 0.55], [-238, -h * 0.85], [-186, -h * 0.99], [-90, -h], [0, -h]];
  const pts = catmull([...half, ...half.slice(0, -1).reverse().map(([x, y]) => [-x, y])], false, 10);
  return pts.map(([x, y]) => {
    const push = deform * 110 * Math.exp(-((x / 120) ** 2)) * clamp(-y / h);
    const sag = collapse * h * 0.35 * Math.sin(clamp(-y / h) * Math.PI);
    return [x + Math.sign(x) * (bulge * 0.4 + collapse * 30) * Math.sin(clamp(-y / h) * Math.PI), y + push + sag * 0.6];
  });
}
function offsetPath(pts, d) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    const dx = b[0] - a[0], dy = b[1] - a[1], m = Math.hypot(dx, dy) || 1;
    // Normal hacia fuera (la línea recorre de izquierda a derecha por arriba).
    return [p[0] + (dy / m) * d, p[1] - (dx / m) * d];
  });
}
function band(pts, d0, d1, i0 = 0, i1 = pts.length - 1) {
  const A = offsetPath(pts, d0).slice(i0, i1 + 1), B = offsetPath(pts, d1).slice(i0, i1 + 1);
  ctx.beginPath(); A.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
  B.reverse().forEach((p) => ctx.lineTo(p[0], p[1])); ctx.closePath();
}
function drawTyreSection(t, { cx, cy, s = 1, h = 240, appear = 1, explode = 0, deform = 0, bulge = 0, collapse = 0, mousse = 0, pressure = 0, heat = 0, aramid = 1, steel = 1, bias = 0, tread = 'gravel', rim = 1, labels = 0, hi = null, rock = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha *= appear;
  c.lineJoin = 'round';
  const C = centerline(h, deform, bulge, collapse);
  const n = C.length;
  // Índices de la zona de la cima (donde van banda y cinturones).
  const crown = []; C.forEach(([x, y], i) => { if (Math.abs(x) < 196 && -y > h * 0.8) crown.push(i); });
  const ci0 = crown[0] ?? 0, ci1 = crown.at(-1) ?? n - 1;
  const E = (k) => -explode * k; // separación vertical de cada capa en la vista explosionada
  const layer = (k, fn) => { c.save(); c.translate(0, E(k)); fn(); c.restore(); };
  const hl = (name) => (hi && hi !== name ? 0.25 : 1);
  // Cavidad: aire a presión o mousse.
  layer(0, () => {
    band(C, -8, -8, 0, n - 1);
    c.beginPath(); offsetPath(C, -8).forEach((p, i) => (i ? c.lineTo(p[0], p[1]) : c.moveTo(p[0], p[1]))); c.closePath();
    if (pressure > 0) { c.fillStyle = `rgba(127,180,221,${0.18 * pressure})`; c.fill(); }
    if (mousse > 0) {
      c.save(); c.clip(); c.fillStyle = `rgba(58,62,68,${0.95 * mousse})`; c.fillRect(-260, -h, 520, h);
      const R = rng(6); c.fillStyle = `rgba(232,233,230,${0.16 * mousse})`;
      for (let i = 0; i < 260; i++) { c.beginPath(); c.arc(-240 + R() * 480, -h + R() * h, 2 + R() * 4, 0, Math.PI * 2); c.fill(); }
      c.restore();
    }
  });
  // Revestimiento interior (estanco).
  layer(0, () => { c.save(); c.globalAlpha *= hl('liner'); band(C, -8, -2); c.fillStyle = '#5A5E64'; c.fill(); c.restore(); });
  // Carcasa: lonas textiles (o diagonales) de talón a talón.
  layer(1, () => {
    c.save(); c.globalAlpha *= hl('carcass'); band(C, -2, 6); c.fillStyle = bias > 0.5 ? '#B9A57A' : '#C9CDD2'; c.fill();
    c.restore();
  });
  // Flancos de goma (con refuerzo opcional de aramida).
  layer(1, () => {
    c.save(); c.globalAlpha *= hl('sidewall');
    for (const [a, b] of [[0, ci0 + 4], [ci1 - 4, n - 1]]) { band(C, 6, 30 + bulge * 0.2, a, b); c.fillStyle = RUBBER2; c.fill(); }
    if (aramid > 0) {
      c.globalAlpha *= aramid;
      for (const [a, b] of [[4, ci0], [ci1, n - 5]]) { band(C, 12, 18, a, b); c.fillStyle = COLOR.yellow; c.fill(); }
    }
    c.restore();
  });
  // Cinturones de acero (dos) y cinturón de aramida en la cima.
  layer(2, () => { c.save(); c.globalAlpha *= hl('steel') * steel; band(C, 8, 13, ci0 + 2, ci1 - 2); c.fillStyle = '#8C9096'; c.fill(); band(C, 15, 20, ci0 + 4, ci1 - 4); c.fill(); c.restore(); });
  layer(3, () => { c.save(); c.globalAlpha *= hl('aramid') * aramid; band(C, 22, 26, ci0, ci1); c.fillStyle = COLOR.yellow; c.fill(); c.restore(); });
  // Banda de rodadura con su dibujo (tacos y huecos) y su temperatura.
  layer(4, () => {
    c.save(); c.globalAlpha *= hl('tread');
    const depth = tread === 'gravel' ? 54 : tread === 'slick' ? 30 : 40;
    band(C, 26, 26 + depth, ci0 - 2, ci1 + 2);
    c.fillStyle = heat > 0 ? heatCol(0.2 + 0.75 * heat) : RUBBER; c.fill();
    // Huecos del dibujo.
    if (tread !== 'slick') {
      c.save(); band(C, 26, 26 + depth + 2, ci0 - 2, ci1 + 2); c.clip();
      const gaps = tread === 'gravel' ? [-150, -60, 30, 120] : [-100, 0, 100];
      c.fillStyle = COLOR.ink;
      for (const gx of gaps) c.fillRect(gx - (tread === 'gravel' ? 22 : 8), -h - 120, tread === 'gravel' ? 44 : 16, 80 + 26 + depth * 0.4);
      c.restore();
    }
    c.restore();
  });
  // Talones: núcleo de alambre de acero y relleno.
  layer(1, () => {
    c.save(); c.globalAlpha *= hl('bead');
    for (const sg of [-1, 1]) {
      const [x, y] = C[sg < 0 ? 0 : n - 1];
      c.fillStyle = RUBBER2; c.beginPath(); c.moveTo(x - sg * 4, y - 70); c.lineTo(x + sg * 20, y - 10); c.lineTo(x - sg * 20, y - 6); c.closePath(); c.fill();
      c.fillStyle = '#8C9096'; c.beginPath(); c.arc(x, y + 2, 17, 0, Math.PI * 2); c.fill();
      c.fillStyle = COLOR.ink; for (let k = 0; k < 7; k++) { const a = (k / 7) * Math.PI * 2; c.beginPath(); c.arc(x + Math.cos(a) * 9, y + 2 + Math.sin(a) * 9, 2.4, 0, Math.PI * 2); c.fill(); }
    }
    c.restore();
  });
  // Llanta: base y pestañas.
  if (rim > 0) {
    c.save(); c.globalAlpha *= rim * hl('rim');
    c.fillStyle = '#8C9096';
    c.beginPath(); c.moveTo(-232, -24); c.quadraticCurveTo(-226, 24, -196, 22); c.lineTo(196, 22); c.quadraticCurveTo(226, 24, 232, -24); c.lineTo(214, -24); c.quadraticCurveTo(210, 8, 192, 8); c.lineTo(-192, 8); c.quadraticCurveTo(-210, 8, -214, -24); c.closePath(); c.fill();
    c.fillStyle = '#5A5E64'; c.fillRect(-160, 22, 320, 36);
    c.restore();
  }
  // Roca bajo la cima.
  if (rock > 0) {
    c.save(); c.globalAlpha *= rock; c.fillStyle = '#7A7468';
    const top = -h - 30 + deform * 110;
    c.beginPath(); c.moveTo(-60, -h - 160); c.lineTo(-90, -h - 100); c.lineTo(-30, top - 4); c.lineTo(20, top); c.lineTo(80, -h - 90); c.lineTo(50, -h - 170); c.closePath();
    c.restore();
  }
  c.restore();
  if (labels) {
    const P = (x, y) => [cx + x * s, cy + y * s];
    const top = (k) => -h - 26 + E(k);
    const L = [['tread', 'BANDA DE RODADURA', 40, top(4) - 40, 300, top(4) - 110],
      ['aramid', 'CINTURÓN DE ARAMIDA', 110, top(3) + 2, 300, top(3) - 40],
      ['steel', 'CINTURONES DE ACERO', 150, top(2) + 16, 300, top(2) + 30],
      ['carcass', 'CARCASA', 236, -h * 0.5 + E(1), 320, -h * 0.5 + E(1) + 40],
      ['sidewall', 'FLANCO', -262, -h * 0.55 + E(1), -420, -h * 0.55 + E(1)],
      ['liner', 'REVESTIMIENTO INTERIOR', -150, -h + 40, -420, -h + 150],
      ['bead', 'TALÓN', -188, 2 + E(1), -420, 60]];
    L.forEach(([id, str, x, y, lx, ly], i) => {
      if (hi && hi !== id) return;
      const [ax, ay] = P(x, y), [bx, by] = P(lx, ly);
      pin(t, ax, ay, bx, by, str, (labels.t0 ?? 0) + i * (labels.step ?? 0.3), COLOR.paper);
    });
  }
  return C;
}

// Lonas de la carcasa vistas en planta: radial (hilos a 90°) o diagonal (capas cruzadas).
function drawPlies(t, { x, y, w, h, mode = 'radial', p = 1, appear = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= appear;
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = COLOR.ink2; ctx.fillRect(x, y, w, h);
  const layers = mode === 'radial' ? [[0, '#C9CDD2']] : [[0.62, '#C9A24A'], [-0.62, '#B9BDC2']];
  layers.forEach(([ang, col], li) => {
    ctx.strokeStyle = col; ctx.lineWidth = 3;
    const k = clamp(p * 1.4 - li * 0.4);
    const n = 46;
    for (let i = -n; i < n * 2; i++) {
      const x0 = x + i * (w / n);
      const dx = Math.tan(ang) * h;
      ctx.globalAlpha = appear * k;
      ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x0 + dx * k, y + h * k); ctx.stroke();
    }
  });
  ctx.restore();
  ctx.save(); ctx.globalAlpha *= appear; ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.strokeRect(x, y, w, h); ctx.restore();
}

// Malla tejida: hilos de aramida (amarillo) y de acero trenzado que pasan por encima y por debajo.
function drawWeave(t, { x, y, w, h, p = 1, cell = 34, appear = 1 } = {}) {
  ctx.save(); ctx.globalAlpha *= appear;
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  ctx.fillStyle = COLOR.ink; ctx.fillRect(x, y, w, h);
  const nx = Math.ceil(w / cell), ny = Math.ceil(h / cell);
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
    const order = (i + j) / (nx + ny);
    const k = ease.outExpo(clamp(p * 1.8 - order));
    if (k <= 0) continue;
    const over = (i + j) % 2 === 0;
    const px = x + i * cell, py = y + j * cell;
    const draw = (horiz) => {
      ctx.fillStyle = horiz ? COLOR.yellow : '#9EA3A9';
      if (horiz) ctx.fillRect(px, py + cell * 0.18, cell * k, cell * 0.64); else ctx.fillRect(px + cell * 0.18, py, cell * 0.64, cell * k);
      ctx.fillStyle = 'rgba(11,12,14,0.25)';
      if (horiz) ctx.fillRect(px, py + cell * 0.18, cell * k, 3); else ctx.fillRect(px + cell * 0.18, py, 3, cell * k);
    };
    if (over) { draw(false); draw(true); } else { draw(true); draw(false); }
  }
  ctx.restore();
}

// Huella de contacto en planta con su dibujo. mud: relleno de barro de los huecos; evac: barro expulsado.
function drawFootprint(t, { cx, cy, w = 300, h = 380, kind = 'gravel', appear = 1, mud = 0, evac = 0, cut = 1, roll = 0, studs = 0, smear = 0 } = {}) {
  const c = ctx;
  c.save(); c.globalAlpha *= appear;
  c.beginPath(); c.roundRect(cx - w / 2, cy - h / 2, w, h, 60); c.save(); c.clip();
  c.fillStyle = COLOR.ink; c.fillRect(cx - w / 2, cy - h / 2, w, h);
  const NC = 24, NR = 60, cw = w / NC, chh = h / NR;
  for (let j = 0; j < NR; j++) for (let i = 0; i < NC; i++) {
    const u = ((j / NR) * 0.5 + roll) % 1, v = (i + 0.5) / NC;
    let block = treadPattern(kind, u, v, 20);
    if (kind === 'grooved' && !block) {
      // El tallado avanza fila a fila según `cut`.
      if ((j + 0.5) / NR > cut) block = true;
    }
    const x = cx - w / 2 + i * cw, y = cy - h / 2 + j * chh;
    c.fillStyle = block ? '#3E434A' : COLOR.ink;
    c.fillRect(x, y, cw + 0.5, chh + 0.5);
    if (!block && mud > 0) { c.fillStyle = `rgba(110,90,62,${mud})`; c.fillRect(x, y, cw + 0.5, chh + 0.5); }
  }
  if (smear > 0) { c.fillStyle = `rgba(110,90,62,${0.85 * smear})`; c.fillRect(cx - w / 2, cy - h / 2, w, h); }
  if (studs > 0) { const R = rng(4); c.fillStyle = '#C9CDD2'; for (let i = 0; i < 60; i++) { c.globalAlpha = appear * studs; c.beginPath(); c.arc(cx - w / 2 + R() * w, cy - h / 2 + R() * h, 5, 0, Math.PI * 2); c.fill(); } c.globalAlpha = appear; }
  c.restore();
  c.strokeStyle = 'rgba(232,233,230,0.5)'; c.lineWidth = 2; c.stroke();
  c.restore();
  // Barro expulsado hacia los lados por los huecos.
  if (evac > 0) {
    for (let k = -3; k <= 3; k++) for (const sg of [-1, 1]) arrowPath([[cx + sg * (w * 0.3), cy + k * 50], [cx + sg * (w / 2 + 90 * evac), cy + k * 50 + sg * 10]], ease.out(clamp(evac * 1.4 - Math.abs(k) * 0.08)), COLOR.oil, 5, 14);
  }
}

// Perfil del terreno en sección: capa blanda (barro) sobre capa compacta; los tacos muerden.
function drawSoil(x0, x1, ySoft, yHard, appear = 1) {
  ctx.save(); ctx.globalAlpha *= appear;
  ctx.fillStyle = MUD; ctx.fillRect(x0, ySoft, x1 - x0, yHard - ySoft);
  ctx.fillStyle = MUD2; ctx.fillRect(x0, yHard, x1 - x0, 400);
  ctx.restore();
  hatch(ctx, () => { ctx.beginPath(); ctx.rect(x0, yHard, x1 - x0, 400); }, 16, 0.18 * appear);
}

// Rueda de perfil: silueta redonda, banda con ranuras, flanco con su nervio y llanta de radios.
function drawWheelSide(t, { cx, cy, R = 300, rimR = 190, rot = 0, kind = 'gravel', appear = 1, flat = 0, sink = 0, studs = 0, heat = 0 } = {}) {
  const c = ctx;
  c.save(); c.globalAlpha *= appear; c.translate(cx, cy);
  const tb = Math.max(18, R * 0.11);
  c.save(); c.beginPath(); c.rect(-R - 60, -R - 60, 2 * R + 120, R - flat + R + 60 + sink); c.clip();
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.fillStyle = heat > 0 ? heatCol(0.15 + 0.6 * heat) : RUBBER; c.fill();
  // Ranuras de la banda: el dibujo depende del tipo de neumático.
  const N = kind === 'gravel' ? 36 : kind === 'street' ? 48 : 0;
  c.strokeStyle = COLOR.ink; c.lineCap = 'butt';
  for (let i = 0; i < N; i++) {
    const a = rot + (i / N) * Math.PI * 2;
    const deep = kind === 'gravel' ? tb * 0.85 : tb * 0.45;
    c.lineWidth = kind === 'gravel' ? Math.max(4, R * 0.022) : 2.5;
    const o = kind === 'gravel' && i % 2 ? 0.08 : 0;
    c.beginPath(); c.moveTo(Math.cos(a + o) * R, Math.sin(a + o) * R); c.lineTo(Math.cos(a + o) * (R - deep), Math.sin(a + o) * (R - deep)); c.stroke();
  }
  if (studs > 0) for (let i = 0; i < 48; i++) { const a = rot + ((i + 0.5) / 48) * Math.PI * 2; c.fillStyle = `rgba(201,205,210,${studs})`; c.beginPath(); c.arc(Math.cos(a) * (R - 3), Math.sin(a) * (R - 3), Math.max(2.5, R * 0.012), 0, Math.PI * 2); c.fill(); }
  c.restore();
  // Flanco y nervio moldeado.
  c.beginPath(); c.arc(0, 0, R - tb, 0, Math.PI * 2); c.fillStyle = RUBBER2; c.fill();
  c.strokeStyle = 'rgba(232,233,230,0.14)'; c.lineWidth = 2; c.beginPath(); c.arc(0, 0, (R - tb + rimR) / 2 + 4, 0, Math.PI * 2); c.stroke();
  // Llanta: pestaña, disco, radios y buje.
  c.beginPath(); c.arc(0, 0, rimR, 0, Math.PI * 2); c.fillStyle = '#9EA3A9'; c.fill();
  c.beginPath(); c.arc(0, 0, rimR - Math.max(6, rimR * 0.06), 0, Math.PI * 2); c.fillStyle = '#16181C'; c.fill();
  for (let k = 0; k < 10; k++) {
    c.save(); c.rotate(rot + (k / 10) * Math.PI * 2);
    c.fillStyle = '#9EA3A9'; c.beginPath(); c.moveTo(rimR * 0.26, -rimR * 0.05); c.lineTo(rimR * 0.9, -rimR * 0.075); c.lineTo(rimR * 0.9, rimR * 0.075); c.lineTo(rimR * 0.26, rimR * 0.05); c.closePath(); c.fill();
    c.restore();
  }
  c.fillStyle = '#5A5E64'; c.beginPath(); c.arc(0, 0, rimR * 0.28, 0, Math.PI * 2); c.fill();
  c.fillStyle = COLOR.ink; for (let k = 0; k < 5; k++) { const a = rot + (k / 5) * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * rimR * 0.16, Math.sin(a) * rimR * 0.16, rimR * 0.03, 0, Math.PI * 2); c.fill(); }
  c.restore();
}

// Silueta lateral genérica de un coche de rally (para saltos y cargas).
const CAR_SIDE = [[-470, -40], [-475, -150], [-440, -200], [-330, -215], [-180, -330], [150, -335], [250, -250], [420, -215], [480, -160], [480, -40]];
function drawCarSide(t, { cx, cy, s = 1, rot = 0, appear = 1, wheelRot = 0, battery = 0, susp = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.rotate(rot); c.scale(s, s); c.globalAlpha *= appear;
  const P = poly(catmull(CAR_SIDE, false, 6));
  c.strokeStyle = COLOR.paper; c.lineWidth = 3 / s; c.lineJoin = 'round';
  c.beginPath(); c.moveTo(...P.pts[0]); for (const p of P.pts) c.lineTo(...p); c.stroke();
  c.beginPath(); c.moveTo(-470, -40); c.lineTo(-380, -40); c.moveTo(-160, -40); c.lineTo(190, -40); c.moveTo(400, -40); c.lineTo(480, -40); c.stroke();
  // Ventanillas.
  c.globalAlpha *= 0.45; c.beginPath(); c.moveTo(-160, -310); c.lineTo(140, -315); c.lineTo(225, -245); c.lineTo(-290, -225); c.closePath(); c.stroke(); c.globalAlpha /= 0.45;
  if (battery > 0) { c.save(); c.globalAlpha *= battery; rr(c, -150, -150, 220, 80, 8); c.fillStyle = COLOR.yellow; c.fill(); c.restore(); }
  for (const x of [-290, 300]) drawWheelSide(t, { cx: x, cy: -30 + susp, R: 112, rimR: 70, rot: wheelRot, kind: 'gravel' });
  c.restore();
}

// Microvista: la goma se adapta a la rugosidad del asfalto y sus cadenas de polímero se adhieren.
function asphaltProfile(x) { return 26 * Math.sin(x * 0.045) * Math.sin(x * 0.011 + 1) + 14 * Math.sin(x * 0.13 + 2) + 8 * Math.sin(x * 0.31); }
function drawMicro(t, { x0, x1, y, drape = 0, chains = 0, bond = 0, appear = 1, stones = 0 } = {}) {
  const c = ctx;
  c.save(); c.globalAlpha *= appear;
  // Asfalto: árido con aristas.
  c.beginPath(); c.moveTo(x0, y + 300);
  for (let x = x0; x <= x1; x += 6) c.lineTo(x, y + asphaltProfile(x));
  c.lineTo(x1, y + 300); c.closePath(); c.fillStyle = '#3A3D42'; c.fill();
  hatch(ctx, () => { c.beginPath(); c.moveTo(x0, y + 300); for (let x = x0; x <= x1; x += 6) c.lineTo(x, y + asphaltProfile(x)); c.lineTo(x1, y + 300); c.closePath(); }, 18, 0.12);
  // Goma: baja y se amolda (drape 0..1).
  c.beginPath(); c.moveTo(x0, y - 300);
  for (let x = x0; x <= x1; x += 6) { const flatY = y - 70; const fit = y + asphaltProfile(x) - 3; c.lineTo(x, lerp(flatY, Math.min(fit, flatY + 160), ease.inOut(drape))); }
  c.lineTo(x1, y - 300); c.closePath(); c.fillStyle = RUBBER2; c.fill();
  // Cadenas de polímero dentro de la goma.
  if (chains > 0) {
    c.save(); c.clip();
    c.strokeStyle = `rgba(233,168,37,${0.55 * chains})`; c.lineWidth = 2.5;
    for (let k = 0; k < 9; k++) {
      c.beginPath();
      for (let x = x0; x <= x1; x += 8) { const yy = y - 250 + k * 26 + 9 * Math.sin(x * 0.05 + k * 1.7 + t * 0.8) + 6 * Math.sin(x * 0.13 + k); if (x === x0) c.moveTo(x, yy); else c.lineTo(x, yy); }
      c.stroke();
    }
    c.restore();
  }
  // Enlaces moleculares en la interfaz.
  if (bond > 0) {
    const R = rng(7);
    for (let i = 0; i < 40; i++) {
      const x = x0 + R() * (x1 - x0), k = ease.outExpo(clamp(bond * 2 - i / 40));
      if (k <= 0) continue;
      const yy = y + asphaltProfile(x) - 3;
      c.fillStyle = COLOR.yellow; c.globalAlpha = appear * k; c.beginPath(); c.arc(x, yy, 5, 0, Math.PI * 2); c.fill();
    }
    c.globalAlpha = appear;
  }
  c.restore();
}

// Cadenas de polímero con puentes de azufre (vulcanizado) que se rompen con el calor.
function drawCrosslinks(t, { cx, cy, w = 700, h = 360, broken = 0, appear = 1, heat = 0 } = {}) {
  const c = ctx;
  c.save(); c.globalAlpha *= appear;
  const n = 7;
  const yAt = (k, x) => cy - h / 2 + (k + 0.5) * (h / n) + 12 * Math.sin(x * 0.02 + k * 2.1 + t * (0.6 + heat * 3)) * (1 + heat);
  for (let k = 0; k < n; k++) {
    c.strokeStyle = heat > 0 ? heatCol(0.3 + 0.6 * heat) : '#9EA3A9'; c.lineWidth = 5; c.lineCap = 'round';
    c.beginPath(); for (let x = cx - w / 2; x <= cx + w / 2; x += 8) (x === cx - w / 2 ? c.moveTo(x, yAt(k, x)) : c.lineTo(x, yAt(k, x))); c.stroke();
  }
  const R = rng(9);
  for (let i = 0; i < 26; i++) {
    const k = Math.floor(R() * (n - 1)), x = cx - w / 2 + 40 + R() * (w - 80);
    const br = R() < broken * 1.1;
    const a = yAt(k, x), b = yAt(k + 1, x);
    c.strokeStyle = br ? COLOR.red : COLOR.yellow; c.lineWidth = 4;
    if (br) { c.beginPath(); c.moveTo(x, a); c.lineTo(x, a + (b - a) * 0.3); c.moveTo(x, b); c.lineTo(x, b - (b - a) * 0.3); c.stroke(); }
    else { c.beginPath(); c.moveTo(x, a); c.lineTo(x, b); c.stroke(); c.fillStyle = COLOR.yellow; c.beginPath(); c.arc(x, (a + b) / 2, 6, 0, Math.PI * 2); c.fill(); }
  }
  c.restore();
}

// Taco en sección con un clavo de tungsteno que perfora el hielo.
function drawStud(t, { cx, cy, s = 1, appear = 1, pen = 0, lateral = 0 } = {}) {
  const c = ctx;
  c.save(); c.translate(cx, cy); c.scale(s, s); c.globalAlpha *= appear;
  // Hielo.
  c.fillStyle = ICE; c.globalAlpha *= 0.35; c.fillRect(-600, 0, 1200, 300); c.globalAlpha /= 0.35;
  c.strokeStyle = 'rgba(232,233,230,0.6)'; c.lineWidth = 2; c.beginPath(); c.moveTo(-600, 0); c.lineTo(600, 0); c.stroke();
  // Grietas desde la punta.
  const tipY = lerp(-10, 120, ease.inOut(pen));
  if (pen > 0.3) {
    c.strokeStyle = `rgba(232,233,230,${0.7 * clamp((pen - 0.3) * 2)})`; c.lineWidth = 2;
    const R = rng(3); for (let k = 0; k < 7; k++) { c.beginPath(); c.moveTo(0, tipY); let x = 0, y = tipY; for (let j = 0; j < 4; j++) { x += (R() - 0.5) * 80; y += 16 + R() * 26; c.lineTo(x, y); } c.stroke(); }
  }
  // Taco de goma.
  const by = tipY - 130;
  rr(c, -170, by - 220, 340, 220, 18); c.fillStyle = RUBBER2; c.fill();
  // Clavo: cuerpo de acero y punta de tungsteno.
  c.fillStyle = '#8C9096'; rr(c, -26, by - 180, 52, 170, 8); c.fill();
  c.fillStyle = '#C9CDD2'; c.fillRect(-12, by - 10, 24, tipY - 8 - (by - 10));
  c.beginPath(); c.moveTo(-12, tipY - 8); c.lineTo(12, tipY - 8); c.lineTo(0, tipY + 6); c.closePath(); c.fill();
  // Fuerza lateral.
  if (lateral > 0) arrowPath([[-420, 60], [-120, 60]], ease.out(lateral), COLOR.yellow, 8, 22);
  c.restore();
  return { tipY: cy + tipY * s, by: cy + by * s };
}

// Hoja calefactada que talla un canal (punta al rojo y viruta).
function drawBlade(x, y, a = 0, hot = 1, s = 1) {
  const c = ctx;
  c.save(); c.translate(x, y); c.rotate(a); c.scale(s, s);
  c.fillStyle = '#2A2D32'; rr(c, -40, -260, 80, 180, 18); c.fill();
  c.fillStyle = COLOR.paper; c.fillRect(-10, -90, 20, 70);
  c.strokeStyle = heatCol(0.55 + 0.4 * hot); c.lineWidth = 8; c.lineCap = 'round';
  c.beginPath(); c.moveTo(-20, -20); c.quadraticCurveTo(0, 18, 20, -20); c.stroke();
  c.restore();
}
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
// ---------------------------------------------------------------------------
// La hidráulica: acumulador de nitrógeno en corte, amortiguador en corte, válvula pasiva con paso calibrado y
// láminas, y la red que conecta las cuatro ruedas (en planta, de perfil y de frente).
// Colores: aceite en ámbar (COLOR.oil), nitrógeno en azul frío (COLOR.gas), acero en gris; rojo solo para lo que
// golpea (el bache, el pico de presión).
const OIL = '#D9962A', OIL_D = '#8C5E14', N2 = '#7FB4DD', STEEL_D = '#2B2E33', STEEL_L = '#8C9096';
const N2DOTS = (() => { const r = rng(77); return Array.from({ length: 90 }, () => [r(), r(), r()]); })();

// Acumulador esférico en corte. mem: posición de la membrana (0 = reposo, 1 = gas muy comprimido, −1 = expandido).
function drawAccum(t, cx, cy, R, { mem = 0, a = 1, press = 0, cut = 1, port = true, jitter = 1 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  if (port) { c.fillStyle = STEEL_D; c.fillRect(cx - R * 0.16, cy + R * 0.86, R * 0.32, R * 0.5); c.strokeStyle = STEEL_L; c.lineWidth = 2; c.strokeRect(cx - R * 0.16, cy + R * 0.86, R * 0.32, R * 0.5); }
  const g = c.createRadialGradient(cx - R * 0.35, cy - R * 0.4, R * 0.1, cx, cy, R);
  g.addColorStop(0, '#5B6067'); g.addColorStop(1, '#202327');
  c.fillStyle = g; c.beginPath(); c.arc(cx, cy, R, 0, Math.PI * 2); c.fill();
  c.strokeStyle = STEEL_L; c.lineWidth = 2.5; c.stroke();
  if (cut > 0) {
    const ri = R * 0.86;
    c.save(); c.beginPath(); c.arc(cx, cy, ri, 0, Math.PI * 2); c.clip();
    c.globalAlpha *= cut;
    c.fillStyle = '#0E1013'; c.fillRect(cx - ri, cy - ri, ri * 2, ri * 2);
    // Membrana: curva que sube al comprimir el gas.
    const my = cy + ri * (0.05 - 0.55 * mem);
    const bow = ri * (0.22 * mem);
    const memPath = () => { c.beginPath(); c.moveTo(cx - ri, cy + ri * 0.05); c.quadraticCurveTo(cx, my * 2 - (cy + ri * 0.05) - bow, cx + ri, cy + ri * 0.05); };
    // Aceite (abajo).
    memPath(); c.lineTo(cx + ri, cy + ri); c.lineTo(cx - ri, cy + ri); c.closePath();
    const go = c.createLinearGradient(0, cy - ri, 0, cy + ri); go.addColorStop(0, OIL); go.addColorStop(1, OIL_D);
    c.fillStyle = go; c.fill();
    // Nitrógeno (arriba), con moléculas más juntas cuanto más comprimido.
    memPath(); c.lineTo(cx + ri, cy - ri); c.lineTo(cx - ri, cy - ri); c.closePath();
    c.fillStyle = `rgba(127,180,221,${0.18 + 0.2 * clamp(mem)})`; c.fill();
    c.save(); memPath(); c.lineTo(cx + ri, cy - ri); c.lineTo(cx - ri, cy - ri); c.closePath(); c.clip();
    const top = cy - ri, bot = my;
    c.fillStyle = 'rgba(190,220,242,0.85)';
    for (const [u, v, w] of N2DOTS) {
      const x = cx + (u * 2 - 1) * ri * 0.95 + Math.sin(t * 3 + w * 40) * 3 * jitter;
      const y = lerp(top, bot, v) + Math.cos(t * 2.6 + w * 30) * 3 * jitter;
      c.beginPath(); c.arc(x, y, Math.max(1.5, R * 0.025), 0, Math.PI * 2); c.fill();
    }
    c.restore();
    memPath(); c.strokeStyle = '#1A1A1A'; c.lineWidth = Math.max(3, R * 0.05); c.stroke();
    memPath(); c.strokeStyle = '#4A4D52'; c.lineWidth = Math.max(1.5, R * 0.02); c.stroke();
    c.restore();
    c.strokeStyle = STEEL_L; c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, ri, 0, Math.PI * 2); c.stroke();
  }
  if (press > 0) { c.globalAlpha *= press; c.strokeStyle = COLOR.red; c.lineWidth = 3; c.beginPath(); c.arc(cx, cy, R + 10 + 14 * press, 0, Math.PI * 2); c.stroke(); }
  c.restore();
}

// Amortiguador en corte, vertical. comp: 0 extendido … 1 comprimido. Devuelve la toma hidráulica lateral.
function drawStrut(t, x, yTop, yBot, { comp = 0, a = 1, w = 46, spring = true, cut = 1, hl = 0 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  const L = yBot - yTop, bodyH = L * 0.58, bodyTop = yBot - bodyH;
  const pistonY = lerp(bodyTop + bodyH * 0.18, bodyTop + bodyH * 0.6, comp);
  // Muelle.
  if (spring) {
    const sTop = yTop + L * 0.08, sBot = bodyTop + bodyH * 0.25, n = 7, sw = w * 1.05;
    c.strokeStyle = 'rgba(200,205,210,0.6)'; c.lineWidth = Math.max(2, w * 0.1); c.beginPath();
    for (let i = 0; i <= n * 8; i++) { const u = i / (n * 8); const y = lerp(sTop, sBot, u); const xx = x + Math.sin(u * n * Math.PI * 2) * sw; i ? c.lineTo(xx, y) : c.moveTo(xx, y); }
    c.stroke();
  }
  // Vástago y copela.
  c.fillStyle = '#B9BDC2'; c.fillRect(x - w * 0.12, yTop, w * 0.24, pistonY - yTop);
  c.fillStyle = STEEL_D; c.fillRect(x - w * 0.9, yTop - 8, w * 1.8, 12);
  // Cuerpo con aceite.
  c.fillStyle = '#1E2125'; c.fillRect(x - w / 2, bodyTop, w, bodyH);
  if (cut) {
    c.fillStyle = OIL; c.globalAlpha *= 0.85; c.fillRect(x - w / 2 + 4, bodyTop + 4, w - 8, bodyH - 8); c.globalAlpha /= 0.85;
    c.fillStyle = '#C9CDD2'; c.fillRect(x - w / 2 + 3, pistonY - 7, w - 6, 14);
  }
  c.strokeStyle = hl ? COLOR.yellow : STEEL_L; c.lineWidth = 2; c.strokeRect(x - w / 2, bodyTop, w, bodyH);
  c.fillStyle = STEEL_D; c.beginPath(); c.arc(x, yBot, w * 0.32, 0, Math.PI * 2); c.fill(); c.strokeStyle = STEEL_L; c.stroke();
  c.restore();
  return [x + w / 2, bodyTop + bodyH * 0.7];
}

// Válvula pasiva en sección: pistón con un paso calibrado (siempre abierto) y un paquete de láminas que solo se abre
// con velocidad alta. vel: velocidad del pistón (−1…1).
function drawValve(t, cx, cy, s, { vel = 0, a = 1, labels = 1, t0 = 0 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.translate(cx, cy); c.scale(s, s);
  const W2 = 520, H2 = 170;
  // Tubo.
  c.fillStyle = '#121418'; c.fillRect(-W2, -H2, W2 * 2, H2 * 2);
  c.fillStyle = OIL; c.globalAlpha *= 0.75; c.fillRect(-W2, -H2 + 14, W2 * 2, H2 * 2 - 28); c.globalAlpha /= 0.75;
  c.fillStyle = STEEL_D; c.fillRect(-W2, -H2, W2 * 2, 14); c.fillRect(-W2, H2 - 14, W2 * 2, 14);
  // Pistón.
  c.fillStyle = '#3A3E44'; c.fillRect(-40, -H2 + 14, 80, H2 * 2 - 28);
  c.strokeStyle = STEEL_L; c.lineWidth = 2; c.strokeRect(-40, -H2 + 14, 80, H2 * 2 - 28);
  // Paso calibrado (centro).
  c.fillStyle = OIL; c.fillRect(-40, -9, 80, 18);
  // Láminas: se doblan con la velocidad.
  const open = clamp((Math.abs(vel) - 0.35) / 0.65);
  const dir = vel >= 0 ? 1 : -1;
  for (const sy of [-1, 1]) {
    c.fillStyle = OIL; c.fillRect(-40, sy * 90 - 14, 80, 28);
    c.save(); c.translate(dir * 40, sy * 90);
    for (let k = 0; k < 4; k++) {
      const bend = open * (0.5 - k * 0.08) * dir;
      c.save(); c.translate(dir * k * 7, 0); c.rotate(-sy * bend * 0.6);
      c.fillStyle = k % 2 ? '#B7BBC0' : '#D6D9DC'; c.fillRect(-3, -sy * 6 - (sy > 0 ? 0 : 0), 6, sy * 70 * (1 - k * 0.12));
      c.restore();
    }
    c.restore();
  }
  // Flujo: partículas por el paso calibrado (siempre) y por las láminas (solo si se abren).
  const sp = vel;
  c.fillStyle = '#FFE2A8';
  const nPar = 26;
  for (let i = 0; i < nPar; i++) {
    const u = ((i / nPar) + t * 0.45 * Math.abs(sp) * 2 + 1000) % 1;
    const x = (sp >= 0 ? -1 : 1) * lerp(W2, -W2, u);
    const lane = i % 3;
    let y = 0;
    if (lane === 0) { y = lerp(0, 0, u); }
    else { if (open < 0.05) continue; y = (lane === 1 ? -90 : 90) * (Math.abs(x) < 120 ? 1 : 0.6 + 0.4 * (1 - clamp((Math.abs(x) - 120) / 300))); }
    const near = Math.abs(x) < 50 ? 1.8 : 1;
    c.globalAlpha = a * (lane ? open : 1) * clamp(Math.abs(sp) * 3);
    c.beginPath(); c.ellipse(x, y, 10 * near, 4, 0, 0, Math.PI * 2); c.fill();
  }
  c.restore();
  if (labels) {
    pin(t, cx - 60 * s, cy, cx - 220 * s, cy - H2 * s - 50, 'PASO CALIBRADO', t0, COLOR.yellow, 'right');
    pin(t, cx + 60 * s, cy - 90 * s, cx + 220 * s, cy - H2 * s - 50, 'LÁMINAS', t0 + 0.4, COLOR.yellow, 'left');
  }
}

// ---------------------------------------------------------------------------
// La red en planta (cámara de planta: x del coche, y lateral). Cuatro amortiguadores, dos bloques de válvulas
// (eje delantero y trasero) unidos por dos conductos longitudinales, y un acumulador en cada bloque.
const NET = {
  FL: [WB, 700], FR: [WB, -700], RL: [0, 700], RR: [0, -700],
  VF: [WB - 260, 0], VR: [260, 0],
  AF: [WB - 620, 0], AR: [620, 0],
};
const NET_PIPES = {
  fl: [NET.FL, [WB - 80, 700], [WB - 160, 240], NET.VF],
  fr: [NET.FR, [WB - 80, -700], [WB - 160, -240], NET.VF],
  rl: [NET.RL, [80, 700], [160, 240], NET.VR],
  rr: [NET.RR, [80, -700], [160, -240], NET.VR],
  lonA: [NET.VF, [WB - 420, 110], [420, 110], NET.VR],
  lonB: [NET.VR, [420, -110], [WB - 420, -110], NET.VF],
};
function netPoly(o, pts) { return poly(pts.map(([x, y]) => [tX(o, x), tY(o, y)])); }
// flow: { fl, fr, rl, rr, lonA, lonB } de −1 a 1 (sentido y cantidad). iso: las cuatro esquinas como islas.
function drawNet(t, o, { draw = 1, flow = {}, acc = [0, 0], iso = 0, a = 1, labels = 0, t0 = 0, press = {} } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.lineJoin = 'round'; c.lineCap = 'round';
  const s = o.s;
  // Islas.
  if (iso > 0) {
    c.save(); c.globalAlpha *= iso;
    for (const k of ['FL', 'FR', 'RL', 'RR']) { const [x, y] = NET[k]; c.strokeStyle = 'rgba(232,233,230,0.45)'; c.setLineDash([8, 10]); c.lineWidth = 2; c.beginPath(); c.arc(tX(o, x), tY(o, y), 330 * s, 0, Math.PI * 2); c.stroke(); }
    c.restore();
  }
  // Conductos.
  const keys = Object.keys(NET_PIPES);
  keys.forEach((k, i) => {
    const P = netPoly(o, NET_PIPES[k]);
    const p = clamp(draw * keys.length - i * 0.6);
    if (p <= 0) return;
    c.strokeStyle = '#2A2D31'; c.lineWidth = 30 * s + 6; trace(c, P, p);
    c.strokeStyle = OIL_D; c.lineWidth = 30 * s; trace(c, P, p);
    const f = flow[k] ?? 0;
    if (Math.abs(f) > 0.01 && p >= 1) flowLine(f > 0 ? P : poly([...P.pts].reverse()), t, { color: '#FFD27A', width: Math.max(3, 12 * s), amount: Math.min(1, Math.abs(f) * 1.4), speed: 0.4 + Math.abs(f), dash: [14, 18] });
  });
  // Acumuladores y bloques de válvulas.
  const ap = clamp(draw * 2 - 1);
  if (ap > 0) {
    c.save(); c.globalAlpha *= ap;
    [['AF', 0], ['AR', 1]].forEach(([k, i]) => { const [x, y] = NET[k]; drawAccum(t, tX(o, x), tY(o, y), 120 * s, { mem: acc[i], cut: 1, port: false, press: press[k] ?? 0 }); });
    for (const k of ['VF', 'VR']) { const [x, y] = NET[k]; c.fillStyle = '#25282D'; rr(c, tX(o, x) - 90 * s, tY(o, y) - 130 * s, 180 * s, 260 * s, 24 * s); c.fill(); c.strokeStyle = COLOR.yellow; c.lineWidth = 2; c.stroke(); }
    // Amortiguadores en planta (círculo con la sección del cuerpo).
    for (const k of ['FL', 'FR', 'RL', 'RR']) { const [x, y] = NET[k]; c.fillStyle = '#1E2125'; c.beginPath(); c.arc(tX(o, x), tY(o, y), 70 * s, 0, Math.PI * 2); c.fill(); c.strokeStyle = (press[k] ?? 0) > 0 ? COLOR.red : STEEL_L; c.lineWidth = 2 + 3 * (press[k] ?? 0); c.stroke(); c.fillStyle = OIL; c.beginPath(); c.arc(tX(o, x), tY(o, y), 44 * s, 0, Math.PI * 2); c.fill(); }
    c.restore();
  }
  c.restore();
  if (labels) {
    pin(t, tX(o, NET.VF[0]), tY(o, NET.VF[1] + 130), tX(o, NET.VF[0]) + 40, tY(o, 1100), 'VÁLVULAS PASIVAS', t0, COLOR.yellow, 'left');
    pin(t, tX(o, NET.AR[0]), tY(o, NET.AR[1] - 120), tX(o, NET.AR[0]) - 40, tY(o, -1100), 'ACUMULADOR DE NITRÓGENO', t0 + 0.4, COLOR.gas, 'right');
  }
}

// La misma red, de perfil dentro del coche: amortiguadores delantero y trasero, conducto por el piso, bloque de
// válvulas en el centro y acumuladores.
function drawSideNet(t, o, { draw = 1, comp = [0, 0], flow = 0, acc = [0, 0], a = 1, bdy = 0, pitch = 0, wdy = [0, 0], press = [0, 0] } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  const s = o.s;
  const bodyY = (x, y) => { const dx = x - WB / 2; return y + bdy + dx * Math.sin(pitch) * 1; };
  const struts = [[0, 0], [WB, 1]];
  const ports = [];
  for (const [x, i] of struts) {
    // Copela en la torreta: por debajo del capó (≈850 mm sobre el eje delantero) y del piso del maletero detrás.
    const top = tY(o, bodyY(x, i ? 760 : 720)), bot = tY(o, AXY + wdy[i]);
    ports.push(drawStrut(t, tX(o, x), top, bot, { comp: comp[i], w: 70 * s, hl: press[i] > 0.3 }));
  }
  const vb = [tX(o, WB / 2), tY(o, bodyY(WB / 2, 260))];
  const P1 = poly([ports[0], [ports[0][0] + 160 * s, tY(o, bodyY(260, 300))], [vb[0] - 300 * s, tY(o, bodyY(WB / 2 - 300, 260))], vb]);
  const P2 = poly([ports[1], [ports[1][0] + 60 * s, tY(o, bodyY(WB - 120, 420))], [vb[0] + 300 * s, tY(o, bodyY(WB / 2 + 300, 260))], vb]);
  for (const P of [P1, P2]) { c.strokeStyle = '#2A2D31'; c.lineWidth = 30 * s + 6; trace(c, P, draw); c.strokeStyle = OIL_D; c.lineWidth = 30 * s; trace(c, P, draw); }
  // flow > 0: el aceite va del amortiguador delantero al bloque y de ahí al trasero; < 0, al revés.
  if (Math.abs(flow) > 0.01) {
    const rev = (P) => poly([...P.pts].reverse());
    const o2 = { color: '#FFD27A', width: Math.max(3, 10 * s), amount: Math.min(1, Math.abs(flow) * 1.4), speed: 0.5 + Math.abs(flow), dash: [14, 18] };
    flowLine(flow > 0 ? P2 : rev(P2), t, o2); flowLine(flow > 0 ? rev(P1) : P1, t, o2);
  }
  c.fillStyle = '#25282D'; rr(c, vb[0] - 90 * s, vb[1] - 70 * s, 180 * s, 140 * s, 18 * s); c.fill(); c.strokeStyle = COLOR.yellow; c.lineWidth = 2; c.stroke();
  const ap = clamp(draw * 2 - 1);
  if (ap > 0) { drawAccum(t, tX(o, WB / 2 - 520), tY(o, bodyY(WB / 2 - 520, 430)), 110 * s, { mem: acc[0], a: ap, port: true }); drawAccum(t, tX(o, WB / 2 + 520), tY(o, bodyY(WB / 2 + 520, 430)), 110 * s, { mem: acc[1], a: ap, port: true }); }
  c.restore();
  return { vb, ports };
}
// ---------------------------------------------------------------------------
// Escenas (1/2): entrada, la prohibición de las activas y el dilema de la suspensión.

function sIdent(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, 0.05, 0.7)) * (1 - ease.inOut(prog(t, s1 - 0.45, s1)));
  const w = 720, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a;
  zoomAbout(lerp(1.05, 1.0, ease.outExpo(prog(t, 0.05, 2.4))));
  ctx.drawImage(lg, W / 2 - w / 2, 330 - h / 2, w, h);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 1 - ease.inOut(prog(t, s1 - 0.45, s1));
  revealText(ctx, 'El secreto hidráulico oculto bajo', W / 2, 760, FONT.display(800, 92), COLOR.paper, prog(t, at(0) - 0.05, at(0) + 0.7), { align: 'center', stagger: 0.012 });
  revealText(ctx, 'el invencible Citroën Xsara WRC', W / 2, 866, FONT.display(800, 92), COLOR.paper, prog(t, at(0) + 1.6, at(0) + 2.3), { align: 'center', stagger: 0.012 });
  ctx.restore();
  stripesH(ctx, 930, 10, prog(t, at(0) + 2.2, at(0) + 2.9), prog(t, s1 - 0.5, s1 - 0.1), { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// Iconos de línea (sensor, ordenador, motor eléctrico, cable), para tachar lo que el sistema no usa.
function icon(kind, cx, cy, r, color = COLOR.paper, a = 1) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.strokeStyle = color; c.fillStyle = color; c.lineWidth = 4; c.lineCap = 'round'; c.lineJoin = 'round';
  if (kind === 'sensor') {
    c.beginPath(); c.arc(cx, cy + r * 0.25, r * 0.22, 0, Math.PI * 2); c.fill();
    for (const k of [0.5, 0.8]) { c.beginPath(); c.arc(cx, cy + r * 0.25, r * k, -Math.PI * 0.8, -Math.PI * 0.2); c.stroke(); }
  } else if (kind === 'ecu') {
    rr(c, cx - r * 0.55, cy - r * 0.55, r * 1.1, r * 1.1, 10); c.stroke();
    rr(c, cx - r * 0.25, cy - r * 0.25, r * 0.5, r * 0.5, 4); c.stroke();
    for (let k = -2; k <= 2; k++) { const d = k * r * 0.2; c.beginPath(); c.moveTo(cx + d, cy - r * 0.55); c.lineTo(cx + d, cy - r * 0.8); c.moveTo(cx + d, cy + r * 0.55); c.lineTo(cx + d, cy + r * 0.8); c.moveTo(cx - r * 0.55, cy + d); c.lineTo(cx - r * 0.8, cy + d); c.moveTo(cx + r * 0.55, cy + d); c.lineTo(cx + r * 0.8, cy + d); c.stroke(); }
  } else if (kind === 'motor') {
    c.beginPath(); c.arc(cx, cy, r * 0.6, 0, Math.PI * 2); c.stroke();
    c.font = FONT.display(800, r * 0.6); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('M', cx, cy + 2);
    c.beginPath(); c.moveTo(cx + r * 0.6, cy); c.lineTo(cx + r * 0.95, cy); c.stroke();
    c.beginPath(); c.arc(cx, cy, r * 0.8, -0.9, -0.2); c.stroke();
  } else if (kind === 'cable') {
    c.beginPath(); c.moveTo(cx - r * 0.8, cy + r * 0.3); c.bezierCurveTo(cx - r * 0.3, cy - r * 0.8, cx + r * 0.3, cy + r * 0.8, cx + r * 0.8, cy - r * 0.3); c.stroke();
    rr(c, cx + r * 0.65, cy - r * 0.48, r * 0.3, r * 0.3, 4); c.fill();
  }
  c.restore();
}
function strike(cx, cy, r, p) {
  if (p <= 0) return;
  const c = ctx; c.save(); c.strokeStyle = COLOR.red; c.lineWidth = 7; c.lineCap = 'round';
  c.beginPath(); c.moveTo(cx - r, cy - r); c.lineTo(lerp(cx - r, cx + r, ease.inOut(p)), lerp(cy - r, cy + r, ease.inOut(p))); c.stroke(); c.restore();
}

// «…que la propia física del fluido trabaje por ellos.» Un conducto con su corriente de aceite.
const FLUID_PATH = [[-80, 760], [300, 760], [520, 760], [700, 620], [900, 600], [1100, 600], [1300, 780], [1500, 800], [2000, 800]];
function sFluid(t, s0, s1) {
  bg(); dots(0.025);
  const P = poly(catmull(FLUID_PATH, false, 10));
  const d = ease.inOut(prog(t, s0 + 0.1, s0 + 1.6));
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  ctx.strokeStyle = '#25282C'; ctx.lineWidth = 120; trace(ctx, P, d);
  ctx.strokeStyle = OIL_D; ctx.lineWidth = 104; trace(ctx, P, d);
  ctx.restore();
  if (d >= 1) {
    for (const [off, w, sp] of [[-30, 4, 0.9], [0, 6, 1.0], [30, 4, 0.9], [-15, 3, 1.1], [15, 3, 1.1]]) {
      const Q = poly(P.pts.map(([x, y], i, arr) => { const [x2, y2] = arr[Math.min(i + 1, arr.length - 1)], [x1, y1] = arr[Math.max(i - 1, 0)]; const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy) || 1; return [x - dy / L * off, y + dx / L * off]; }));
      flowLine(Q, t, { color: off === 0 ? '#FFD27A' : 'rgba(255,210,122,0.55)', width: w, speed: sp * 0.8, amount: ease.out(prog(t, s0 + 1.4, s0 + 2.2)), dash: [40, 34], offset: off * 7 });
    }
  }
  // Una rama al acumulador: el fluido trabaja contra el gas.
  const ap = ease.outExpo(prog(t, at(4, 1.0), at(4, 2.0)));
  if (ap > 0) {
    ctx.save(); ctx.globalAlpha = ap; ctx.strokeStyle = '#25282C'; ctx.lineWidth = 46; ctx.beginPath(); ctx.moveTo(1000, 600); ctx.lineTo(1000, 470); ctx.stroke(); ctx.strokeStyle = OIL_D; ctx.lineWidth = 34; ctx.stroke(); ctx.restore();
    drawAccum(t, 1000, 380, 110 * ap, { mem: 0.35 + 0.25 * Math.sin(t * 2.2), a: ap });
  }
  tag(t, 'LOS MEJORES INGENIEROS NO BAJAN LOS BRAZOS', M, 200, s0 + 0.2);
  lines(t, ['Que la física del fluido', 'trabaje por ellos'], M, 300, 96, 88, at(4, 0), { maxW: 1100 });
}

// «A principios de los años 2000, Citroën Sport escondió bajo la carrocería del Xsara WRC un sistema hidráulico…»
function sXsaraReveal(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1300, 0, 1000, 960, 0.36);
  const xr = ease.inOut(prog(t, at(6, 3.2), at(6, 4.4)));
  const slide = ease.outExpo(prog(t, s0, s0 + 1.4));
  ctx.save(); ctx.translate((1 - slide) * 260, 0); ctx.globalAlpha = slide;
  if (xr < 1) { ctx.save(); ctx.globalAlpha *= 1 - xr; drawXsara(t, o, { mode: 'solid' }); ctx.restore(); }
  if (xr > 0) { ctx.save(); ctx.globalAlpha *= xr; drawXsara(t, o, { mode: 'xray', internals: () => drawSideNet(t, o, { draw: ease.inOut(prog(t, at(6, 4.0), at(6, 6.4))), flow: 0.6 * Math.sin(t * 1.2), comp: [0.4 + 0.1 * Math.sin(t * 1.2), 0.4 - 0.1 * Math.sin(t * 1.2)], acc: [0.3 + 0.2 * Math.sin(t * 1.2), 0.3 - 0.2 * Math.sin(t * 1.2)] }) }); ctx.restore(); }
  ctx.restore();
  const swap = prog(t, at(6, 3.0), at(6, 3.4));
  ctx.save(); ctx.globalAlpha = 1 - swap;
  tag(t, 'PRINCIPIOS DE LOS AÑOS 2000 · CITROËN SPORT', M, 200, s0 + 0.3);
  lines(t, ['Citroën Xsara WRC'], M, 300, 96, 96, at(5, 0.4), { maxW: 1200 });
  ctx.restore();
  if (swap > 0) {
    tag(t, 'BAJO LA CARROCERÍA', M, 200, at(6, 3.3));
    lines(t, ['Un sistema hidráulico', 'interconectado'], M, 300, 92, 88, at(6, 3.5), { maxW: 1100, colors: [COLOR.paper, OIL] });
  }
}

// «…sin usar un solo sensor electrónico ni un actuador motorizado.»
function sNoSensor(t, s0, s1) {
  bg(); dots(0.025);
  const items = [['sensor', 'SENSOR ELECTRÓNICO', at(7, 0.9)], ['ecu', 'ORDENADOR', at(7, 1.6)], ['motor', 'ACTUADOR MOTORIZADO', at(7, 2.6)]];
  items.forEach(([k, name, t0], i) => {
    const cx = 480 + i * 480, cy = 660;
    const a = ease.out(prog(t, s0 + 0.2 + i * 0.15, s0 + 0.8 + i * 0.15));
    icon(k, cx, cy, 95, COLOR.paper, a * (1 - 0.5 * prog(t, t0 + 0.3, t0 + 0.8)));
    label(ctx, name, cx, cy + 190, DIM, a, { size: 24, spacing: 6, weight: 800, align: 'center' });
    strike(cx, cy, 120, prog(t, t0, t0 + 0.45));
  });
  tag(t, 'NI UNO SOLO', M, 200, s0 + 0.1, COLOR.red);
  lines(t, ['Sin sensores ni actuadores'], M, 300, 96, 92, s0 + 0.25, { maxW: 1400 });
}

// «…al menos hasta que la FIA decidió cerrar el grifo.» Una llave de paso que se cierra y corta el flujo.
function sTap(t, s0, s1) {
  bg(); dots(0.025);
  const close = ease.inOut(prog(t, at(10, 1.2), at(10, 2.2)));
  const cy = 720, cx = 960;
  const L = poly([[-40, cy], [cx - 70, cy]]), R = poly([[cx + 70, cy], [W + 40, cy]]);
  ctx.save(); ctx.lineCap = 'butt';
  for (const P of [L, R]) { ctx.strokeStyle = '#25282C'; ctx.lineWidth = 92; trace(ctx, P, 1); ctx.strokeStyle = OIL_D; ctx.lineWidth = 76; trace(ctx, P, 1); }
  ctx.restore();
  flowLine(L, t, { color: '#FFD27A', width: 8, speed: 1 - close * 0.95, amount: 1 - 0.6 * close, dash: [40, 34] });
  flowLine(R, t, { color: '#FFD27A', width: 8, speed: 1, amount: 1 - close, dash: [40, 34] });
  // Cuerpo de la llave y maneta.
  ctx.fillStyle = '#2B2E33'; rr(ctx, cx - 90, cy - 80, 180, 160, 24); ctx.fill(); ctx.strokeStyle = STEEL_L; ctx.lineWidth = 2; ctx.stroke();
  ctx.save(); ctx.translate(cx, cy); ctx.rotate(-close * Math.PI / 2);
  ctx.fillStyle = OIL_D; ctx.fillRect(-12, -60, 24, 120); ctx.restore();
  ctx.fillStyle = '#3A3E44'; ctx.fillRect(cx - 12, cy - 160, 24, 80);
  ctx.save(); ctx.translate(cx, cy - 165); ctx.rotate(-close * Math.PI / 2);
  ctx.fillStyle = COLOR.red; rr(ctx, -16, -16, 260, 32, 16); ctx.fill(); ctx.restore();
  ctx.fillStyle = '#3A3E44'; ctx.beginPath(); ctx.arc(cx, cy - 165, 26, 0, Math.PI * 2); ctx.fill();
  tag(t, 'AL MENOS HASTA QUE…', M, 200, s0 + 0.1);
  lines(t, ['La FIA cerró el grifo'], M, 300, 96, 96, at(10, 0.6), { maxW: 1300 });
}

// «En los primeros años 90, los sistemas activos computerizados permitían variar la dureza, la altura y la actitud
// del coche en milisegundos según la velocidad, el ángulo de giro o la frenada.»
function sActive90(t, s0, s1) {
  bg(); dots(0.025);
  const cx = 960, cy = 690;
  const ea = ease.outExpo(prog(t, s0 + 0.3, s0 + 1.1));
  ctx.save(); ctx.globalAlpha = ea; icon('ecu', cx, cy, 110, COLOR.paper); ctx.restore();
  label(ctx, 'ORDENADOR', cx, cy + 170, DIM, ea, { size: 22, spacing: 6, weight: 800, align: 'center' });
  const outs = [['DUREZA', at(15, 2.0)], ['ALTURA', at(16, 0.2)], ['ACTITUD', at(16, 0.9)]];
  const ins = [['VELOCIDAD', at(16, 3.6)], ['ÁNGULO DE GIRO', at(17, 0.1)], ['FRENADA', at(17, 1.0)]];
  ins.forEach(([n, t0], i) => {
    const y = cy - 170 + i * 170, p = ease.inOut(prog(t, t0, t0 + 0.6));
    arrowPath([[560, y], [cx - 150, lerp(y, cy, 0.6)]], p, COLOR.gas, 4, 14);
    label(ctx, n, 530, y + 8, COLOR.gas, prog(t, t0, t0 + 0.4), { size: 26, spacing: 5, weight: 800, align: 'right' });
  });
  outs.forEach(([n, t0], i) => {
    const y = cy - 170 + i * 170, p = ease.inOut(prog(t, t0, t0 + 0.6));
    arrowPath([[cx + 150, lerp(y, cy, 0.6)], [1300, y]], p, COLOR.yellow, 4, 14);
    label(ctx, n, 1330, y + 8, COLOR.yellow, prog(t, t0 + 0.2, t0 + 0.6), { size: 26, spacing: 5, weight: 800 });
    // Barra que se mueve sin parar: el sistema corrige en milisegundos.
    const v = 0.5 + 0.35 * Math.sin(t * (5 + i * 1.7) + i);
    meter(t, 1330, y + 30, 260, v * prog(t, t0 + 0.3, t0 + 0.9), prog(t, t0 + 0.3, t0 + 0.9), '', COLOR.yellow, { h: 10, valueStr: '' });
  });
  const ms = ease.out(prog(t, at(16, 2.0), at(16, 2.6)));
  label(ctx, 'EN MILISEGUNDOS', cx, cy - 210, COLOR.paper, ms, { size: 24, spacing: 8, weight: 800, align: 'center' });
  tag(t, 'PRIMEROS AÑOS 90', M, 200, s0 + 0.1);
  lines(t, ['Suspensiones activas', 'computerizadas'], M, 300, 92, 88, s0 + 0.25, { maxW: 1000 });
}

// «Era extraordinariamente eficaz, pero disparaba los costes de desarrollo y alejaba los World Rally Cars de la base
// técnica de los coches de serie.»
function sCost(t, s0, s1) {
  bg(); dots(0.025);
  const x = 200, y = 480, w = 720, h = 420;
  const pa = prog(t, at(19, 0.2), at(19, 1.0));
  axes(x, y, w, h, pa, { xl: 'DESARROLLO', yl: 'COSTES' });
  plot(x, y, w, h, (u) => 0.08 + 0.9 * Math.pow(u, 3.2), ease.inOut(prog(t, at(19, 0.8), at(19, 2.6))), COLOR.red, 6);
  // Serie frente a WRC: dos barras que se separan.
  const sep = ease.inOut(prog(t, at(19, 3.0), at(19, 4.6)));
  const bx = 1120, by = 560;
  label(ctx, 'COCHE DE SERIE', bx, by - 20, DIM, prog(t, at(19, 2.8), at(19, 3.3)), { size: 22, spacing: 6, weight: 800 });
  label(ctx, 'WORLD RALLY CAR', bx, by + 180, COLOR.paper, prog(t, at(19, 2.8), at(19, 3.3)), { size: 22, spacing: 6, weight: 800 });
  ctx.save(); ctx.globalAlpha = prog(t, at(19, 2.8), at(19, 3.3));
  ctx.fillStyle = 'rgba(232,233,230,0.5)'; ctx.fillRect(bx, by, 300, 26);
  ctx.fillStyle = COLOR.paper; ctx.fillRect(bx + sep * 260, by + 200, 300, 26);
  ctx.strokeStyle = COLOR.red; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(bx + 300, by + 13); ctx.lineTo(bx + 300, by + 213); ctx.stroke(); ctx.setLineDash([]);
  ctx.restore();
  if (sep > 0.3) dimLine(bx + 300, bx + 300 + sep * 260, by + 290, prog(t, at(19, 4.0), at(19, 4.6)), COLOR.red, 'SE ALEJABA');
  const swap = prog(t, at(19, -0.2), at(19, 0.2));
  ctx.save(); ctx.globalAlpha = 1 - swap; tag(t, 'ERA', M, 200, s0 + 0.1); lines(t, ['Extraordinariamente eficaz'], M, 300, 96, 92, at(18, 0), { maxW: 1500 }); ctx.restore();
  if (swap > 0) { tag(t, 'PERO', M, 200, at(19, 0)); lines(t, ['Disparaba los costes'], M, 300, 96, 92, at(19, 0.1), { maxW: 1400, colors: [COLOR.paper] }); }
}

// «…el compromiso inevitable entre confort/absorción de baches y control del balanceo y el cabeceo.»
function sDilemma(t, s0, s1) {
  bg(); dots(0.025);
  const cx = 960, cy = 700;
  const ap = ease.outExpo(prog(t, s0 + 0.3, s0 + 1.2));
  // Balanza: el fiel se inclina de un lado a otro; nunca se llenan los dos platos a la vez.
  const tilt = 0.16 * Math.sin((t - s0) * 0.9) * ease.out(prog(t, at(22, 0.5), at(22, 1.5)));
  ctx.save(); ctx.globalAlpha = ap;
  ctx.fillStyle = '#2B2E33'; ctx.beginPath(); ctx.moveTo(cx - 60, cy + 180); ctx.lineTo(cx + 60, cy + 180); ctx.lineTo(cx, cy); ctx.closePath(); ctx.fill();
  ctx.translate(cx, cy); ctx.rotate(tilt);
  ctx.fillStyle = COLOR.paper; ctx.fillRect(-520, -6, 1040, 12);
  for (const sd of [-1, 1]) { ctx.fillStyle = sd < 0 ? COLOR.gas : COLOR.yellow; ctx.beginPath(); ctx.arc(sd * 520, 0, 16, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
  const lp = prog(t, at(22, 1.0), at(22, 1.6)), rp = prog(t, at(22, 3.0), at(22, 3.6));
  const ly = cy - 520 * Math.sin(tilt), ry = cy + 520 * Math.sin(tilt);
  label(ctx, 'CONFORT', cx - 520, ly - 90, COLOR.gas, lp, { size: 34, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'ABSORCIÓN DE BACHES', cx - 520, ly - 48, DIM, lp, { size: 22, spacing: 6, weight: 700, align: 'center' });
  label(ctx, 'CONTROL', cx + 520, ry - 90, COLOR.yellow, rp, { size: 34, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'DE BALANCEO Y CABECEO', cx + 520, ry - 48, DIM, rp, { size: 22, spacing: 6, weight: 700, align: 'center' });
  tag(t, 'LOS INGENIEROS SE ENCONTRARON CON', M, 200, s0 + 0.1);
  lines(t, ['Un dilema clásico'], M, 300, 96, 96, at(21, 0.6), { maxW: 1300 });
}

// Carretera rota que avanza: altura del suelo (mm) en la posición x del coche.
const ROAD = (x, t, amp = 1) => amp * (150 * Math.max(0, Math.sin((x + t * 2600) / 520)) ** 6 + 60 * Math.sin((x + t * 2600) / 210 + 1.3) ** 8);
function drawRoad(o, t, amp, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.beginPath();
  for (let X = -40; X <= W + 40; X += 8) { const x = (X - o.cx) / o.s; const y = tY(o, ROAD(x, t, amp)); X === -40 ? ctx.moveTo(X, y) : ctx.lineTo(X, y); }
  ctx.lineTo(W + 40, H); ctx.lineTo(-40, H); ctx.closePath();
  ctx.fillStyle = '#16181C'; ctx.fill(); ctx.strokeStyle = 'rgba(232,233,230,0.6)'; ctx.lineWidth = 2.5; ctx.stroke();
  ctx.restore();
}
function contactMark(o, x, ok, p) {
  if (p <= 0) return;
  const X = tX(o, x), Y = o.gy + 34;
  ctx.save(); ctx.globalAlpha *= p; ctx.fillStyle = ok ? COLOR.yellow : COLOR.red;
  rr(ctx, X - 46, Y - 5, 92, 10, 5); ctx.fill(); ctx.restore();
}

// «Si pones muelles y amortiguadores muy duros… pierdes tracción y comodidad en baches rotos.»
function sStiff(t, s0, s1) {
  bg(); dots(0.02);
  const o = camAt(1300, 0, 960, 900, 0.34);
  const amp = ease.inOut(prog(t, at(24, -0.6), at(24, 0.4)));
  drawRoad(o, t, amp);
  // Rígido: la carrocería sigue el punto más alto bajo cada eje y la otra rueda queda en el aire.
  const hr = ROAD(0, t, amp), hf = ROAD(WB, t, amp), lift = Math.max(hr, hf);
  const dy = [lift - hr, lift - hf];
  ctx.save(); ctx.translate(0, -lift * o.s);
  drawXsara(t, o, { mode: 'solid', rot: t * 9, shadow: 0 });
  ctx.restore();
  contactMark(o, 0, dy[0] < 8, 1); contactMark(o, WB, dy[1] < 8, 1);
  label(ctx, 'CONTACTO CON EL SUELO', 960, 1010, DIM, prog(t, at(24, 0.2), at(24, 0.8)), { size: 22, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'MUELLES Y AMORTIGUADORES MUY DUROS', M, 200, s0 + 0.1);
  lines(t, ['No se inclina,', 'pero pierde tracción'], M, 300, 92, 88, at(23, 0.6), { maxW: 1100, colors: [COLOR.paper, COLOR.red] });
}

// «Si los haces blandos para copiar el terreno en tierra, el coche balancea y cabecea en exceso.»
function sSoft(t, s0, s1) {
  bg(); dots(0.02);
  const o = camAt(1300, 0, 960, 900, 0.34);
  drawRoad(o, t, 1);
  const hr = ROAD(0, t), hf = ROAD(WB, t);
  // Blando: las ruedas copian el suelo y la carrocería cabecea con retraso y demasiado.
  const pit = (0.05 * Math.sin(t * 2.4) + 0.025 * Math.sin(t * 3.7 + 1)) * ease.out(prog(t, at(26, -0.4), at(26, 0.6)));
  ctx.save();
  drawXsara(t, o, { mode: 'solid', rot: t * 9, shadow: 0, wdy: [hr, hf], pitch: pit, bdy: (hr + hf) / 2 - 30 });
  ctx.restore();
  contactMark(o, 0, true, 1); contactMark(o, WB, true, 1);
  // Indicador de cabeceo.
  const gx = 1640, gy = 560, ga = prog(t, at(26, 0), at(26, 0.6));
  if (ga > 0) {
    ctx.save(); ctx.globalAlpha = ga; ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(gx - 120, gy); ctx.lineTo(gx + 120, gy); ctx.stroke();
    ctx.translate(gx, gy); ctx.rotate(-pit * 3); ctx.strokeStyle = COLOR.red; ctx.lineWidth = 5; ctx.beginPath(); ctx.moveTo(-120, 0); ctx.lineTo(120, 0); ctx.stroke(); ctx.restore();
    label(ctx, 'CABECEO', gx, gy + 60, COLOR.red, ga, { size: 22, spacing: 6, weight: 800, align: 'center' });
  }
  tag(t, 'BLANDOS PARA COPIAR EL TERRENO', M, 200, s0 + 0.1);
  lines(t, ['Balancea y cabecea', 'en exceso'], M, 300, 92, 88, at(26, -0.2), { maxW: 1100, colors: [COLOR.paper, COLOR.red] });
}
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
// ---------------------------------------------------------------------------
// Montaje: [inicio, escena, transición de entrada]. Cada plano entra con la frase que lo motiva.
const SHOTS = [
  [0, sIdent],
  [brk(1), kClip({ seg: 'salida', from: 0.0, speed: 0.72, tag: 'EN EL MUNDIAL DE RALLYS', title: ['Electrónica y suspensión', 'activa, prohibidas'], tt: at(2, 0.3), size: 100 }), 'dissolve'],
  [cut(3), sFluid, 'wipe'],
  [cut(5), sXsaraReveal, 'cube'],
  [cut(7), sNoSensor, 'slices'],
  [cut(8), kPhoto3({ img: 'xsaraLoeb', tag: 'SIN ORDENADORES QUE MOVIERAN LOS AMORTIGUADORES', title: ['Respetando la letra', 'de la normativa'], tt: at(9, 1.4), size: 104, fy: 0.5 }), 'whip'],
  [cut(10), sTap, 'cubeV'],
  [cut(11), kPhoto3({ img: 'amortiguador', tag: 'HOY VAMOS A DESMONTAR', title: ['La suspensión «activa»', 'mecánica'], tt: at(11, 1.6), size: 104, fy: 0.45 }), 'wipe'],
  [brk(12), kClip({ seg: 'paddock', from: 0.0, tag: 'PARA ENTENDERLO', title: ['Por qué la FIA prohibió', 'las suspensiones activas'], tt: at(13, 0.4), size: 96 }), 'dissolve'],
  [cut(14), sActive90, 'cube'],
  [cut(18), sCost, 'slices'],
  [cut(20), kPhoto3({ img: 'celica90', tag: 'SUSPENSIONES ACTIVAS ELECTRÓNICAS', title: ['La FIA cerró la puerta'], tt: at(20, 0.8), size: 110, fy: 0.45 }), 'whip'],
  [cut(21), sDilemma, 'wipe'],
  [cut(23), sStiff, 'cubeV'],
  [cut(25), sSoft, 'wipe'],
  [brk(27), kClip({ seg: 'curso', from: 0.0, tag: 'LOS INGENIEROS FRANCESES', title: ['Una arquitectura hidráulica', 'pasiva e interconectada'], tt: at(27, 0.6), size: 96 }), 'dissolve'],
  [cut(28), kPhoto3({ img: 'esquemaHidraulico', tag: 'HEREDERA DE UNA LARGA TRADICIÓN', title: ['Adaptada a las exigencias', 'extremas del rally'], tt: at(29, 0.0), size: 96, dark: 0.2 }), 'whip'],
  [cut(30), sNetwork, 'fly'],
  [cut(32), sIncompress, 'cube'],
  [cut(35), sGasSpring, 'slices'],
  [cut(37), sAccumulator, 'cubeV'],
  [cut(40), sValve, 'wipe'],
  [cut(42), sFreq, 'cube'],
  [cut(44), sMagic, 'slices'],
  [brk(47), kClip({ seg: 'frenada', from: 0.0, tag: 'EN LA PRÁCTICA', title: ['En una frenada intensa'], tt: at(47, 0.1), size: 104 }), 'dissolve'],
  [cut(48), sBrake, 'cube'],
  [cut(51), sCorner, 'wipe'],
  [brk(53), kClip({ seg: 'tramo', from: 0.0, tag: 'CUANDO EL COCHE ATACA', title: ['Un tramo roto'], tt: at(53, 0.6), size: 110 }), 'dissolve'],
  [cut(54), sRough, 'cubeV'],
  [cut(57), kPhoto3({ img: 'xsaraDerrape', tag: 'COMO TANTAS INNOVACIONES BRILLANTES', title: ['Al límite del reglamento'], tt: at(58, 1.0), size: 104, fy: 0.5 }), 'whip'],
  [cut(59), sPaper, 'slices'],
  [cut(63), sLupa, 'cube'],
  [cut(66), sRules, 'wipe'],
  [brk(68), kClip({ seg: 'loeb', from: 0.0, speed: 0.85, tag: 'EL CITROËN XSARA WRC DEMOSTRÓ', title: ['La suspensión, el vínculo', 'entre motor y neumático'], tt: at(68, 1.0), size: 96 }), 'dissolve'],
  [cut(69), sLink, 'cube'],
  [cut(72), kPhoto3({ img: 'xsaraVuelo', tag: 'VÁLVULAS PASIVAS Y NITRÓGENO', title: ['Puramente mecánica', 'y física de fluidos'], tt: at(72, 2.0), size: 104, fy: 0.45 }), 'whip'],
  [cut(73), sOutroCar, 'dissolve'],
  [cut(75), kClip({ seg: 'final', from: 0.0, tag: 'EN EL MUNDIAL DE RALLYS', title: ['Soluciones silenciosas', 'bajo el chasis'], tt: at(77, 0.2), size: 100 }), 'dissolve'],
  [cut(78), sChannel, 'dissolve'],
];
export const CLIP_USE = SHOTS.map(([s0, fn], i) => fn.seg ? [s0 - 0.4, (SHOTS[i + 1]?.[0] ?? DURATION) + 0.4, fn.seg, s0, SHOTS[i + 1]?.[0] ?? DURATION, fn.from, fn.speed] : null).filter(Boolean);
// ---------------------------------------------------------------------------
// Montaje.

function toLayer(name, fn) {
  const L = layers[name];
  const prev = ctx;
  ctx = L.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  fn();
  ctx = prev;
  return L;
}

function whip(t, t0, A_, B_, vertical = false) {
  const p = prog(t, t0 - 0.12, t0 + 0.12);
  const e = ease.inOutExpo(p);
  const a = toLayer('a', A_), b = toLayer('b', B_);
  const v = Math.sin(Math.PI * p) * 420;
  const S = vertical ? H : W;
  ctx.save();
  if (vertical) {
    ctx.translate(0, -S * e); smear(ctx, a, 0, v, 24); ctx.translate(0, S); smear(ctx, b, 0, v, 24);
  } else {
    ctx.translate(-S * e, 0); smear(ctx, a, v, 0, 24); ctx.translate(S, 0); smear(ctx, b, v, 0, 24);
  }
  ctx.restore();
}

function slices(t, t0, A_, B_) {
  B_();
  const a = toLayer('a', A_);
  const n = 6, w = W / n;
  for (let i = 0; i < n; i++) {
    const p = ease.inExpo(prog(t, t0 + i * 0.03, t0 + i * 0.03 + 0.34));
    if (p >= 1) continue;
    ctx.save();
    ctx.beginPath();
    ctx.rect(i * w, 0, w + 1, H);
    ctx.clip();
    ctx.drawImage(a, 0, -H * 1.05 * p);
    ctx.restore();
  }
}

function dissolve(t, t0, dur, A_, B_) {
  A_();
  const b = toLayer('b', B_);
  ctx.save();
  ctx.globalAlpha = ease.inOut(prog(t, t0, t0 + dur));
  ctx.drawImage(b, 0, 0);
  ctx.restore();
}

const WIN = { whip: [0.12, 0.12], whipV: [0.12, 0.12], wipe: [0.25, 0.25], slices: [0.2, 0.2], dissolve: [0.35, 0.35], cube: [0.22, 0.22], cubeR: [0.22, 0.22], cubeV: [0.22, 0.22], fly: [0.2, 0.2] };

function shotAt(k, t) {
  const [s0, fn] = SHOTS[k];
  const s1 = SHOTS[k + 1]?.[0] ?? DURATION;
  return () => fn(t, s0, s1);
}

function compose(t) {
  let i = 0;
  while (i < SHOTS.length - 1 && t >= SHOTS[i + 1][0]) i++;
  for (const k of [i, i + 1]) {
    if (k <= 0 || k >= SHOTS.length) continue;
    const t0 = SHOTS[k][0];
    const type = SHOTS[k][2] ?? 'cut';
    if (type === 'cut') continue;
    const [b0, b1] = WIN[type];
    if (t >= t0 - b0 && t < t0 + b1) {
      const prev = shotAt(k - 1, t), next = shotAt(k, t);
      if (type === 'whip') return whip(t, t0, prev, next);
      if (type === 'whipV') return whip(t, t0, prev, next, true);
      if (type === 'wipe') return stripeWipe(ctx, prog(t, t0 - b0, t0 + b1), prev, next);
      if (type === 'slices') return slices(t, t0 - b0, prev, next);
      if (type === 'dissolve') return dissolve(t, t0 - b0, b0 + b1, prev, next);
      if (type === 'cube') return cube(t, t0, prev, next, false, 1);
      if (type === 'cubeR') return cube(t, t0, prev, next, false, -1);
      if (type === 'cubeV') return cube(t, t0, prev, next, true, 1);
      if (type === 'fly') return fly(t, t0, prev, next);
    }
  }
  return shotAt(i, t)();
}


// ---------------------------------------------------------------------------
// Golpes de cámara: solo en los momentos en que rompe la música.
// Golpes de cámara suaves solo en los cambios de época.
const SEC = Object.fromEntries(SECTIONS.map((x) => [x.name, x.start]));
export const HITS = [brk(12), cut(20), brk(27), cut(32), cut(40), brk(47), cut(57), brk(68)];
const SHAKES = [];

export function seek(main, t) {
  ctx = main.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.imageSmoothingQuality = 'high';
  ctx.globalAlpha = 1;
  ctx.fillStyle = COLOR.ink;
  ctx.fillRect(0, 0, W, H);
  const z = 1 + punch(t, HITS, 0.015, 6.5);
  let sx = 0, sy = 0;
  for (const h of SHAKES) {
    if (t >= h && t < h + 0.7) {
      const k = Math.exp(-(t - h) * 8) * 12;
      sx += noise1((t - h) * 40 + h) * k;
      sy += noise1((t - h) * 40 + h + 77) * k;
    }
  }
  ctx.save();
  ctx.translate(W / 2 + sx, H / 2 + sy);
  ctx.scale(z, z);
  ctx.translate(-W / 2, -H / 2);
  compose(t);
  ctx.restore();
  const fout = ease.inOut(prog(t, DURATION - 0.8, DURATION));
  if (fout > 0) {
    ctx.fillStyle = `rgba(11,12,14,${fout})`;
    ctx.fillRect(0, 0, W, H);
  }
  // Sin grano de película sobre el fotograma final: en el negro de marca (#0B0C0E) el grano en
  // modo overlay solo mueve ±1 nivel de código, el x264 a CRF 26 lo convierte en parches de
  // 8×8/16×16 px más oscuros (bien visibles en los planos de tipografía sobre fondo liso) y
  // YouTube lo empeora al recodificar. Con el fondo liso el codificador lo deja limpio.
}

export function init(assets) {
  A = assets;
  A.clips = A.clips ?? {};
  for (const k of ['type', 'a', 'b', 'p']) layers[k] = makeCanvas();
  layers.gray = {};
}

export const SHOT_STARTS = SHOTS.map((s) => s[0]);
export const SHOT_TRANS = SHOTS.map((s) => [s[0], s[2] ?? 'cut']);
