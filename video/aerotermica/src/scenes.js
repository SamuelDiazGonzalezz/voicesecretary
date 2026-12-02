// Escenas del documental sobre la evolución de los neumáticos en el rally. Todo depende solo de `t`.
import { W, H, V, cut, DURATION, CLIP_FPS, SECTIONS } from './timeline.js';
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
  if (o.tag) tag(t, o.tag, x, y0 - size - 34, o.tagT ?? s0 + 0.1, o.tagColor ?? COLOR.yellow, { align: o.align ?? 'left' });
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
export const CLIP_N = { cos: 156, p306: 165, sierra: 150, puma: 135, skoda: 180, noche: 126, bmw: 180 };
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

// ---------------------------------------------------------------------------
// Componentes del documental aerotérmico. Interiores del coche en milímetros (mismo sistema que car.js).

const HOTC = COLOR.fire, COLD = COLOR.blue;
const CARBON = '#2B2E33';

// Caja redondeada en mm.
function mmBox(o, x0, y0, x1, y1, { fill = COLOR.ink2, stroke = COLOR.line, r = 30, lw = 2.5, hatchA = 0.1, alpha = 1 } = {}) {
  const c = ctx, { X, Y } = carT(o);
  if (alpha <= 0) return;
  c.save(); c.globalAlpha *= alpha;
  const shape = () => { c.beginPath(); c.roundRect(X(x0), Y(y1), (x1 - x0) * o.s, (y1 - y0) * o.s, r * o.s); };
  shape(); c.fillStyle = fill; c.fill();
  if (hatchA > 0) hatch(c, shape, 14, hatchA);
  shape(); c.strokeStyle = stroke; c.lineWidth = lw; c.stroke();
  c.restore();
}
// Rótulo anclado a un punto en mm.
function mmPin(t, o, x, y, dx, dy, str, t0, color = COLOR.paper) {
  const { X, Y } = carT(o);
  pin(t, X(x), Y(y), X(x) + dx, Y(y) + dy, str, t0, color);
}

// Radiador: panal de tubos planos y aletas, girado `ang` (rad) desde la vertical; la parte alta se tumba hacia atrás.
// pivot: borde inferior (mm). heat: temperatura del refrigerante (0 frío, 1 caliente). hole: perforación (0..1).
function radiatorGeom(pivot, L, th, ang) {
  const u = [-Math.sin(ang), Math.cos(ang)], n = [Math.cos(ang), Math.sin(ang)];
  const P = (a, b) => [pivot[0] + u[0] * a + n[0] * b, pivot[1] + u[1] * a + n[1] * b];
  return { u, n, P, L, th };
}
function drawCoreMM(t, o, { pivot, L = 480, th = 60, ang = 0, heat = 0.6, hole = 0, appear = 1, flow = 0, tubes = 14, color = null } = {}) {
  if (appear <= 0) return;
  const c = ctx, { X, Y } = carT(o);
  const G = radiatorGeom(pivot, L, th, ang);
  const S = (a, b) => { const p = G.P(a, b); return [X(p[0]), Y(p[1])]; };
  c.save(); c.globalAlpha *= appear;
  const quadP = (a0, a1, b0, b1) => { c.beginPath(); c.moveTo(...S(a0, b0)); c.lineTo(...S(a1, b0)); c.lineTo(...S(a1, b1)); c.lineTo(...S(a0, b1)); c.closePath(); };
  // Depósitos (cajas de agua) arriba y abajo.
  quadP(-36, 0, -8, th + 8); c.fillStyle = '#3A3D42'; c.fill();
  quadP(L, L + 36, -8, th + 8); c.fillStyle = '#3A3D42'; c.fill();
  // Núcleo: aletas (fondo) y tubos.
  quadP(0, L, 0, th); c.fillStyle = color ?? '#55595F'; c.fill();
  for (let k = 0; k < tubes; k++) {
    const a = (k + 0.5) / tubes * L;
    const local = clamp(heat * (1 - 0.55 * flow * (1 - k / tubes)));
    quadP(a - L / tubes * 0.18, a + L / tubes * 0.18, 0, th);
    c.fillStyle = heatCol(0.18 + 0.7 * local, 1); c.fill();
  }
  // Aletas onduladas entre tubos.
  c.strokeStyle = 'rgba(232,233,230,0.35)'; c.lineWidth = Math.max(1, 1.2 * o.s / 0.4);
  for (let k = 0; k < tubes; k++) {
    const a0 = k / tubes * L + L / tubes * 0.2, a1 = (k + 1) / tubes * L - L / tubes * 0.2;
    c.beginPath();
    for (let j = 0; j <= 10; j++) { const b = th * j / 10; const a = lerp(a0, a1, j % 2); const p = S(a, b); j ? c.lineTo(...p) : c.moveTo(...p); }
    c.stroke();
  }
  quadP(-36, L + 36, -8, th + 8); c.strokeStyle = COLOR.line; c.lineWidth = 2.5; c.stroke();
  // Perforación: agujero desgarrado y fuga de refrigerante.
  if (hole > 0) {
    const [hx, hy] = S(L * 0.62, th / 2);
    const R = rng(9);
    c.beginPath();
    for (let k = 0; k <= 12; k++) { const a = k / 12 * Math.PI * 2; const r = (16 + R() * 12) * o.s / 0.6 * ease.outExpo(clamp(hole * 3)); k ? c.lineTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r) : c.moveTo(hx + Math.cos(a) * r, hy + Math.sin(a) * r); }
    c.closePath(); c.fillStyle = '#060708'; c.fill(); c.strokeStyle = COLOR.red; c.lineWidth = 3; c.stroke();
  }
  c.restore();
  return G;
}
// Fuga de refrigerante: gotas que caen desde (x, y) en pantalla.
function drips(t, t0, x, y, k = 1, seed = 4, color = COLOR.blue) {
  if (t < t0 || k <= 0) return;
  const R = rng(seed);
  ctx.save(); ctx.fillStyle = color;
  for (let i = 0; i < 26; i++) {
    const ph = R(), sp = 0.6 + R() * 0.6, dx = (R() - 0.5) * 50;
    const u = ((t - t0) * sp + ph) % 1;
    if (t - t0 < ph / sp) continue;
    ctx.globalAlpha = k * (1 - u) * 0.9;
    ctx.beginPath(); ctx.ellipse(x + dx * u + (R() - 0.5) * 8, y + u * u * 240, 4, 7, 0, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}
// Piedra con forma irregular (con semilla).
function drawStone(x, y, r, rot = 0, seed = 2, col = '#8C8578') {
  const R = rng(seed), c = ctx;
  c.save(); c.translate(x, y); c.rotate(rot);
  c.beginPath();
  for (let k = 0; k < 9; k++) { const a = k / 9 * Math.PI * 2; const rr_ = r * (0.72 + R() * 0.4); k ? c.lineTo(Math.cos(a) * rr_, Math.sin(a) * rr_) : c.moveTo(Math.cos(a) * rr_, Math.sin(a) * rr_); }
  c.closePath(); c.fillStyle = col; c.fill(); c.strokeStyle = 'rgba(11,12,14,0.6)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.12)'; c.beginPath(); c.arc(-r * 0.25, -r * 0.25, r * 0.3, 0, Math.PI * 2); c.fill();
  c.restore();
}

// Interior del coche en rayos X. f: qué piezas y con qué opacidad. hl: pieza resaltada.
const PARTS = {
  engine: [700, 300, 1380, 740], head: [760, 740, 1330, 820], gearbox: [380, 250, 690, 520],
  hybrid: [-1880, 520, -1450, 870], inverter: [-1430, 560, -1200, 720], diff: [XR, WR, 120],
  seat: [[-120, 300], [420, 300], [440, 360], [40, 380], [-40, 950], [-120, 960], [-170, 560]],
};
function drawInternals(t, o, f = {}) {
  const c = ctx, { X, Y } = carT(o);
  const A = (k) => f[k] ?? 0;
  const hl = (k) => (f.hl === k ? COLOR.yellow : COLOR.line);
  // Habitáculo: asiento y jaula.
  if (A('cabin') > 0) {
    c.save(); c.globalAlpha *= A('cabin');
    strokeMM(c, o, [[860, 240], [700, 900], [180, 1240], [-1080, 1240], [-1300, 240]], 5 * o.s / 0.4, 'rgba(232,233,230,0.22)');
    fillMM(c, o, PARTS.seat, 'rgba(232,233,230,0.08)'); strokeMM(c, o, PARTS.seat, 2, 'rgba(232,233,230,0.4)', true);
    c.restore();
  }
  if (A('engine') > 0) {
    mmBox(o, ...PARTS.engine, { alpha: A('engine'), stroke: hl('engine'), fill: f.engineHot ? heatCol(0.2 + 0.5 * f.engineHot) : COLOR.ink2 });
    mmBox(o, ...PARTS.head, { alpha: A('engine'), stroke: hl('engine'), r: 20 });
    // Turbo y colector.
    c.save(); c.globalAlpha *= A('engine');
    c.beginPath(); c.arc(X(560), Y(600), 70 * o.s, 0, Math.PI * 2); c.fillStyle = '#3A3D42'; c.fill(); c.strokeStyle = hl('engine'); c.lineWidth = 2.5; c.stroke();
    c.restore();
  }
  if (A('gearbox') > 0) mmBox(o, ...PARTS.gearbox, { alpha: A('gearbox'), stroke: hl('gearbox'), r: 40 });
  if (A('hybrid') > 0) {
    const [x0, y0, x1, y1] = PARTS.hybrid;
    mmBox(o, x0, y0, x1, y1, { alpha: A('hybrid'), stroke: hl('hybrid'), fill: f.hybridHeat != null ? heatCol(0.15 + 0.7 * f.hybridHeat) : '#1E2A33', hatchA: 0.06 });
    // Celdas.
    c.save(); c.globalAlpha *= A('hybrid') * 0.6; c.strokeStyle = 'rgba(232,233,230,0.35)'; c.lineWidth = 1.5;
    for (let i = 1; i < 6; i++) { c.beginPath(); c.moveTo(X(lerp(x0, x1, i / 6)), Y(y0 + 30)); c.lineTo(X(lerp(x0, x1, i / 6)), Y(y1 - 30)); c.stroke(); }
    c.restore();
  }
  if (A('inverter') > 0) mmBox(o, ...PARTS.inverter, { alpha: A('inverter'), stroke: hl('inverter'), r: 18, fill: f.invHeat != null ? heatCol(0.15 + 0.7 * f.invHeat) : COLOR.ink2 });
  if (A('diff') > 0) {
    const [x, y, r] = PARTS.diff;
    c.save(); c.globalAlpha *= A('diff');
    c.beginPath(); c.arc(X(x), Y(y), r * o.s, 0, Math.PI * 2); c.fillStyle = f.diffHeat != null ? heatCol(0.15 + 0.75 * f.diffHeat) : '#3A3D42'; c.fill();
    c.strokeStyle = hl('diff'); c.lineWidth = 3; c.stroke();
    for (let k = 0; k < 12; k++) { const a = k / 12 * Math.PI * 2 + (o.wheelRot ?? 0); c.beginPath(); c.moveTo(X(x) + Math.cos(a) * r * o.s * 0.7, Y(y) + Math.sin(a) * r * o.s * 0.7); c.lineTo(X(x) + Math.cos(a) * r * o.s, Y(y) + Math.sin(a) * r * o.s); c.stroke(); }
    c.restore();
  }
}

// Conducto (tubo grueso con trama de carbono) a lo largo de una polilínea en mm.
function drawDuct(t, o, pts, { width = 90, p = 1, appear = 1, flow = 0, flowColor = COLD, hot = null, speed = 1 } = {}) {
  if (appear <= 0 || p <= 0) return;
  const c = ctx, { X, Y } = carT(o);
  const P = poly(pts.map(([x, y]) => [X(x), Y(y)]));
  c.save(); c.globalAlpha *= appear; c.lineCap = 'round'; c.lineJoin = 'round';
  c.strokeStyle = 'rgba(232,233,230,0.55)'; c.lineWidth = width * o.s + 5; trace(c, P, p);
  c.strokeStyle = CARBON; c.lineWidth = width * o.s; trace(c, P, p);
  c.strokeStyle = 'rgba(232,233,230,0.08)'; c.lineWidth = width * o.s; c.setLineDash([6, 6]); trace(c, P, p); c.setLineDash([]);
  c.restore();
  if (flow > 0) {
    const n = Math.max(2, Math.round(P.pts.length * p));
    c.save(); c.globalAlpha *= appear * flow; c.lineCap = 'round';
    const g = hot ? c.createLinearGradient(P.pts[0][0], P.pts[0][1], P.pts.at(-1)[0], P.pts.at(-1)[1]) : null;
    if (g) { g.addColorStop(0, flowColor); g.addColorStop(1, hot); }
    c.strokeStyle = g ?? flowColor; c.lineWidth = Math.max(3, width * o.s * 0.32); c.setLineDash([14, 18]); c.lineDashOffset = -t * 200 * speed;
    c.beginPath(); c.moveTo(...P.pts[0]); for (let i = 1; i < n; i++) c.lineTo(...P.pts[i]); c.stroke();
    c.restore();
  }
}
// Densifica una polilínea en mm con curvas suaves.
const smoothMM = (pts, steps = 10) => catmull(pts, false, steps);

// Flecha de flujo en mm: trazo con guiones que avanzan y punta.
function flowMM(t, o, pts, { color = COLD, width = 8, p = 1, speed = 1, appear = 1, head = true, dash = [20, 18] } = {}) {
  if (appear <= 0 || p <= 0) return;
  const { X, Y } = carT(o);
  const P = poly(smoothMM(pts).map(([x, y]) => [X(x), Y(y)]));
  const c = ctx;
  c.save(); c.globalAlpha *= appear; c.strokeStyle = color; c.lineWidth = width; c.lineCap = 'round'; c.lineJoin = 'round';
  c.setLineDash(dash); c.lineDashOffset = -t * 220 * speed; trace(c, P, p); c.restore();
  if (head && p > 0.05) { const [hx, hy, a] = pointAt(P, p); c.save(); c.globalAlpha *= appear; arrowHead(hx, hy, a, width * 2.6, color); c.restore(); }
}

// ---------------------------------------------------------------------------
// Termómetro vertical con umbral.
function thermo(t, x, y, h, v, appear, name, { thr = 0.8, color = null, valueStr = null, w = 46 } = {}) {
  if (appear <= 0) return;
  const c = ctx;
  c.save(); c.globalAlpha *= appear;
  rr(c, x - w / 2, y - h, w, h, w / 2); c.fillStyle = 'rgba(232,233,230,0.1)'; c.fill(); c.strokeStyle = 'rgba(232,233,230,0.5)'; c.lineWidth = 2; c.stroke();
  const vh = h * clamp(v);
  c.save(); rr(c, x - w / 2, y - h, w, h, w / 2); c.clip();
  c.fillStyle = color ?? heatCol(0.25 + 0.7 * clamp(v)); c.fillRect(x - w / 2, y - vh, w, vh); c.restore();
  // Umbral.
  c.strokeStyle = COLOR.red; c.lineWidth = 3; c.setLineDash([8, 6]);
  c.beginPath(); c.moveTo(x - w / 2 - 22, y - h * thr); c.lineTo(x + w / 2 + 22, y - h * thr); c.stroke();
  c.restore();
  label(ctx, name, x, y + 52, DIM, appear, { size: 22, spacing: 6, weight: 700, align: 'center' });
  if (valueStr) label(ctx, valueStr, x, y - h - 26, v > thr ? COLOR.red : COLOR.paper, appear, { size: 30, spacing: 2, weight: 800, align: 'center' });
}

// Ondas de calor que suben (bruma térmica) entre x0 y x1 desde y.
function heatHaze(t, x0, x1, y, h, k = 1, seed = 3) {
  if (k <= 0) return;
  const R = rng(seed), c = ctx;
  c.save(); c.lineCap = 'round';
  for (let i = 0; i < 9; i++) {
    const x = lerp(x0, x1, (i + 0.5) / 9) + (R() - 0.5) * 30;
    const ph = R() * 10, sp = 0.5 + R() * 0.4;
    const u = (t * sp + ph) % 1;
    c.globalAlpha = k * Math.sin(Math.PI * u) * 0.75;
    c.strokeStyle = i % 3 === 0 ? COLOR.red : HOTC; c.lineWidth = 4;
    c.beginPath();
    for (let j = 0; j <= 24; j++) { const yy = y - u * h * 0.5 - j / 24 * h * 0.5; const xx = x + Math.sin(j * 0.6 + t * 4 + ph) * 12 * (j / 24); j ? c.lineTo(xx, yy) : c.moveTo(xx, yy); }
    c.stroke();
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Tubo de Venturi con manómetros: la presión cae en la garganta, la velocidad sube.
function drawVenturi(t, { cx, cy, w = 1100, h = 300, throat = 0.42, appear = 1, flow = 1, gauges = 1 } = {}) {
  if (appear <= 0) return;
  const c = ctx;
  const half = (u) => { const g = Math.exp(-Math.pow((u - 0.5) / 0.16, 2)); return h / 2 * (1 - (1 - throat) * g); };
  c.save(); c.globalAlpha *= appear;
  // Paredes.
  for (const sgn of [-1, 1]) {
    c.beginPath();
    for (let i = 0; i <= 80; i++) { const u = i / 80; const x = cx - w / 2 + u * w, y = cy + sgn * half(u); i ? c.lineTo(x, y) : c.moveTo(x, y); }
    c.lineTo(cx + w / 2, cy + sgn * (h / 2 + 60)); c.lineTo(cx - w / 2, cy + sgn * (h / 2 + 60)); c.closePath();
    c.fillStyle = COLOR.ink2; c.fill(); hatch(c, () => { c.beginPath(); for (let i = 0; i <= 80; i++) { const u = i / 80; const x = cx - w / 2 + u * w, y = cy + sgn * half(u); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.lineTo(cx + w / 2, cy + sgn * (h / 2 + 60)); c.lineTo(cx - w / 2, cy + sgn * (h / 2 + 60)); c.closePath(); }, 14, 0.14);
    c.strokeStyle = COLOR.line; c.lineWidth = 3;
    c.beginPath(); for (let i = 0; i <= 80; i++) { const u = i / 80; const x = cx - w / 2 + u * w, y = cy + sgn * half(u); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke();
  }
  // Líneas de corriente: más juntas (y más rápidas) en la garganta.
  for (let k = -2; k <= 2; k++) {
    const f = k / 2.6;
    c.save(); c.globalAlpha *= flow; c.strokeStyle = COLD; c.lineWidth = 3; c.setLineDash([22, 20]);
    c.beginPath();
    for (let i = 0; i <= 80; i++) { const u = i / 80; const x = cx - w / 2 + u * w, y = cy + f * half(u) * 0.92; i ? c.lineTo(x, y) : c.moveTo(x, y); }
    // Avance proporcional a la velocidad local: se aproxima con un desfase en función del tiempo.
    c.lineDashOffset = -t * 260; c.stroke(); c.restore();
  }
  // Partículas que aceleran en la garganta (velocidad ∝ 1/sección).
  const R = rng(12);
  for (let i = 0; i < 18; i++) {
    const lane = (R() - 0.5) * 1.6, ph = R();
    // Tiempo de tránsito integrado: u avanza más deprisa donde la sección es menor.
    let u = ((t * 0.32 + ph) % 1);
    const warp = (uu) => uu + 0.08 * Math.sin((uu - 0.5) * Math.PI * 2) * -1;
    u = clamp(warp(u));
    const x = cx - w / 2 + u * w, y = cy + lane * half(u) * 0.5;
    const sp = (h / 2) / half(u);
    c.save(); c.globalAlpha *= flow * 0.9; c.strokeStyle = COLD; c.lineWidth = 4; c.lineCap = 'round';
    c.beginPath(); c.moveTo(x - 14 * sp * sp, y); c.lineTo(x, y); c.stroke(); c.restore();
  }
  c.restore();
  // Manómetros: tubos en U con la columna según la presión local.
  if (gauges > 0) {
    [[0.15, 0.8], [0.5, 0.25], [0.85, 0.72]].forEach(([u, pr], i) => {
      const x = cx - w / 2 + u * w, yTop = cy - half(u);
      const a = ease.out(clamp(gauges * 3 - i * 0.5));
      if (a <= 0) return;
      c.save(); c.globalAlpha *= appear * a;
      c.strokeStyle = 'rgba(232,233,230,0.6)'; c.lineWidth = 2;
      c.strokeRect(x - 16, yTop - 300, 32, 300 - 4);
      const col = 240 * pr * ease.inOut(clamp(gauges * 1.4 - 0.2));
      c.fillStyle = i === 1 ? COLD : HOTC; c.fillRect(x - 12, yTop - 4 - col, 24, col);
      c.restore();
      label(ctx, i === 1 ? 'BAJA PRESIÓN' : 'PRESIÓN', x, yTop - 330, i === 1 ? COLD : DIM, a, { size: 20, spacing: 5, weight: 800, align: 'center' });
    });
  }
}

// Sección del capó con lamas extractoras: el aire exterior rápido pasa por encima y succiona el caliente.
function drawLouvreSection(t, { cx, cy, w = 1400, appear = 1, outer = 1, suction = 0, n = 5, hot = 1, press = 0 } = {}) {
  if (appear <= 0) return;
  const c = ctx;
  const x0 = cx - w / 2;
  c.save(); c.globalAlpha *= appear;
  // Bajo el capó: aire caliente (zona de presión).
  if (press > 0) { c.fillStyle = `rgba(238,122,30,${0.18 * press})`; c.fillRect(x0, cy + 18, w, 300); }
  // Piel del capó con aberturas y lamas inclinadas.
  const slotW = 70, gap = (w - 400) / n;
  c.fillStyle = '#9EA3A9';
  let xp = x0;
  for (let k = 0; k < n; k++) {
    const xs = x0 + 200 + k * gap;
    c.fillRect(xp, cy, xs - xp, 18);
    // Lama: placa inclinada que protege la abertura (borde de salida levantado).
    c.save(); c.translate(xs + slotW, cy); c.rotate(-0.42); c.fillRect(-slotW - 26, -6, slotW + 26, 12); c.restore();
    xp = xs + slotW;
  }
  c.fillRect(xp, cy, x0 + w - xp, 18);
  c.restore();
  // Aire exterior: corriente rápida y limpia por encima.
  if (outer > 0) for (let k = 0; k < 5; k++) {
    c.save(); c.globalAlpha *= appear * outer * (1 - k * 0.12); c.strokeStyle = COLD; c.lineWidth = 3.5; c.setLineDash([30, 22]); c.lineDashOffset = t * 420; // de derecha a izquierda (el coche avanza hacia la derecha)
    const yy = cy - 40 - k * 46;
    c.beginPath(); for (let i = 0; i <= 60; i++) { const x = x0 + w - i / 60 * w; const bump = Math.sin(i / 60 * Math.PI * n) * 3; i ? c.lineTo(x, yy + bump) : c.moveTo(x, yy + bump); } c.stroke(); c.restore();
  }
  // Aire caliente succionado a través de cada abertura y arrastrado por la corriente exterior.
  if (suction > 0) for (let k = 0; k < n; k++) {
    const xs = x0 + 200 + k * gap + slotW / 2;
    for (let j = 0; j < 3; j++) {
      const ph = (j / 3 + k * 0.17) % 1;
      const u = (t * 0.9 * (0.6 + 0.6 * suction) + ph) % 1;
      const pts = [];
      for (let i = 0; i <= 20; i++) { const v = i / 20 * u; pts.push([xs + 8 - v * v * 260, cy + 120 - v * 210]); }
      c.save(); c.globalAlpha *= appear * suction * Math.sin(Math.PI * u); c.strokeStyle = hot ? HOTC : COLD; c.lineWidth = 6; c.lineCap = 'round';
      c.beginPath(); pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); c.restore();
    }
  }
}

// ---------------------------------------------------------------------------
// Disco ventilado visto de frente con la cara exterior recortada: aletas curvas y aire centrífugo.
function drawVanedDisc(t, { cx, cy, R = 320, rot = 0, heat = 0.6, cutaway = 1, flow = 0, appear = 1, vanes = 36 } = {}) {
  if (appear <= 0) return;
  const c = ctx, ri = R * 0.58;
  c.save(); c.globalAlpha *= appear; c.translate(cx, cy);
  // Cara interior (fondo del canal).
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.arc(0, 0, ri, 0, Math.PI * 2, true); c.fillStyle = heatCol(heat * 0.85); c.fill();
  // Aletas curvas.
  c.strokeStyle = '#2A2D32'; c.lineWidth = R * 0.035; c.lineCap = 'round';
  for (let k = 0; k < vanes; k++) {
    const a0 = rot + k / vanes * Math.PI * 2;
    c.beginPath();
    for (let j = 0; j <= 10; j++) { const r = lerp(ri + 6, R - 6, j / 10); const a = a0 + (j / 10) * 0.45; j ? c.lineTo(Math.cos(a) * r, Math.sin(a) * r) : c.moveTo(Math.cos(a) * r, Math.sin(a) * r); }
    c.stroke();
  }
  // Cara exterior: tapa todo salvo el sector recortado.
  const cut0 = -Math.PI * 0.95, cut1 = -Math.PI * 0.95 + Math.PI * 0.9 * cutaway;
  c.beginPath(); c.arc(0, 0, R, cut1, cut0 + Math.PI * 2); c.arc(0, 0, ri, cut0 + Math.PI * 2, cut1, true); c.closePath();
  const g = c.createRadialGradient(0, 0, ri, 0, 0, R); g.addColorStop(0, heatCol(heat * 0.8)); g.addColorStop(0.6, heatCol(heat)); g.addColorStop(1, heatCol(heat * 0.9));
  c.fillStyle = g; c.fill();
  // Ranuras de la cara.
  c.save(); c.clip(); c.strokeStyle = 'rgba(11,12,14,0.45)'; c.lineWidth = 3;
  for (let k = 0; k < 18; k++) { const a = rot * 1 + k / 18 * Math.PI * 2; c.beginPath(); c.moveTo(Math.cos(a) * (ri + 20), Math.sin(a) * (ri + 20)); c.lineTo(Math.cos(a + 0.22) * (R - 20), Math.sin(a + 0.22) * (R - 20)); c.stroke(); }
  c.restore();
  c.strokeStyle = 'rgba(232,233,230,0.55)'; c.lineWidth = 2;
  c.beginPath(); c.arc(0, 0, R, 0, Math.PI * 2); c.stroke(); c.beginPath(); c.arc(0, 0, ri, 0, Math.PI * 2); c.stroke();
  // Campana y buje.
  c.beginPath(); c.arc(0, 0, ri - 4, 0, Math.PI * 2); c.fillStyle = '#3A3D42'; c.fill();
  c.beginPath(); c.arc(0, 0, ri * 0.55, 0, Math.PI * 2); c.fillStyle = '#16181C'; c.fill(); c.strokeStyle = 'rgba(232,233,230,0.4)'; c.stroke();
  for (let k = 0; k < 5; k++) { const a = rot + k / 5 * Math.PI * 2; c.beginPath(); c.arc(Math.cos(a) * ri * 0.78, Math.sin(a) * ri * 0.78, R * 0.03, 0, Math.PI * 2); c.fillStyle = '#9EA3A9'; c.fill(); }
  // Aire: entra frío por el centro y sale disparado por las aletas, calentándose.
  if (flow > 0) {
    const Rn = rng(31);
    for (let i = 0; i < 40; i++) {
      const ph = Rn(), a0 = Rn() * Math.PI * 2;
      const u = (t * 0.7 + ph) % 1;
      const r = lerp(ri * 0.35, R * 1.25, u);
      const a = a0 + rot + u * 0.55;
      const inCut = true;
      if (!inCut) continue;
      const tail = 0.08;
      c.save(); c.globalAlpha *= flow * Math.sin(Math.PI * u);
      c.strokeStyle = u < 0.45 ? COLD : heatCol(0.5 + 0.5 * u); c.lineWidth = 4; c.lineCap = 'round';
      c.beginPath();
      for (let j = 0; j <= 6; j++) { const uu = u - tail * (j / 6); const rr_ = lerp(ri * 0.35, R * 1.25, uu); const aa = a0 + rot + uu * 0.55; j ? c.lineTo(Math.cos(aa) * rr_, Math.sin(aa) * rr_) : c.moveTo(Math.cos(aa) * rr_, Math.sin(aa) * rr_); }
      c.stroke(); c.restore();
    }
  }
  c.restore();
}

// Vista en planta del morro: tomas del paragolpes, conductos hasta los cubos y ruedas delanteras.
function drawPlanNose(t, { cx, cy, s = 1, appear = 1, ducts = 0, flow = 0, heat = 0.7, rot = 0 } = {}) {
  if (appear <= 0) return;
  const c = ctx;
  c.save(); c.globalAlpha *= appear; c.translate(cx, cy); c.scale(s, s);
  // Ruedas delanteras (vistas desde arriba), con la banda que corre, discos y pinzas.
  for (const sg of [-1, 1]) {
    c.save(); c.beginPath(); c.roundRect(sg * 860 - 120, -40, 240, 680, 40); c.clip();
    c.fillStyle = RUBBER; c.fillRect(sg * 860 - 120, -40, 240, 680);
    c.fillStyle = 'rgba(232,233,230,0.1)';
    for (let k = 0; k < 14; k++) c.fillRect(sg * 860 - 120, -40 + ((k * 50 + t * 300 * rot) % 700), 240, 8);
    c.restore();
    c.fillStyle = heatCol(heat); c.fillRect(sg * 700 - 16, 30, 32, 560);
    c.fillStyle = COLOR.red; c.beginPath(); c.roundRect(sg * 700 - 38, 70, 76, 170, 12); c.fill();
  }
  // Carrocería translúcida: paragolpes, aletas ensanchadas, capó y parabrisas.
  const half = [[0, -650], [380, -636], [690, -585], [850, -500], [925, -340], [950, -140], [1010, -60], [1025, 300], [1010, 600], [950, 690], [935, 800]];
  const P = poly(catmull(half, false, 8));
  const outline = () => { c.beginPath(); P.pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); [...P.pts].reverse().forEach((p) => c.lineTo(-p[0], p[1])); c.closePath(); };
  outline(); c.fillStyle = 'rgba(28,31,36,0.55)'; c.fill();
  c.lineWidth = 3 / s; c.strokeStyle = COLOR.line; c.lineJoin = 'round'; outline(); c.stroke();
  c.strokeStyle = 'rgba(232,233,230,0.3)'; c.lineWidth = 2 / s;
  c.beginPath(); c.moveTo(-760, 560); c.quadraticCurveTo(0, 470, 760, 560); c.stroke();
  c.beginPath(); c.moveTo(-300, -560); c.quadraticCurveTo(-330, 0, -280, 500); c.moveTo(300, -560); c.quadraticCurveTo(330, 0, 280, 500); c.stroke();
  // Labio del splitter.
  c.strokeStyle = COLOR.line; c.lineWidth = 4 / s; c.beginPath(); c.moveTo(-640, -690); c.quadraticCurveTo(0, -720, 640, -690); c.stroke();
  c.restore();
  // Tomas del paragolpes y conductos hasta los cubos.
  const T = (x, y) => [cx + x * s, cy + y * s];
  for (const sg of [-1, 1]) {
    const pts = [[sg * 520, -640], [sg * 560, -420], [sg * 640, -160], [sg * 690, 120], [sg * 700, 300]];
    const SP = poly(catmull(pts, false, 10).map(([x, y]) => T(x, y)));
    if (ducts > 0) {
      c.save(); c.globalAlpha *= appear; c.lineCap = 'round';
      c.strokeStyle = 'rgba(232,233,230,0.55)'; c.lineWidth = 110 * s + 5; trace(c, SP, ducts);
      c.strokeStyle = CARBON; c.lineWidth = 110 * s; trace(c, SP, ducts);
      c.restore();
      // Boca de la toma.
      const [ix, iy] = T(sg * 520, -650); c.save(); c.globalAlpha *= appear * ease.out(clamp(ducts * 4)); c.fillStyle = '#050607'; c.fillRect(ix - 90 * s, iy - 16 * s, 180 * s, 32 * s); c.strokeStyle = COLOR.paper; c.lineWidth = 2; c.strokeRect(ix - 90 * s, iy - 16 * s, 180 * s, 32 * s); c.restore();
    }
    if (flow > 0) {
      c.save(); c.globalAlpha *= appear * flow; c.strokeStyle = COLD; c.lineWidth = 6; c.setLineDash([16, 16]); c.lineDashOffset = -t * 240; c.lineCap = 'round';
      c.beginPath(); SP.pts.forEach((p, i) => (i ? c.lineTo(...p) : c.moveTo(...p))); c.stroke(); c.restore();
      // Aire de frente antes de la toma.
      for (let k = 0; k < 3; k++) { const [ax, ay] = T(sg * (470 + k * 50), -900); c.save(); c.globalAlpha *= appear * flow; arrowPath([[ax, ay], [ax, ay + 160 * s]], 1, COLD, 5, 14); c.restore(); }
    }
  }
}

// Escudo térmico: placa de titanio con capa de carbono; detiene el calor radiante del disco.
function drawShieldScene(t, { cx, cy, s = 1, appear = 1, heat = 0.9, shield = 1, waves = 1, labels = 0, t0 = 0 } = {}) {
  if (appear <= 0) return;
  const c = ctx;
  c.save(); c.globalAlpha *= appear; c.translate(cx, cy); c.scale(s, s);
  // Disco (de canto, incandescente) a la izquierda.
  glow(heatCol(heat), 50, () => { c.fillStyle = heatCol(heat); c.fillRect(-620, -330, 70, 660); });
  // Ondas de calor radiante hacia la derecha.
  for (let k = 0; k < 7; k++) {
    const u = (t * 0.55 + k / 7) % 1;
    const x = lerp(-540, 380, u);
    const blocked = shield > 0.5 && x > -150;
    if (blocked) continue;
    c.save(); c.globalAlpha *= waves * (1 - u * 0.6); c.strokeStyle = heatCol(0.6 + 0.4 * (1 - u)); c.lineWidth = 5 / s;
    c.beginPath(); c.arc(x - 200, 0, 220, -0.75, 0.75); c.stroke(); c.restore();
  }
  // Escudo: titanio + carbono.
  if (shield > 0) {
    const y0 = lerp(-700, -300, ease.outExpo(clamp(shield)));
    c.save(); c.globalAlpha *= clamp(shield * 2);
    c.fillStyle = '#7C8794'; c.fillRect(-150, y0, 26, 600);
    c.fillStyle = CARBON; c.fillRect(-124, y0, 30, 600);
    c.strokeStyle = 'rgba(232,233,230,0.12)'; c.lineWidth = 2 / s;
    for (let k = 0; k < 30; k++) { c.beginPath(); c.moveTo(-124, y0 + k * 20); c.lineTo(-94, y0 + k * 20 + 10); c.stroke(); }
    // Reflejo: el calor rebota.
    c.restore();
  }
  // Pinza de aluminio-litio con pistones y líquido.
  const pinzaHeat = clamp(heat * (1 - shield) * 0.9);
  c.fillStyle = mixRGB([215, 38, 45], [238, 122, 30], pinzaHeat); rr(c, 0, -260, 360, 520, 30); c.fill();
  c.fillStyle = '#16181C'; rr(c, 40, -200, 140, 400, 16); c.fill();
  for (const y of [-120, 40]) { c.fillStyle = '#B9BDC2'; rr(c, 60, y - 0 + 10, 110, 80, 10); c.fill(); }
  c.fillStyle = fluidCol(pinzaHeat * 1.2); c.fillRect(190, -180, 40, 360);
  c.restore();
}

// ---------------------------------------------------------------------------
// Planos. Radiador: borde inferior en el morro; tumbado ~55° hacia atrás en el Rally1.
const RAD = { pivot: [1930, 240], L: 470, th: 60 };
const TILT = 0.95;
const IC = { pivot: [2070, 250], L: 300, th: 46, ang: 0.25 };
const OILC = { pivot: [1620, 236], L: 170, th: 40, ang: 1.45 };
const camAt = (x, y, sx, sy, s) => ({ cx: sx - x * s, gy: sy + y * s, s });
// Flujo por el radiador tumbado: entra por la parrilla, lo atraviesa y sube hacia las lamas del capó.
const AIR_IN = [[2700, 400], [2400, 405], [2150, 410], [1840, 430]];
const AIR_UP = [[1740, 380], [1600, 430], [1490, 580], [1460, 760], [1450, 940], [1420, 1080]];
const AIR_UP2 = [[1700, 300], [1540, 370], [1380, 560], [1330, 760], [1300, 900], [1260, 1020]];
const AIR_UP3 = [[1800, 470], [1660, 560], [1580, 700], [1560, 860], [1540, 990]];
// Con el radiador vertical, el aire caliente choca con el motor y vuelve hacia delante.
const BOUNCE = [[[1925, 470], [1650, 480], [1420, 520], [1450, 640], [1680, 660], [1890, 600]], [[1925, 330], [1640, 330], [1420, 380], [1470, 300], [1700, 270], [1880, 300]]];

function noseRadiator(t, o, ang, { heat = 0.65, hole = 0, ic = 0, oil = 0, engine = 1 } = {}) {
  drawInternals(t, o, { engine, gearbox: engine * 0.8, cabin: 0 });
  if (ic > 0) drawCoreMM(t, o, { ...IC, heat: 0.4, appear: ic, tubes: 9, color: '#4A4F56' });
  if (oil > 0) drawCoreMM(t, o, { ...OILC, heat: 0.5, appear: oil, tubes: 5 });
  return drawCoreMM(t, o, { ...RAD, ang, heat, hole });
}

// Rótulos de pantalla sobre la imagen (tag + titular) a la izquierda, con velo.
function leftScrim(w = 900, a = 0.92) { scrim(w, a); }

// ---------------------------------------------------------------------------
// Apertura.
function sIdent(t) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, 0.05, 0.6));
  const w = 600, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a;
  zoomAbout(lerp(1.05, 1.0, ease.outExpo(prog(t, 0.05, 2.2))));
  ctx.drawImage(lg, W / 2 - w / 2, 320 - h / 2, w, h);
  ctx.restore();
  revealText(ctx, 'La ingeniería aerodinámica', W / 2, 750, FONT.display(800, 96), COLOR.paper, prog(t, 0.55, 1.3), { align: 'center', stagger: 0.014 });
  revealText(ctx, 'y térmica oculta en el rally', W / 2, 856, FONT.display(800, 96), COLOR.paper, prog(t, 0.75, 1.5), { align: 'center', stagger: 0.014 });
  stripesH(ctx, 910, 10, prog(t, 1.05, 1.75), 0, { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// La potencia se evapora: la barra de 500 CV pierde su extremo, que sube convertido en calor.
function sEvaporate(t, s0, s1) {
  bg(); dots(0.03);
  const x0 = M, x1 = W - M, y = 720, h = 64;
  const ap = ease.out(prog(t, s0 + 0.1, s0 + 0.7));
  const loss = 0.24 * ease.inOut(prog(t, s0 + 0.9, s1 - 0.2));
  const xe = lerp(x0, x1, 1 - loss);
  ctx.save(); ctx.globalAlpha = ap;
  ctx.fillStyle = 'rgba(232,233,230,0.08)'; ctx.fillRect(x0, y, x1 - x0, h);
  ctx.fillStyle = COLOR.yellow; ctx.fillRect(x0, y, (x1 - x0) * ease.out(prog(t, s0 + 0.1, s0 + 0.8)) - (x1 - xe), h);
  ctx.restore();
  // Fragmentos que se desprenden y suben como bruma de calor.
  const R = rng(17);
  for (let i = 0; i < 90; i++) {
    const fx = R(), born = s0 + 0.9 + (1 - fx) * (s1 - s0 - 1.1);
    const xx = lerp(x0, x1, 1 - 0.24 * fx);
    if (xx < xe || t < born) continue;
    const u = clamp((t - born) / 1.8);
    const yy = y + R() * h - u * 380 - R() * 40;
    const sw = Math.sin(u * 6 + i) * 18 * u;
    ctx.save(); ctx.globalAlpha = (1 - u) * 0.9;
    ctx.fillStyle = u < 0.25 ? COLOR.yellow : u < 0.6 ? COLOR.fire : COLOR.red;
    const sz = lerp(10, 3, u);
    ctx.fillRect(xx + sw, yy, sz, sz * 1.6);
    ctx.restore();
  }
  heatHaze(t, xe - 40, x1, y, 420, ease.out(prog(t, s0 + 1.2, s0 + 2.2)) * 0.6, 7);
  label(ctx, 'POTENCIA', x0, y - 26, DIM, ap, { size: 22, spacing: 6, weight: 700 });
  label(ctx, '500 CV', x0, y + h + 56, COLOR.paper, ap, { size: 34, spacing: 2, weight: 800 });
  side(t, 'POR CULPA DE LA TERMODINÁMICA', ['Se evapora'], at(2) + 0.1, { y: 330, size: 140, maxW: 1200 });
}

// 500 caballos, tierra y más de 30 grados.
function sConditions(t, s0, s1) {
  photo3D('yarisPolvo', t, s0, s1, { fx: 0.55, fy: 0.5, yaw: [-0.05, 0.02], zoom: [1.12, 1.03], dark: 0.45 });
  scrim(1000, 0.94);
  tag(t, 'CUANDO UN COCHE DE RALLY EXPRIME', M, 250, at(3) + 0.1);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(3, 0.6), at(3, 1.0)));
  counter(lerp(0, 500, ease.out(prog(t, at(3, 0.6), at(3, 1.8)))), M - 6, 470, 200, COLOR.paper, 'left', 3);
  ctx.restore();
  label(ctx, 'CABALLOS TÉRMICOS E HÍBRIDOS', M, 540, COLOR.yellow, prog(t, at(3, 1.4), at(3, 1.9)), { size: 26, spacing: 6, weight: 800 });
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(3, 3.6), at(3, 4.0)));
  ctx.font = FONT.display(800, 200); ctx.fillStyle = COLOR.fire; ctx.fillText('+30 °C', M - 6, 800); ctx.restore();
  label(ctx, 'GRADOS AMBIENTALES, EN UN TRAMO DE TIERRA', M, 870, COLOR.paper, prog(t, at(3, 4.0), at(3, 4.5)), { size: 26, spacing: 6, weight: 800 });
}

// Un grado de más: la centralita recorta la potencia.
function sDerate(t, s0) {
  bg(); dots(0.03);
  side(t, 'UN GRADO DE MÁS', ['Reducción automática', 'de potencia'], at(5, 3.4), { y: 250, size: 84, maxW: 760 });
  label(ctx, 'por software', M, 410, COLOR.yellow, prog(t, at(5, 4.4), at(5, 4.9)), { size: 40, spacing: 0, weight: 700 });
  const ap = ease.out(prog(t, s0 + 0.1, s0 + 0.7));
  const tb = lerp(0.62, 0.86, ease.inOut(prog(t, at(5, 0.4), at(5, 2.0))));
  const td = lerp(0.6, 0.85, ease.inOut(prog(t, at(5, 1.4), at(5, 3.0))));
  thermo(t, 260, 930, 380, tb, ap, 'BATERÍA HÍBRIDA', { thr: 0.8, valueStr: tb > 0.8 ? '+1 °C' : null });
  thermo(t, 680, 930, 380, td, ap, 'ACEITE DEL DIFERENCIAL', { thr: 0.8, valueStr: td > 0.8 ? '+1 °C' : null });
  // Potencia frente al tiempo: escalón de recorte cuando se supera el umbral.
  const gx = 980, gy = 330, gw = 800, gh = 470;
  const p = prog(t, s0 + 0.3, at(5, 6.0));
  axes(gx, gy, gw, gh, ease.out(prog(t, s0 + 0.2, s0 + 1.0)), { xl: 'TIEMPO', yl: 'POTENCIA' });
  const cutU = 0.45;
  const f = (u) => (u < cutU ? 0.86 : lerp(0.86, 0.46, ease.inOut(clamp((u - cutU) / 0.1))));
  plot(gx, gy, gw, gh, f, p, COLOR.yellow, 6);
  if (p > cutU) {
    refLine(gx + gw * cutU, gy, gx + gw * cutU, gy + gh, prog(t, at(5, 3.0), at(5, 3.6)), COLOR.red, 'CORTE POR SOFTWARE', { dy: -14 });
  }
  label(ctx, 'para evitar un incendio o una fusión catastrófica', gx, gy + gh + 110, DIM, prog(t, at(5, 6.6), at(5, 7.2)), { size: 34, spacing: 0, weight: 600 });
}

// No consiste solo en un radiador grande.
function sBigRad(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1120, gy: 900, s: 0.3 };
  const grow = ease.inOut(prog(t, s0 + 0.6, s1 - 0.4));
  drawRally1(t, { ...o, mode: 'xray', parts: () => { drawInternals(t, o, { engine: 1, gearbox: 0.8 }); drawCoreMM(t, o, { pivot: [1930, 240], L: lerp(470, 560, grow), th: lerp(60, 100, grow), ang: 0, heat: 0.6 }); } });
  side(t, 'LA GESTIÓN TÉRMICA EN EL WRC', ['No consiste solo en', 'un radiador grande'], at(6) + 0.2, { y: 250, size: 84, maxW: 900 });
}

// La guerra: más aire para refrigerar es menos carga aerodinámica.
function sWar(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1080, gy: 930, s: 0.29, wheelRot: -spinRot(t, s0, 0.6) };
  const open = 0.5 + 0.38 * Math.sin(Math.PI * 2 * ease.inOut(prog(t, at(7, 1.5), at(7, 7.5))));
  for (let k = 0; k < 6; k++) drawStream(t, o, streamline(70 + k * 115), { color: COLD, width: 2.5, appear: 0.55 * ease.out(prog(t, s0, s0 + 0.8)), speed: 1.2, phase: k * 13 });
  drawRally1(t, { ...o, mode: 'solid' });
  // Boca de la parrilla: crece con la demanda de refrigeración.
  const { X, Y } = carT(o);
  ctx.save(); ctx.fillStyle = `rgba(127,180,221,${0.25 + 0.5 * open})`; ctx.beginPath(); ctx.ellipse(X(2170), Y(370), 18, 60 * (0.5 + open), 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  // Carga aerodinámica: flechas hacia abajo sobre el alerón y el morro.
  const df = 1 - open * 0.8;
  for (const [x, y, k] of [[-1800, 1430, 1.2], [-600, 1320, 0.7], [1700, 830, 0.8]]) {
    const L = 160 * k * df + 20;
    arrowPath([[X(x), Y(y) - L - 30], [X(x), Y(y) - 20]], ease.out(prog(t, at(7, 0.8), at(7, 1.6))), COLOR.yellow, 7, 18);
  }
  meter(t, 1240, 200, 540, 0.25 + 0.7 * open, ease.out(prog(t, at(7, 0.6), at(7, 1.2))), 'REFRIGERACIÓN', COLD);
  meter(t, 1240, 300, 540, 0.15 + 0.8 * df, ease.out(prog(t, at(7, 0.8), at(7, 1.4))), 'CARGA AERODINÁMICA', COLOR.yellow);
  side(t, 'UNA GUERRA', ['Geométrica', 'y aerodinámica'], at(7) - 0.1, { y: 250, size: 92, maxW: 760 });
  label(ctx, 'sin destruir la carga que mantiene el coche pegado al suelo', M, 440, DIM, prog(t, at(7, 5.0), at(7, 5.5)), { size: 34, spacing: 0, weight: 600 });
}

// Rayos X: el barrido descubre el interior.
function allInternals(t, o, f = {}) {
  drawInternals(t, o, { engine: 1, gearbox: 0.8, cabin: 1, hybrid: 1, inverter: 1, diff: 1, ...f });
  drawCoreMM(t, o, { ...RAD, ang: TILT, heat: 0.6 });
  drawCoreMM(t, o, { ...IC, heat: 0.4, tubes: 9, color: '#4A4F56', appear: f.ic ?? 1 });
}
function sXray(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 960, gy: 880, s: 0.36, wheelRot: -spinRot(t, s0, 0.5) };
  const sx = lerp(-200, W + 200, ease.inOut(prog(t, s0 + 0.2, s1 - 0.3)));
  ctx.save(); ctx.beginPath(); ctx.rect(sx, 0, W, H); ctx.clip();
  drawRally1(t, { ...o, mode: 'solid' });
  ctx.restore();
  ctx.save(); ctx.beginPath(); ctx.rect(0, 0, sx, H); ctx.clip();
  drawRally1(t, { ...o, mode: 'xray', parts: () => allInternals(t, o) });
  ctx.restore();
  ctx.save(); ctx.fillStyle = COLOR.yellow; ctx.fillRect(sx - 2, 0, 4, H); ctx.restore();
  tag(t, 'LOS COCHES DE RALLY MÁS AVANZADOS DEL PLANETA', M, 200, s0 + 0.2);
}

// ---------------------------------------------------------------------------
// Capítulo 1: el radiador inclinado.
function sStreetRad(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1500, 520, 1240, 640, 0.56);
  drawRally1(t, { ...o, mode: 'xray', street: true, parts: () => noseRadiator(t, o, 0, { heat: 0.55 }) });
  const air = ease.out(prog(t, at(11, 0.0), at(11, 0.8)));
  for (const y of [320, 450, 580]) flowMM(t, o, [[2900, y], [2400, y], [2000, y]], { color: COLD, width: 9, p: air, appear: air });
  if (air > 0) { const { X, Y } = carT(o); for (const y of [320, 450, 580]) shock(X(1995), Y(y), prog(t, at(11, 0.6), at(11, 1.3)), 70); }
  scrim(820, 0.9);
  side(t, 'UN COCHE DE CALLE O DE CIRCUITOS', ['Radiador vertical', 'frente al motor'], at(10) - 0.2, { y: 250, size: 84, maxW: 700 });
  label(ctx, 'recibe el impacto directo del aire frontal', M, 470, DIM, prog(t, at(11, 0.2), at(11, 0.7)), { size: 34, spacing: 0, weight: 600 });
}

function sTilt(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1550, 520, 1260, 620, 0.6);
  const ang = TILT * ease.inOut(prog(t, at(14, 0.6), at(14, 2.4)));
  let G;
  drawRally1(t, { ...o, mode: 'xray', parts: () => { G = noseRadiator(t, o, ang, { heat: 0.55 }); } });
  // Arco del ángulo de inclinación.
  const { X, Y } = carT(o);
  const px = X(RAD.pivot[0]), py = Y(RAD.pivot[1]);
  const ap = ease.out(prog(t, at(14, 0.6), at(14, 1.2)));
  ctx.save(); ctx.globalAlpha = ap; ctx.strokeStyle = 'rgba(232,233,230,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(px, py - 360); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(px, py, 240, -Math.PI / 2 - ang, -Math.PI / 2); ctx.stroke(); ctx.restore();
  scrim(820, 0.9);
  side(t, 'LOS INGENIEROS LO INCLINAN', ['Drásticamente', 'hacia atrás'], at(14) + 0.1, { y: 250, size: 92, maxW: 700 });
  label(ctx, 'por dos razones fundamentales', M, 470, COLOR.yellow, prog(t, at(14, 3.4), at(14, 3.9)), { size: 40, spacing: 0, weight: 700 });
}

// Trayectoria de una piedra con su punto de impacto (en pantalla).
function stoneFlight(t, tLaunch, tHit, from, hit, after, { rot = 6, size = 26, seed = 2 } = {}) {
  if (t < tLaunch) return;
  if (t < tHit) {
    const u = ease.inCubic ? ease.inCubic(prog(t, tLaunch, tHit)) : Math.pow(prog(t, tLaunch, tHit), 2);
    const x = lerp(from[0], hit[0], u), y = lerp(from[1], hit[1], u) - Math.sin(Math.PI * u) * 30;
    ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([6, 10]);
    ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(x, y); ctx.stroke(); ctx.restore();
    drawStone(x, y, size, u * rot, seed);
  } else if (after) {
    const u = ease.out(prog(t, tHit, tHit + 0.9));
    const x = lerp(hit[0], after[0], u), y = lerp(hit[1], after[1], u);
    ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.35)'; ctx.lineWidth = 2; ctx.setLineDash([6, 10]);
    ctx.beginPath(); ctx.moveTo(from[0], from[1]); ctx.lineTo(hit[0], hit[1]); ctx.lineTo(x, y); ctx.stroke(); ctx.restore();
    ctx.save(); ctx.globalAlpha = 1 - prog(t, tHit + 0.9, tHit + 1.6); drawStone(x, y, size, rot + u * 4, seed); ctx.restore();
  }
}

function sStone(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1700, 470, 1240, 600, 0.72);
  const tHit = at(20, 1.7);
  const hole = prog(t, tHit, tHit + 0.3);
  drawRally1(t, { ...o, mode: 'xray', parts: () => noseRadiator(t, o, 0, { heat: 0.55, hole }) });
  const { X, Y } = carT(o);
  const hit = [X(1990), Y(240 + 470 * 0.62)];
  stoneFlight(t, at(20, 0.4), tHit, [W + 60, hit[1] - 60], hit, null, { size: 28 });
  if (t >= tHit) { shock(hit[0], hit[1], prog(t, tHit, tHit + 0.6), 160); shock(hit[0], hit[1], prog(t, tHit + 0.12, tHit + 0.8), 90); }
  drips(t, tHit + 0.1, hit[0] - 20, hit[1] + 10, 1, 6);
  const level = 1 - ease.inOut(prog(t, at(21, 0.0), at(21, 3.0)));
  meter(t, 1300, 960, 480, level, ease.out(prog(t, tHit + 0.4, tHit + 1.0)), 'REFRIGERANTE', COLD, { valueStr: level < 0.2 ? 'VACÍO' : null });
  scrim(820, 0.9);
  side(t, 'SI EL RADIADOR ESTUVIERA VERTICAL', ['Perforado', 'en un segundo'], at(20, 2.0), { y: 250, size: 96, maxW: 700 });
  label(ctx, 'vaciando el circuito de refrigeración', M, 480, DIM, prog(t, at(21), at(21, 0.5)), { size: 34, spacing: 0, weight: 600 });
  label(ctx, 'en medio de un tramo', M, 530, DIM, prog(t, at(21, 0.4), at(21, 0.9)), { size: 34, spacing: 0, weight: 600 });
  pin(t, X(1960), Y(640), X(1960) - 120, Y(1000), 'PANELES DE ALUMINIO', at(20, 0.2));
}

function sDeflect(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1700, 470, 1240, 600, 0.72);
  let G;
  drawRally1(t, { ...o, mode: 'xray', parts: () => { G = noseRadiator(t, o, TILT, { heat: 0.55 }); } });
  const { X, Y } = carT(o);
  const Gm = radiatorGeom(RAD.pivot, RAD.L, RAD.th, TILT);
  const hp = Gm.P(RAD.L * 0.35, RAD.th);
  const hit = [X(hp[0]), Y(hp[1])];
  const n = Gm.n; // normal de la cara (hacia delante y arriba)
  const v = [-1, 0], d = v[0] * n[0] + v[1] * n[1];
  const r = [v[0] - 2 * d * n[0], v[1] - 2 * d * n[1]];
  const after = [hit[0] + r[0] * 520 * 0.72, hit[1] - r[1] * 520 * 0.72];
  const tHit = at(22, 1.0);
  stoneFlight(t, at(22, 0.1), tHit, [W + 60, hit[1]], hit, after, { size: 28, seed: 3 });
  if (t >= tHit) shock(hit[0], hit[1], prog(t, tHit, tHit + 0.5), 110);
  // Ángulo de incidencia.
  const ap = ease.out(prog(t, tHit, tHit + 0.5));
  if (ap > 0) { ctx.save(); ctx.globalAlpha = ap; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.setLineDash([8, 8]); ctx.beginPath(); ctx.moveTo(hit[0], hit[1]); ctx.lineTo(hit[0] + n[0] * 200, hit[1] - n[1] * 200); ctx.stroke(); ctx.restore(); }
  meter(t, 1300, 960, 480, 1, ease.out(prog(t, s0 + 0.3, s0 + 0.9)), 'REFRIGERANTE', COLD, { valueStr: 'LLENO' });
  scrim(820, 0.9);
  side(t, 'AL INCLINARLO HACIA ATRÁS', ['Las piedras', 'rebotan'], at(22) + 0.1, { y: 250, size: 100, maxW: 700 });
  label(ctx, 'o impactan de refilón', M, 480, COLOR.yellow, prog(t, at(23, 0.6), at(23, 1.1)), { size: 40, spacing: 0, weight: 700 });
  label(ctx, 'salvando la integridad del sistema', M, 540, DIM, prog(t, at(24), at(24, 0.5)), { size: 34, spacing: 0, weight: 600 });
}

function sMassFlow(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1650, 560, 1250, 620, 0.64);
  // Ángulo: tumbado, de pie para enseñar el rebote y otra vez tumbado.
  const ang = TILT * (1 - ease.inOut(prog(t, at(26, -0.4), at(26, 0.4))) + ease.inOut(prog(t, at(28, -0.6), at(28, 0.2))));
  drawRally1(t, { ...o, mode: 'xray', parts: () => noseRadiator(t, o, ang, { heat: 0.7 }) });
  const { X, Y } = carT(o);
  // Centro de masas del radiador: baja al tumbarlo.
  const Gm = radiatorGeom(RAD.pivot, RAD.L, RAD.th, ang);
  const cm = Gm.P(RAD.L / 2, RAD.th / 2);
  const cma = ease.out(prog(t, at(25, 0.8), at(25, 1.4))) * (1 - prog(t, at(26, 0.2), at(26, 0.6)));
  if (cma > 0) {
    const x = X(cm[0]), y = Y(cm[1]);
    ctx.save(); ctx.globalAlpha = cma; ctx.fillStyle = COLOR.yellow;
    ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI / 2); ctx.lineTo(x, y); ctx.fill(); ctx.beginPath(); ctx.arc(x, y, 18, Math.PI, Math.PI * 1.5); ctx.lineTo(x, y); ctx.fill();
    ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, 18, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    pin(t, x, y, x + 150, y + 180, 'CENTRO DE MASAS MÁS BAJO', at(25, 1.2), COLOR.yellow);
  }
  // Aire: con el radiador vertical rebota hacia delante; tumbado, sube limpio hacia el capó.
  const inA = ease.out(prog(t, at(26, 0.2), at(26, 0.8)));
  for (const y of [330, 470, 610]) flowMM(t, o, [[2900, y], [2450, y], [2050, y]], { color: COLD, width: 8, p: inA, appear: inA * (1 - prog(t, at(28, -0.4), at(28, 0))) });
  const bA = ease.out(prog(t, at(27, 0.4), at(27, 1.0))) * (1 - prog(t, at(28, -0.6), at(28, -0.2)));
  BOUNCE.forEach((pts) => flowMM(t, o, pts, { color: COLOR.red, width: 9, p: ease.out(prog(t, at(27, 0.4), at(27, 1.8))), appear: bA, speed: 1.6 }));
  if (bA > 0) label(ctx, 'REBOTA HACIA ADELANTE', X(1650), Y(1060), COLOR.red, bA, { size: 24, spacing: 6, weight: 800, align: 'center' });
  const uA = ease.out(prog(t, at(28, 0.2), at(28, 0.8)));
  flowMM(t, o, AIR_IN, { color: COLD, width: 9, p: uA, appear: uA });
  [AIR_UP, AIR_UP2, AIR_UP3].forEach((pts, i) => flowMM(t, o, pts, { color: HOTC, width: 9, p: ease.out(prog(t, at(28, 0.5 + i * 0.15), at(28, 2.0 + i * 0.15))), appear: uA }));
  if (uA > 0) label(ctx, 'GUIADO HACIA ARRIBA', X(1500), Y(1160), HOTC, uA, { size: 24, spacing: 6, weight: 800, align: 'center' });
  scrim(820, 0.9);
  side(t, 'LA SEGUNDA RAZÓN', ['Masas y flujo', 'de aire interno'], at(25) + 0.1, { y: 250, size: 92, maxW: 700 });
}

// ---------------------------------------------------------------------------
// Capítulo 2: las salidas del capó.
function sEscape(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1550, 600, 1240, 640, 0.58);
  drawRally1(t, { ...o, mode: 'xray', parts: () => noseRadiator(t, o, TILT, { heat: 0.7 }) });
  const a = ease.out(prog(t, s0 + 0.2, s0 + 0.8));
  flowMM(t, o, AIR_IN, { color: COLD, width: 9, p: a, appear: a });
  [AIR_UP, AIR_UP2, AIR_UP3].forEach((pts, i) => flowMM(t, o, pts.slice(0, -2), { color: HOTC, width: 9, p: ease.out(prog(t, s0 + 0.6 + i * 0.2, s0 + 2.4 + i * 0.2)), appear: a }));
  // ¿Por dónde? Interrogación bajo el capó.
  const { X, Y } = carT(o);
  const q = ease.out(prog(t, at(30, 3.6), at(30, 4.2)));
  if (q > 0) { ctx.save(); ctx.globalAlpha = q; ctx.font = FONT.display(800, 120); ctx.fillStyle = COLOR.paper; ctx.textAlign = 'center'; ctx.fillText('?', X(1350), Y(1150)); ctx.restore(); }
  scrim(820, 0.9);
  side(t, 'TODO EL AIRE QUE ATRAVIESA EL RADIADOR', ['Tiene que escapar', 'por alguna parte'], at(30) + 0.5, { y: 250, size: 86, maxW: 700 });
}

const UNDER_HOOD = [[2000, 300], [2150, 560], [1980, 770], [1500, 850], [940, 950], [860, 300]];
function sParachute(t, s0, s1) {
  bg(); dots(0.03);
  const pitch = -0.035 * ease.inOut(prog(t, at(33, 0.4), at(33, 2.0)));
  const o = { cx: 1000, gy: 900, s: 0.3, wheelRot: -spinRot(t, s0, 0.6) };
  ctx.save(); ctx.translate(o.cx + XR * o.s, o.gy); ctx.rotate(pitch); ctx.translate(-(o.cx + XR * o.s), -o.gy);
  for (let k = 0; k < 8; k++) drawStream(t, o, streamline(80 + k * 120), { color: COLD, width: 2.5, appear: 0.45, speed: 1.2, phase: k * 11 });
  drawRally1(t, { ...o, mode: 'xray', parts: () => {
    drawInternals(t, o, { engine: 1, gearbox: 0.8, cabin: 0.6 });
    drawCoreMM(t, o, { ...RAD, ang: TILT, heat: 0.75 });
    // Zona de alta presión estática bajo el capó.
    const pz = ease.out(prog(t, at(32, 0.0), at(32, 1.4)));
    if (pz > 0) {
      ctx.save(); ctx.globalAlpha = pz; fillMM(ctx, o, UNDER_HOOD, 'rgba(215,38,45,0.28)');
      const { X, Y } = carT(o);
      ctx.fillStyle = COLOR.red; ctx.font = FONT.display(800, 30); ctx.textAlign = 'center';
      for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) ctx.fillText('+', X(1050 + i * 260 + j * 120), Y(420 + j * 230 + i * 30));
      ctx.restore();
    }
  } });
  const { X, Y } = carT(o);
  // Resistencia (paracaídas) y sustentación en el morro.
  const dA = ease.out(prog(t, at(33, 0.0), at(33, 0.8)));
  arrowPath([[X(2300), Y(600)], [X(2300) - 420 * dA, Y(600)]], dA, COLOR.red, 10, 26);
  arrowPath([[X(1700), Y(950)], [X(1700), Y(950) - 230 * dA]], prog(t, at(33, 0.6), at(33, 1.4)), COLOR.red, 10, 26);
  ctx.restore();
  label(ctx, 'FRENA EL COCHE', X(2300) - 210, Y(600) - 40, COLOR.red, prog(t, at(33, 0.4), at(33, 0.9)), { size: 24, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'LEVANTA EL MORRO', X(1700), Y(950) - 270, COLOR.red, prog(t, at(33, 1.0), at(33, 1.5)), { size: 24, spacing: 6, weight: 800, align: 'center' });
  side(t, 'SI SE QUEDARA ATRAPADO BAJO EL CAPÓ', ['Un paracaídas'], at(32, 2.4), { y: 250, size: 110, maxW: 900 });
  label(ctx, 'una zona de alta presión estática', M, 340, DIM, prog(t, at(32, 0.4), at(32, 0.9)), { size: 34, spacing: 0, weight: 600 });
}

function sVenturi(t, s0, s1) {
  bg(); dots(0.03);
  drawVenturi(t, { cx: 1000, cy: 560, w: 1500, h: 280, appear: ease.out(prog(t, s0 + 0.1, s0 + 0.7)), flow: ease.out(prog(t, s0 + 0.4, s0 + 1.0)), gauges: prog(t, at(38, 0.2), at(38, 2.0)) });
  label(ctx, 'AIRE RÁPIDO', 1000, 770, COLD, prog(t, at(37, 1.6), at(37, 2.1)), { size: 24, spacing: 6, weight: 800, align: 'center' });
  side(t, 'AIRE LIMPIO A GRAN VELOCIDAD', ['Efecto Venturi'], at(38) + 0.1, { y: 930, size: 110, maxW: 1000 });
  label(ctx, 'o de baja presión (succión)', 1080, 930, COLOR.yellow, prog(t, at(38, 1.2), at(38, 1.7)), { size: 44, spacing: 0, weight: 700 });
}

function sLouvres(t, s0, s1) {
  bg(); dots(0.03);
  drawLouvreSection(t, { cx: 960, cy: 700, w: 1640, appear: ease.out(prog(t, s0, s0 + 0.5)), outer: 1, suction: ease.inOut(prog(t, s0 + 0.5, s0 + 1.8)), press: 1 });
  label(ctx, 'BAJA PRESIÓN', W - M, 440, COLD, prog(t, s0 + 0.6, s0 + 1.1), { size: 24, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'AIRE CALIENTE DEL RADIADOR', W - M, 960, HOTC, prog(t, s0 + 0.9, s0 + 1.4), { size: 24, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'REJILLAS DEL CAPÓ', M, 780, DIM, prog(t, s0 + 0.4, s0 + 0.9), { size: 22, spacing: 6, weight: 700 });
  side(t, 'DESDE EL INTERIOR', ['Extrae el', 'aire caliente'], at(38, 4.4), { y: 230, size: 90, maxW: 900 });
}

function sPump(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 980, gy: 900, s: 0.32, wheelRot: -spinRot(t, s0, 0.6) };
  for (let k = 0; k < 8; k++) drawStream(t, o, streamline(80 + k * 120), { color: COLD, width: 2.5, appear: 0.5, speed: 1.3, phase: k * 7 });
  drawRally1(t, { ...o, mode: 'xray', louvres: HOTC, parts: () => { drawInternals(t, o, { engine: 1, gearbox: 0.8, cabin: 0.5 }); drawCoreMM(t, o, { ...RAD, ang: TILT, heat: 0.6, flow: 1 }); } });
  const a = ease.out(prog(t, s0 + 0.2, s0 + 0.8));
  flowMM(t, o, AIR_IN, { color: COLD, width: 6, p: 1, appear: a });
  [AIR_UP, AIR_UP2, AIR_UP3].forEach((pts) => flowMM(t, o, [...pts, [pts.at(-1)[0] - 500, pts.at(-1)[1] + 160]], { color: HOTC, width: 6, p: 1, appear: a }));
  side(t, 'UNA BOMBA EXTRACTORA NATURAL', ['Sin gastar', 'ni un solo caballo'], at(39, 1.2), { y: 250, size: 84, maxW: 760 });
  label(ctx, 'en ventiladores mecánicos', M, 470, DIM, prog(t, at(39, 3.6), at(39, 4.1)), { size: 36, spacing: 0, weight: 600 });
}

// ---------------------------------------------------------------------------
// Capítulo 3: la era híbrida.
const MGU = [-1080, 430, 105];
function drawMGU(o, appear, heat = 0) {
  const { X, Y } = carT(o);
  ctx.save(); ctx.globalAlpha *= appear;
  ctx.beginPath(); ctx.arc(X(MGU[0]), Y(MGU[1]), MGU[2] * o.s, 0, Math.PI * 2); ctx.fillStyle = heatCol(0.15 + 0.6 * heat); ctx.fill();
  ctx.strokeStyle = COLOR.line; ctx.lineWidth = 3; ctx.stroke();
  ctx.beginPath(); ctx.arc(X(MGU[0]), Y(MGU[1]), MGU[2] * o.s * 0.45, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
}
function sHybridHeat(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(-1300, 620, 1300, 600, 0.62);
  const u = prog(t, s0, s1);
  const phase = Math.floor(u * 4) % 2; // 0 aceleración, 1 regeneración
  const heat = 0.2 + 0.7 * ease.inOut(u);
  drawRally1(t, { ...o, mode: 'xray', parts: () => { drawInternals(t, o, { hybrid: 1, inverter: 1, diff: 1, cabin: 0.4, hybridHeat: heat, invHeat: heat * 0.8 }); drawMGU(o, 1, heat * 0.9); } });
  const { X, Y } = carT(o);
  const from = [X(-1660), Y(700)], to = [X(MGU[0]), Y(MGU[1])];
  const pts = phase === 0 ? [from, [X(-1300), Y(560)], to] : [to, [X(-1300), Y(560)], from];
  flowLine(poly(catmull(pts, false, 10)), t, { color: phase === 0 ? COLOR.yellow : COLD, width: 10, speed: 1.6 });
  label(ctx, phase === 0 ? 'ACELERACIÓN' : 'FRENADA REGENERATIVA', X(-1300), Y(-80), phase === 0 ? COLOR.yellow : COLD, 1, { size: 26, spacing: 6, weight: 800, align: 'center' });
  pin(t, X(-1660), Y(870), X(-1660) - 80, Y(1100), 'BATERÍA', s0 + 0.3);
  pin(t, X(MGU[0]), Y(MGU[1] + MGU[2]), X(MGU[0]) + 120, Y(1000), 'MOTOR ELÉCTRICO', s0 + 0.5);
  heatHaze(t, X(-1850), X(-1470), Y(880), 260, heat * 0.8, 9);
  scrim(820, 0.9);
  side(t, 'UNA CANTIDAD MASIVA DE', ['Calor interno'], s0 + 0.3, { y: 250, size: 100, maxW: 700 });
}

function sNoseFull(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(1700, 500, 1260, 620, 0.66);
  drawRally1(t, { ...o, mode: 'xray', parts: () => noseRadiator(t, o, TILT, { heat: 0.6, ic: ease.out(prog(t, at(44, 0.1), at(44, 0.6))), oil: ease.out(prog(t, at(44, 1.5), at(44, 2.0))) }) });
  const { X, Y } = carT(o);
  const Gm = radiatorGeom(RAD.pivot, RAD.L, RAD.th, TILT);
  const rp = Gm.P(RAD.L * 0.7, 0);
  pin(t, X(rp[0]), Y(rp[1]), X(rp[0]) - 60, Y(1150), 'RADIADOR DEL MOTOR TÉRMICO', s0 + 0.2);
  pin(t, X(2100), Y(480), X(2100) + 40, Y(1000), 'INTERCOOLERS', at(44, 0.2), COLOR.blue);
  pin(t, X(1560), Y(260), X(1560) - 60, Y(-80), 'ACEITE DE LA CAJA DE CAMBIOS', at(44, 1.6), COLOR.oil);
  scrim(760, 0.9);
  tag(t, 'RADIADOR, INTERCOOLERS Y ACEITE', M, 140, s0 + 0.1);
}

function sMoveRear(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1000, gy: 900, s: 0.33 };
  drawRally1(t, { ...o, mode: 'xray', parts: () => allInternals(t, o, { cabin: 0.5 }) });
  const { X, Y } = carT(o);
  // Un intercambiador viaja del morro a la trasera.
  const u = ease.inOut(prog(t, s0 + 0.6, s0 + 2.6));
  const x = lerp(X(1500), X(-1600), u), y = lerp(Y(700), Y(950), u) - Math.sin(Math.PI * u) * 120;
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.3, s0 + 0.7));
  ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(X(1500), Y(700)); ctx.quadraticCurveTo((X(1500) + x) / 2, Math.min(Y(700), y) - 160, x, y); ctx.stroke(); ctx.setLineDash([]);
  rr(ctx, x - 50, y - 30, 100, 60, 8); ctx.fillStyle = COLOR.yellow; ctx.fill();
  ctx.restore();
  side(t, 'LOS INGENIEROS TUVIERON QUE TRASLADAR', ['La refrigeración', 'a la retaguardia'], at(45) + 0.3, { y: 250, size: 84, maxW: 800 });
}

const SIDE_DUCT = [[-840, 700], [-1050, 760], [-1300, 900], [-1470, 930]];
const INV_DUCT = [[-840, 690], [-1000, 660], [-1180, 645]];
const FENDER_DUCT = [[-1600, 875], [-1640, 920], [-1690, 935]];
const HEX = { pivot: [-1760, 960], L: 290, th: 50, ang: -Math.PI / 2 };
function sRearDucts(t, s0, s1) {
  bg(); dots(0.03);
  const o = camAt(-1250, 700, 1300, 580, 0.62);
  const d = ease.inOut(prog(t, s0 + 0.3, s0 + 2.0));
  const f = ease.out(prog(t, s0 + 1.6, s0 + 2.4));
  drawRally1(t, { ...o, mode: 'xray', sideIntake: COLD, fenderIntake: COLD, parts: () => {
    drawInternals(t, o, { hybrid: 1, inverter: 1, diff: 1, cabin: 0.4, hybridHeat: lerp(0.7, 0.35, f), invHeat: lerp(0.65, 0.3, f) });
    drawCoreMM(t, o, { ...HEX, heat: lerp(0.7, 0.4, f), tubes: 8 });
    drawDuct(t, o, smoothMM(SIDE_DUCT), { width: 80, p: d, flow: f, flowColor: COLD, hot: HOTC });
    drawDuct(t, o, smoothMM(INV_DUCT), { width: 64, p: d, flow: f, flowColor: COLD, hot: HOTC });
    drawDuct(t, o, smoothMM(FENDER_DUCT), { width: 60, p: d, flow: f, flowColor: COLD });
  } });
  const { X, Y } = carT(o);
  pin(t, X(-1060), Y(770), X(-1000), Y(1180), 'FIBRA DE CARBONO', s0 + 1.0);
  pin(t, X(-1620), Y(985), X(-1180), Y(1150), 'INTERCAMBIADOR', s0 + 2.2, COLOR.yellow);
  pin(t, X(-1660), Y(600), X(-1700), Y(-60), 'UNIDAD HÍBRIDA', s0 + 2.6);
  pin(t, X(-1300), Y(600), X(-1200), Y(-60), 'INVERSOR', s0 + 3.0);
  scrim(760, 0.9);
  side(t, 'A TRAVÉS DE', ['Conductos', 'internos'], at(48) + 0.1, { y: 250, size: 100, maxW: 620 });
  label(ctx, 'directamente hacia los intercambiadores de calor', M, 480, DIM, prog(t, at(49, 0.6), at(49, 1.1)), { size: 30, spacing: 0, weight: 600 });
}

function sThreshold(t, s0, s1) {
  bg(); dots(0.03);
  const gx = 820, gy = 330, gw = 960, gh = 500;
  axes(gx, gy, gw, gh, ease.out(prog(t, s0 + 0.2, s0 + 1.0)), { xl: 'TIEMPO', yl: 'TEMPERATURA DE LA BATERÍA' });
  const thr = 0.74;
  refLine(gx, gy + gh * (1 - thr), gx + gw, gy + gh * (1 - thr), prog(t, at(51, 0.2), at(51, 1.2)), COLOR.red, 'UMBRAL TÉRMICO CRÍTICO DE SEGURIDAD', { dy: -16 });
  const cooled = (u) => 0.18 + 0.44 * (1 - Math.exp(-u * 4)) + 0.03 * Math.sin(u * 18);
  const hot = (u) => 0.18 + 0.75 * (1 - Math.exp(-u * 2.6)) + 0.03 * Math.sin(u * 18);
  plot(gx, gy, gw, gh, hot, prog(t, at(51, 1.0), at(51, 3.2)), COLOR.red, 4, { dash: [12, 10] });
  plot(gx, gy, gw, gh, cooled, prog(t, s0 + 0.6, at(50, 3.6)), COLD, 6);
  label(ctx, 'CON REFRIGERACIÓN', gx + gw, gy + gh * (1 - cooled(1)) + 44, COLD, prog(t, at(50, 3.2), at(50, 3.7)), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'SIN ELLA', gx + gw * 0.78, gy + gh * (1 - hot(0.78)) - 26, COLOR.red, prog(t, at(51, 3.0), at(51, 3.5)), { size: 22, spacing: 6, weight: 800, align: 'right' });
  // Potencia: la centralita la recorta si se cruza el umbral.
  const dv = ease.inOut(prog(t, at(52, 1.4), at(52, 2.4)));
  meter(t, M, 720, 560, lerp(1, 0.45, dv), ease.out(prog(t, at(52, 0.2), at(52, 0.8))), 'POTENCIA', COLOR.yellow);
  label(ctx, 'REDUCCIÓN DE POTENCIA', M, 810, COLOR.red, prog(t, at(52, 2.2), at(52, 2.7)), { size: 24, spacing: 6, weight: 800 });
  label(ctx, 'POR SOBRECALENTAMIENTO', M, 846, COLOR.red, prog(t, at(52, 2.4), at(52, 2.9)), { size: 24, spacing: 6, weight: 800 });
  side(t, 'COMPONENTES DE ALTO VOLTAJE', ['Umbral', 'crítico'], at(50) + 0.2, { y: 250, size: 100, maxW: 600 });
}

// ---------------------------------------------------------------------------
// Capítulo 4: la toma de techo.
const CABIN_AIR = [[860, 260], [820, 960], [600, 1100], [200, 1265], [-1060, 1265], [-1190, 1210], [-1290, 760], [-1300, 260]];
function sPressurize(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1000, gy: 900, s: 0.34, wheelRot: -spinRot(t, s0, 0.5) };
  const pr = ease.inOut(prog(t, at(57, 0.0), at(57, 2.0)));
  // Polvo y humo de la tierra alrededor del coche (con semilla).
  const R = rng(44);
  for (let i = 0; i < 70; i++) {
    const x0 = lerp(-2600, 2600, R()), y0 = 80 + R() * 520, ph = R();
    const drift = ((t * 0.12 + ph) % 1) * 400;
    let x = x0 - drift, y = y0 + Math.sin(t + i) * 20;
    // Si el habitáculo está presurizado, el polvo no entra: se aparta de las juntas.
    const inside = x > -1250 && x < 820 && y > 230 && y < 1000;
    if (inside) y = lerp(y, 120 + (y % 80), pr);
    const { X, Y } = carT(o);
    ctx.save(); ctx.globalAlpha = 0.35 * ease.out(prog(t, s0, s0 + 0.6)); ctx.fillStyle = '#8B7A5E';
    ctx.beginPath(); ctx.arc(X(x), Y(y), 6 + R() * 10, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  }
  drawRally1(t, { ...o, mode: 'xray', scoopEdge: COLD, parts: () => {
    drawInternals(t, o, { engine: 0.5, gearbox: 0.4, cabin: 1 });
    ctx.save(); ctx.globalAlpha = pr; fillMM(ctx, o, CABIN_AIR, 'rgba(127,180,221,0.16)'); ctx.restore();
    flowMM(t, o, [[300, 1345], [-150, 1340], [-300, 1240], [-400, 1100]], { color: COLD, width: 6, p: ease.out(prog(t, s0 + 0.3, s0 + 1.3)) });
  } });
  const { X, Y } = carT(o);
  // Presión hacia fuera en las juntas de las puertas.
  for (const [x, y] of [[850, 600], [-240, 400], [-240, 800], [-1100, 900]]) {
    const dir = x > 0 ? 1 : -1;
    arrowPath([[X(x), Y(y)], [X(x) + dir * 70 * (x === -240 ? 0 : 1), Y(y) + (x === -240 ? 70 : 0)]], ease.out(prog(t, at(57, 1.0), at(57, 1.8))), COLD, 5, 14);
  }
  pin(t, X(-240), Y(600), X(-240) + 90, Y(-40), 'JUNTAS DE LAS PUERTAS', at(57, 2.6));
  pin(t, X(-2300), Y(260), X(-2300) + 40, Y(-60), 'POLVO Y HUMO', at(57, 3.2), '#B8A37E');
  side(t, 'POR UN LADO', ['Presuriza', 'el habitáculo'], at(57) + 0.1, { y: 250, size: 96, maxW: 760 });
}

const ROOF_DUCT = [[-120, 1330], [-450, 1268], [-900, 1250], [-1150, 1160], [-1240, 950], [-1250, 720]];
const TRANS_DUCT = [[-300, 1250], [-320, 900], [-260, 420], [100, 330], [400, 360]];
const DCOOL = { pivot: [-1290, 520], L: 200, th: 50, ang: 0 };
function sRoofDuct(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1020, gy: 900, s: 0.34 };
  const d1 = ease.inOut(prog(t, at(60, 0.2), at(60, 2.2)));
  const d2 = ease.inOut(prog(t, at(60, 3.4), at(60, 5.4)));
  drawRally1(t, { ...o, mode: 'xray', scoopEdge: COLD, parts: () => {
    drawInternals(t, o, { engine: 0.6, gearbox: 1, cabin: 0.5, diff: 1, hl: d2 > 0.5 ? 'gearbox' : null, diffHeat: lerp(0.8, 0.4, d1) });
    drawCoreMM(t, o, { ...DCOOL, heat: lerp(0.8, 0.4, d1), tubes: 6, appear: ease.out(prog(t, at(60, 1.4), at(60, 2.0))) });
    drawDuct(t, o, smoothMM(ROOF_DUCT), { width: 70, p: d1, flow: ease.out(prog(t, at(60, 1.6), at(60, 2.4))) });
    drawDuct(t, o, smoothMM(TRANS_DUCT), { width: 56, p: d2, flow: ease.out(prog(t, at(60, 5.0), at(60, 5.8))) });
  } });
  const { X, Y } = carT(o);
  pin(t, X(-1290), Y(620), X(-1250), Y(-60), 'RADIADORES DEL DIFERENCIAL', at(60, 2.0), COLOR.yellow);
  pin(t, X(530), Y(400), X(530) + 60, Y(-50), 'LUBRICACIÓN DE LA TRANSMISIÓN', at(60, 5.2), COLOR.yellow);
  side(t, 'POR OTRO LADO', ['Aire fresco', 'y limpio'], at(58) + 0.1, { y: 250, size: 96, maxW: 760 });
}

// Turbulencia: remolinos con semilla que se desprenden de suelo, ruedas y carrocería.
function vortexField(t, o, region, n, seed, { color = COLOR.red, appear = 1, size = 90, drift = 900 } = {}) {
  if (appear <= 0) return;
  const R = rng(seed), { X, Y } = carT(o);
  ctx.save(); ctx.lineCap = 'round';
  for (let i = 0; i < n; i++) {
    const ph = R(), y0 = lerp(region[1], region[3], R()), r = size * (0.5 + R() * 0.8), spin = (R() < 0.5 ? -1 : 1) * (3 + R() * 3);
    const u = (t * 0.45 + ph) % 1;
    const x = lerp(region[2], region[0], u) - u * drift * 0.2, y = y0 + Math.sin(u * 9 + i) * 40;
    ctx.globalAlpha = appear * Math.sin(Math.PI * u) * 0.8;
    ctx.strokeStyle = color; ctx.lineWidth = 3;
    ctx.beginPath();
    for (let j = 0; j <= 30; j++) { const a = spin * t + j * 0.42; const rr_ = r * o.s * (j / 30); const px = X(x) + Math.cos(a) * rr_, py = Y(y) + Math.sin(a) * rr_; j ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
    ctx.stroke();
  }
  ctx.restore();
}
function sCleanAir(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1000, gy: 900, s: 0.34, wheelRot: -spinRot(t, s0, 0.7) };
  const a = ease.out(prog(t, s0 + 0.1, s0 + 0.6));
  for (let k = 0; k < 5; k++) drawStream(t, o, streamline(120 + k * 110), { color: COLD, width: k === 0 ? 4 : 2.5, appear: a * (k === 0 ? 0.95 : 0.5), speed: 1.4, phase: k * 9 });
  vortexField(t, o, [-2600, 60, 1200, 200], 14, 3, { appear: a * ease.out(prog(t, at(62, 0.2), at(62, 0.8))), size: 80 });
  vortexField(t, o, [-200, 150, 1100, 700], 10, 5, { appear: a * ease.out(prog(t, at(63, -0.2), at(63, 0.4))), size: 110 });
  vortexField(t, o, [-3200, 300, -1950, 1300], 14, 7, { appear: a * ease.out(prog(t, at(63, 1.0), at(63, 1.6))), size: 150 });
  drawRally1(t, { ...o, mode: 'solid', scoopEdge: COLD });
  const { X, Y } = carT(o);
  pin(t, X(0), Y(1300), X(140), Y(1620), 'AIRE LIMPIO Y ESTABLE', s0 + 0.5, COLD);
  pin(t, X(300), Y(120), X(420), Y(-120), 'SUELO', at(62, 0.4), COLOR.red);
  pin(t, X(1100), Y(500), X(1250), Y(-120), 'RUEDAS DELANTERAS', at(63, -0.1), COLOR.red);
  pin(t, X(-2300), Y(700), X(-2300) + 40, Y(-120), 'REBUFO DE LA CARROCERÍA', at(63, 1.2), COLOR.red);
  side(t, 'EL AIRE DEL TECHO', ['Libre de', 'turbulencia'], s0 + 0.2, { y: 250, size: 96, maxW: 700 });
}

function sDiffCool(t, s0, s1) {
  bg(); dots(0.03);
  const fr = ease.inOut(prog(t, s0 + 0.4, s0 + 2.4));
  const cool = ease.inOut(prog(t, at(65, 4.0), at(65, 6.5)));
  drawClutchPack(t, { cx: 1250, cy: 620, s: 0.78, appear: ease.out(prog(t, s0, s0 + 0.6)), press: fr, oil: 0, torque: fr, labels: 0 });
  label(ctx, 'DISCOS DE FRICCIÓN', 1250 + 140 * 0.78, 620 + 330 * 0.78, COLOR.fire, prog(t, s0 + 0.8, s0 + 1.3), { size: 22, spacing: 6, weight: 800, align: 'center' });
  // El calor de la fricción en los discos y el aceite que lo enfría.
  const heat = fr * (1 - 0.6 * cool);
  ctx.save(); ctx.globalAlpha = heat * 0.75; ctx.fillStyle = heatCol(0.6 + 0.4 * heat); ctx.filter = 'blur(18px)'; ctx.fillRect(1250 - 0.78 * 190, 620 - 0.78 * 250, 0.78 * 470, 0.78 * 500); ctx.restore();
  for (let k = 0; k < 4; k++) arrowPath([[1060 + k * 120, 120], [1060 + k * 120, 320]], cool, COLD, 6, 18);
  label(ctx, 'AIRE DEL TECHO', 1240, 90, COLD, cool, { size: 22, spacing: 6, weight: 800, align: 'center' });
  thermo(t, 1790, 900, 420, 0.3 + 0.55 * heat, ease.out(prog(t, s0 + 0.6, s0 + 1.2)), 'ACEITE', { thr: 0.82 });
  side(t, 'DIFERENCIALES AUTOBLOCANTES', ['Fricción', 'extrema'], s0 + 0.3, { y: 250, size: 100, maxW: 600 });
  label(ctx, 'la zona más alta y estable', M, 470, DIM, prog(t, s0 + 0.3, s0 + 0.8), { size: 34, spacing: 0, weight: 600 });
  label(ctx, 'una densidad de flujo perfecta', M, 520, COLD, prog(t, at(65, 0.6), at(65, 1.1)), { size: 34, spacing: 0, weight: 600 });
}

// ---------------------------------------------------------------------------
// Capítulo 5: los frenos.
function sDisc800(t, s0, s1) {
  bg();
  const h = ease.inOut(prog(t, s0, s1 - 0.3));
  drawDiscFront(1300, 540, 360, { rot: spinRot(t, s0, 0.4), heat: 0.25 + 0.75 * h, vanes: 0 });
  drawCaliperFront(1300, 540, 360, -0.75, { heat: h * 0.3 });
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.3));
  counter(lerp(0, 800, ease.out(prog(t, s0, s1 - 0.2))), M - 6, 620, 240, heatCol(0.4 + 0.6 * h), 'left', 3);
  ctx.restore();
  label(ctx, 'GRADOS CENTÍGRADOS', M, 700, COLOR.paper, prog(t, s0 + 0.3, s0 + 0.8), { size: 30, spacing: 6, weight: 800 });
}

function sFade(t, s0, s1) {
  bg(); dots(0.03);
  const k = ease.inOut(prog(t, s0 + 0.6, s1 - 1.0));
  drawSection(t, { cx: 1320, cy: 560, s: 1.0, clamp: 1, heat: 0.5 + 0.45 * k, padHeat: 0.4 + 0.5 * k, fluidHeat: k, boil: prog(t, at(68, 1.2), at(68, 3.4)), heatPath: k, labels: prog(t, s0 + 0.5, s0 + 1.5) });
  side(t, 'FATIGA TÉRMICA DE LOS FRENOS', ['Brake fade'], at(68) + 0.3, { y: 250, size: 120, maxW: 700 });
  label(ctx, 'que el líquido de frenos hierva', M, 400, DIM, prog(t, at(68, 0.8), at(68, 1.3)), { size: 34, spacing: 0, weight: 600 });
  label(ctx, 'y las pastillas sufran fatiga térmica', M, 450, DIM, prog(t, at(68, 2.0), at(68, 2.5)), { size: 34, spacing: 0, weight: 600 });
}

function sBrakeDuct(t, s0, s1) {
  bg(); dots(0.03);
  const d = ease.inOut(prog(t, s0 + 0.4, s0 + 2.4));
  drawPlanNose(t, { cx: 1180, cy: 610, s: 0.5, appear: ease.out(prog(t, s0, s0 + 0.5)), ducts: d, flow: ease.out(prog(t, s0 + 2.0, s0 + 2.8)), heat: lerp(0.8, 0.45, ease.inOut(prog(t, s0 + 3.0, s1))) });
  pin(t, 1180 + 520 * 0.5, 610 - 650 * 0.5, 1560, 190, 'TOMAS FRONTALES', s0 + 0.6, COLD);
  pin(t, 1180 + 640 * 0.5, 610 - 160 * 0.5, 1660, 520, 'CONDUCTOS', s0 + 1.6);
  pin(t, 1180 + 700 * 0.5, 610 + 260 * 0.5, 1660, 900, 'CUBOS', s0 + 2.6, COLOR.yellow);
  side(t, 'EL AIRE FRÍO ES CAPTURADO', ['Del parachoques', 'a los cubos'], s0 + 0.2, { y: 250, size: 88, maxW: 700 });
}

function sVanes(t, s0, s1) {
  bg(); dots(0.03);
  drawVanedDisc(t, { cx: 1260, cy: 560, R: 380, rot: spinRot(t, s0, 0.12), heat: 0.7, cutaway: ease.inOut(prog(t, s0 + 0.4, s0 + 1.6)), flow: ease.out(prog(t, at(72) - 0.4, at(72) + 0.6)), appear: ease.out(prog(t, s0, s0 + 0.5)) });
  label(ctx, 'ALETAS INTERNAS', 1260 + 300, 560 + 440, DIM, prog(t, s0 + 1.4, s0 + 1.9), { size: 22, spacing: 6, weight: 800 });
  side(t, 'EL AIRE GOLPEA EL CENTRO DEL DISCO', ['Fuerza', 'centrífuga'], at(72) - 0.2, { y: 250, size: 110, maxW: 600 });
  label(ctx, 'sale disparado hacia el exterior', M, 500, COLD, prog(t, at(72, 1.6), at(72, 2.1)), { size: 34, spacing: 0, weight: 600 });
}

function sShields(t, s0, s1) {
  bg(); dots(0.03);
  const sh = prog(t, at(73, 1.6), at(73, 2.6));
  drawShieldScene(t, { cx: 1340, cy: 600, s: 0.92, heat: 0.95, shield: sh, waves: ease.out(prog(t, s0 + 0.2, s0 + 0.8)) });
  const P = (x, y) => [1340 + x * 0.92, 600 + y * 0.92];
  pin(t, ...P(-585, -330), P(-585, -440)[0], P(-585, -440)[1], 'DISCO', s0 + 0.4, COLOR.fire);
  pin(t, ...P(-110, 300), P(-110, 420)[0], P(-110, 420)[1], 'TITANIO Y FIBRA DE CARBONO', at(73, 2.4), COLOR.paper);
  pin(t, ...P(200, -260), P(160, -400)[0], P(160, -400)[1], 'PINZA DE ALUMINIO-LITIO', at(73, 3.4), COLOR.red);
  pin(t, ...P(115, 50), P(420, 300)[0], P(420, 300)[1], 'PISTONES', at(74, 1.6));
  label(ctx, 'sin arruinar el tacto hidráulico del pedal', M, 470, COLD, prog(t, at(74, 3.6), at(74, 4.1)), { size: 30, spacing: 0, weight: 600 });
  side(t, 'A ESTO SE LE SUMAN', ['Escudos', 'térmicos'], at(73, 1.0), { y: 250, size: 104, maxW: 560 });
}

// ---------------------------------------------------------------------------
// Cierre.
function sMission(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 1000, gy: 950, s: 0.33 };
  drawRally1(t, { ...o, mode: 'wire', draw: ease.inOut(prog(t, s0 - 0.2, s0 + 1.5)), wheelA: 0.5 });
  // Regla milimétrica a lo largo del coche.
  const { X } = carT(o);
  const p = ease.out(prog(t, s0, s0 + 1.8));
  ctx.save(); ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 2;
  for (let x = -1950; x <= 2190; x += 50) {
    if ((x + 1950) / 4140 > p) break;
    const big = x % 500 === 0;
    ctx.beginPath(); ctx.moveTo(X(x), 1030); ctx.lineTo(X(x), 1030 - (big ? 26 : 12)); ctx.stroke();
  }
  ctx.restore();
  side(t, 'CADA MILÍMETRO TIENE', ['Una misión', 'termodinámica'], s0 + 0.05, { y: 250, size: 96, maxW: 900, colors: [COLOR.paper, COLOR.yellow] });
}

function sRecap(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 980, gy: 900, s: 0.37, wheelRot: -spinRot(t, s0, 0.5) };
  const h1 = ease.out(prog(t, at(77), at(77, 0.5))), h2 = ease.out(prog(t, at(78), at(78, 0.5))), h3 = ease.out(prog(t, at(79, 0.2), at(79, 0.7))), h4 = ease.out(prog(t, at(79, 1.6), at(79, 2.1)));
  drawRally1(t, { ...o, mode: 'xray', louvres: h2 > 0 ? HOTC : null, sideIntake: h3 > 0 ? COLD : null, fenderIntake: h3 > 0 ? COLD : null, scoopEdge: h4 > 0 ? COLD : null, parts: () => {
    drawInternals(t, o, { engine: 0.6, gearbox: 0.5, cabin: 0.4, hybrid: 0.6, diff: 0.6 });
    drawCoreMM(t, o, { ...RAD, ang: TILT, heat: 0.6, appear: 0.35 + 0.65 * h1 });
    if (h2 > 0) [AIR_UP, AIR_UP2].forEach((pts) => flowMM(t, o, pts, { color: HOTC, width: 6, appear: h2 }));
    drawDuct(t, o, smoothMM(SIDE_DUCT), { width: 70, p: h3, flow: h3 });
    drawDuct(t, o, smoothMM(ROOF_DUCT), { width: 64, p: h4, flow: h4 });
  } });
  const { X, Y } = carT(o);
  pin(t, X(1750), Y(380), X(1750) - 60, Y(-80), 'RADIADORES INCLINADOS', at(77), COLOR.yellow);
  pin(t, X(1450), Y(880), X(1450) - 60, Y(1500), 'SALIDAS EN EL CAPÓ', at(78), HOTC);
  pin(t, X(-1620), Y(880), X(-1620) + 60, Y(1600), 'TOMAS EN LAS ALETAS', at(79, 0.2), COLD);
  pin(t, X(-200), Y(1370), X(-200) + 40, Y(1700), 'CONDUCTOS DE TECHO', at(79, 1.6), COLD);
  tag(t, 'LA AERODINÁMICA NO BUSCA SOLO GENERAR AGARRE', M, 980 + 40, at(79, 3.6));
}

function sHero(t, s0, s1) {
  bg(); dots(0.03);
  const o = { cx: 960 + lerp(40, -40, prog(t, s0, s1)), gy: 860, s: 0.36, wheelRot: -spinRot(t, s0, 0.7) };
  const a = ease.out(prog(t, s0, s0 + 0.6));
  for (let k = 0; k < 10; k++) drawStream(t, o, streamline(60 + k * 110), { color: k < 2 ? COLOR.yellow : COLD, width: k < 2 ? 3.5 : 2.5, appear: a * 0.7, speed: 1.4, phase: k * 5, reveal: ease.inOut(prog(t, s0, s0 + 1.6)) });
  drawRally1(t, { ...o, mode: 'solid', louvres: HOTC, sideIntake: COLD, fenderIntake: COLD, scoopEdge: COLD });
  heatHaze(t, carT(o).X(1250), carT(o).X(1650), carT(o).Y(860), 180, a * 0.5, 13);
}

function sChannel(t, s0) {
  bg();
  const lg = A.logo;
  const la = ease.out(prog(t, s0 + 0.1, s0 + 0.8));
  const w = 720, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = la; ctx.drawImage(lg, W / 2 - w / 2, 360 - h / 2, w, h); ctx.restore();
  pill(t, 'Suscríbete', W / 2, 740, at(82) - 0.3, { press: at(82) + 0.4, color: COLOR.red, size: 42 });
  label(ctx, '¿Qué otro sistema oculto del WRC quieres que diseccionemos?', W / 2, 880, DIM, prog(t, at(84) + 0.2, at(84) + 0.7), { size: 40, spacing: 0, weight: 600, align: 'center' });
  label(ctx, 'Nos vemos en el próximo tramo', W / 2, 960, COLOR.paper, prog(t, at(85), at(85) + 0.5), { size: 44, spacing: 0, weight: 700, align: 'center' });
}

// ---------------------------------------------------------------------------
// Lista de montaje: [inicio, plano, transición de entrada].

const SHOTS = [
  [0, sIdent],
  [2.5, kClip({ seg: 'cos', from: 0.0, speed: 0.82, z: [1.0, 1.06], tag: 'EN EL AUTOMOVILISMO DE COMPETICIÓN', tagT: at(0) + 0.3, title: ['La potencia', 'no se pierde solo'], tt: at(1) + 0.2, size: 110, label: 'por falta de gasolina o por un fallo mecánico', labelT: at(1, 1.8) }), 'dissolve'],
  [at(2, -0.25), sEvaporate, 'whip'],
  [cut(3), sConditions, 'cube'],
  [cut(4), kType({ tag: 'EL CALOR SE CONVIERTE EN', tagT: at(4) + 0.1, title: ['El enemigo número uno', 'de la fiabilidad'], tt: at(4) + 0.6, size: 120, extra: (t, s0, s1) => heatHaze(t, 300, 1620, 1080, 600, 0.45 * ease.out(prog(t, s0, s0 + 0.8)), 21) }), 'slices'],
  [cut(5), sDerate, 'cube'],
  [cut(6), sBigRad, 'dissolve'],
  [cut(7), sWar, 'whip'],
  [cut(8), kPhoto3({ img: 'yarisNoche', fx: 0.5, fy: 0.55, yaw: [-0.05, 0.03], dark: 0.42, tag: 'HOY VAMOS A ABRIR', tagT: at(8) + 0.1, title: ['Las entrañas', 'de la refrigeración'], tt: at(8) + 0.9, size: 110, label: 'oculta en los coches de rally', labelT: at(8, 2.2) }), 'wipe'],
  [at(8, 3.0), sXray, 'dissolve'],
  [cut(9), sStreetRad, 'wipe'],
  [cut(12), kClip({ seg: 'p306', from: 0.0, speed: 0.9, tag: 'EN EL WRC, ESA CONFIGURACIÓN CLÁSICA ESTÁ', tagT: at(12) + 0.1, title: ['Prohibida por la', 'física del terreno'], tt: at(13) + 0.6, size: 104 }), 'whip'],
  [cut(14), sTilt, 'cube'],
  [cut(15), kPhoto3({ img: 'pumaPolvo', fx: 0.4, fy: 0.5, yaw: [0.05, -0.02], dark: 0.42, tag: 'LA PRIMERA RAZÓN', tagT: at(15) + 0.1, title: ['Protección', 'contra impactos'], tt: at(15) + 0.6, size: 120, label: 'rocas, montículos y terraplenes', labelT: at(17, 0.8) }), 'slices'],
  [cut(19), sStone, 'cube'],
  [cut(22), sDeflect, 'dissolve'],
  [cut(25), sMassFlow, 'cubeV'],
  [cut(29), kClip({ seg: 'sierra', from: 0.0, speed: 1, tag: 'AQUÍ ES DONDE', tagT: at(29) + 0.1, title: ['Aerodinámica y', 'termodinámica'], tt: at(29) + 0.5, size: 110, label: 'se dan la mano', labelT: at(29, 2.4) }), 'wipe'],
  [cut(30), sEscape, 'whip'],
  [cut(31), sParachute, 'cube'],
  [cut(34), kSplit({ img: 'rejillasCapo', side: 'right', fx: 0.5, fy: 0.5, z: [1.08, 1.0], tag: 'LA SOLUCIÓN DE LOS INGENIEROS', tagT: at(34) + 0.1, title: ['Salidas de aire', 'extractoras'], tt: at(34) + 0.6, size: 92, label: 'situadas sobre el capó', labelT: at(34, 3.6) }), 'slices'],
  [cut(35), kPhoto3({ img: 'cfd', fx: 0.5, fy: 0.5, yaw: [-0.05, 0.03], dark: 0.4, tag: 'NO SON SIMPLES AGUJEROS', tagT: at(35) + 0.1, title: ['Diseñadas', 'milimétricamente'], tt: at(36) + 0.1, size: 120, label: 'aprovechando la velocidad del aire exterior', labelT: at(36, 2.4) }), 'cube'],
  [cut(37), sVenturi, 'dissolve'],
  [at(38, 3.6), sLouvres, 'whip'],
  [cut(39), sPump, 'cube'],
  [cut(40), kClip({ seg: 'puma', from: 0.0, speed: 0.74, tag: 'LA ERA HÍBRIDA · 2022', tagT: at(40) + 0.1, title: ['El problema térmico', 'se multiplicó'], tt: at(41) + 0.1, size: 104 }), 'wipe'],
  [cut(42), kSplit({ img: 'bateria', side: 'right', fx: 0.5, fy: 0.55, z: [1.04, 1.0], tag: 'SUMINISTRADA POR COMPACT DYNAMICS', tagT: at(42, 1.6), title: ['Batería', 'de 3,9 kWh'], tt: at(42) + 0.2, size: 110 }), 'slices'],
  [at(42, 5.8), sHybridHeat, 'cube'],
  [cut(43), kPhoto3({ img: 'vanoMotor', fx: 0.5, fy: 0.5, yaw: [-0.05, 0.03], dark: 0.35, tag: 'EL MORRO DEL COCHE YA ESTÁ', tagT: at(43) + 0.1, title: ['Saturado'], tt: at(43) + 0.5, size: 150 }), 'whip'],
  [at(43, 2.5), sNoseFull, 'dissolve'],
  [cut(45), sMoveRear, 'cube'],
  [cut(46), kPhoto3({ img: 'pumaLateral', fx: 0.45, fy: 0.5, yaw: [0.05, -0.02], dark: 0.4, tag: 'LATERALES Y ALETAS TRASERAS DE LOS RALLY1', tagT: at(46) + 0.1, title: ['Pequeñas tomas', 'de aire discretas'], tt: at(47) + 0.1, size: 110 }), 'slices'],
  [cut(48), sRearDucts, 'cube'],
  [at(49, 3.4), kPhoto3({ img: 'yarisTrasera', fx: 0.4, fy: 0.45, yaw: [-0.05, 0.03], dark: 0.4, tag: 'INTERCAMBIADORES DE CALOR', tagT: at(49, 3.6), title: ['Unidad híbrida', 'e inversor'], tt: at(49, 3.9), size: 110 }), 'dissolve'],
  [cut(50), sThreshold, 'wipe'],
  [cut(53), kPhoto3({ img: 'tomaTecho', fx: 0.5, fy: 0.4, yaw: [-0.05, 0.03], dark: 0.4, tag: 'ESA CARACTERÍSTICA TOMA DE AIRE', tagT: at(53) + 0.1, title: ['En el techo'], tt: at(53) + 1.4, size: 140, label: 'que muchos confunden con una simple ventilación', labelT: at(54, 0.8) }), 'wipe'],
  [cut(55), kType({ tag: 'CUMPLE EN REALIDAD UNA', tagT: at(55) + 0.0, title: ['Doble función'], tt: at(55) + 0.4, size: 180, label: 'de ingeniería crítica', labelT: at(55, 1.6), stripes: true }), 'slices'],
  [cut(56), sPressurize, 'cube'],
  [cut(58), sRoofDuct, 'dissolve'],
  [cut(61), kClip({ seg: 'skoda', from: 2.2, speed: 0.9, tag: 'EL AIRE DEL TECHO ES', tagT: at(61) + 0.1, title: ['El más limpio', 'del coche'], tt: at(61) + 0.4, size: 120 }), 'whip'],
  [at(62, 0.7), sCleanAir, 'cube'],
  [cut(64), sDiffCool, 'dissolve'],
  [cut(66), kClip({ seg: 'noche', from: 0.0, speed: 0.8, tag: 'EL SISTEMA DE FRENOS VIVE EN', tagT: at(66, 1.6), title: ['Un infierno', 'constante'], tt: at(67) + 0.1, size: 130 }), 'wipe'],
  [at(67, 1.6), sDisc800, 'whip'],
  [cut(68), sFade, 'cube'],
  [cut(69), kPhoto3({ img: 'ductoFreno', fx: 0.3, fy: 0.5, yaw: [0.05, -0.02], dark: 0.4, tag: 'LOS INGENIEROS DISEÑAN', tagT: at(69) + 0.1, title: ['Una canalización', 'invisible'], tt: at(69) + 0.8, size: 110, label: 'desde el exterior', labelT: at(69, 2.8) }), 'slices'],
  [at(70, 0.1), sBrakeDuct, 'cube'],
  [at(70, 6.6), kPhoto3({ img: 'ductoManguera', fx: 0.4, fy: 0.5, yaw: [-0.05, 0.03], dark: 0.4, tag: 'CONDUCTOS DEDICADOS EXCLUSIVAMENTE', tagT: at(70, 6.8), title: ['A los cubos', 'de las ruedas'], tt: at(70, 7.0), size: 110 }), 'dissolve'],
  [cut(71), sVanes, 'whip'],
  [cut(73), sShields, 'cube'],
  [cut(75), kPhoto3({ img: 'alerones', fx: 0.5, fy: 0.4, yaw: [-0.05, 0.03], dark: 0.4, tag: 'EN EL WRC', tagT: at(75) + 0.1, title: ['Cada milímetro', 'de la carrocería'], tt: at(76) - 0.1, size: 120 }), 'wipe'],
  [at(76, 1.6), sMission, 'dissolve'],
  [cut(77), sRecap, 'dissolve'],
  [cut(80), kClip({ seg: 'bmw', from: 0.0, speed: 0.92, tag: 'SINO GOBERNAR', tagT: at(80) + 0.1, title: ['El flujo de aire', 'invisible'], tt: at(80, 0.9), size: 120, label: 'para mantener vivos los 500 caballos del motor', labelT: at(80, 3.2) }), 'whip'],
  [cut(81), sHero, 'dissolve'],
  [cut(82), sChannel, 'wipe'],
];

// Ventanas de uso de cada tramo de vídeo: para cargar sus fotogramas y para que la mezcla
// coloque el sonido real del coche (y baje la música) mientras se ven.
export const CLIP_USE = (() => {
  const out = [];
  SHOTS.forEach(([s0, fn], i) => {
    const s1 = SHOTS[i + 1]?.[0] ?? DURATION;
    if (fn.seg) out.push([s0 - 0.6, s1 + 0.6, fn.seg, s0, s1, fn.from ?? 0, fn.speed ?? 1]);
  });
  return out;
})();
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
export const HITS = [cut(9), cut(29), cut(40), cut(53), cut(66), cut(75)];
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
