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
export const CLIP_N = { llegada: 271, acerca: 229, motor: 180, onboard: 181, volante: 211, final: 307, emblema: 49 };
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
// ---------------------------------------------------------------------------
// La brida retráctil en sección (mm, eje del turbo horizontal; x hacia el compresor, r radial). Se dibuja la sección
// completa (mitad superior y su simétrica). Geometría según los esquemas del cliente: brida de 34 mm dentro de un
// casquillo deslizante de 50/55 mm, alojado en una carcasa de 60 mm; tres arandelas Belleville detrás del casquillo;
// la manguera de goma lleva un borde rígido que, al apretar la abrazadera, empuja el conjunto 5 mm hacia el compresor.
const BR = { lip: [-30, -24], seat: 26, bore: 30, sleeveIn: 25, sleeveOut: 27.5, flangeR: 29.4, throat: 17, travel: 5 };
const ALU_B = '#7E838A', ALU_B2 = '#62666C', STEEL_L = '#B9BDC2', RUBBER_B = '#202226';
function bP(o, x, r) { return [o.cx + x * o.s, o.cy - r * o.s]; }
function bPath(o, pts, close = true, sign = 1) {
  ctx.beginPath();
  pts.forEach(([x, r], i) => { const [X, Y] = bP(o, x, r * sign); i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
  if (close) ctx.closePath();
}
// Pieza maciza en sección: relleno, rayado de corte y contorno, en las dos mitades.
function bSolid(o, pts, fill, { hatchA = 0.16, a = 1, stroke = 'rgba(232,233,230,0.7)', dx = 0 } = {}) {
  const P = dx ? pts.map(([x, r]) => [x + dx, r]) : pts;
  for (const sg of [1, -1]) {
    ctx.save(); ctx.globalAlpha *= a;
    bPath(o, P, true, sg); ctx.fillStyle = fill; ctx.fill();
    if (hatchA > 0) hatch(ctx, () => bPath(o, P, true, sg), 12, hatchA);
    bPath(o, P, true, sg); ctx.strokeStyle = stroke; ctx.lineWidth = 1.6; ctx.stroke();
    ctx.restore();
  }
}

// Perfil interior de la brida (venturi de 34 mm de garganta) referido al frente del casquillo.
const VENTURI = (() => {
  const out = [];
  for (let i = 0; i <= 24; i++) { const u = i / 24; const x = -24 + u * 18; out.push([x, lerp(24.2, BR.throat, ease.out(u))]); }
  for (let i = 1; i <= 24; i++) { const u = i / 24; const x = -6 + u * 46; out.push([x, lerp(BR.throat, 24.6, ease.inOut(u))]); }
  return out;
})();

// opt: slide 0..1 (5 mm hacia el compresor), hose 0..1 (manguera montada), clamp 0..1, flow (aire legal), extra (aire por fuera),
// explode 0..1 (despiece), gauge (posición x de la punta del calibre o null), seal 0..1, spin (ángulo del compresor), stuck (holgura que queda).
function drawBrida(t, o, opt = {}) {
  const { slide = 0, hose = 1, clamp: cl = 1, flow = 0, extra = 0, explode = 0, gauge = null, seal = 0, spin = 0, a = 1, washersHL = 0, labels = 0 } = opt;
  const c = ctx;
  const d = BR.travel * clamp(slide);
  const ex = ease.inOut(clamp(explode));
  const hoseX = -lerp(0, 1, 1 - clamp(hose)) * 150 - ex * 120;   // la manguera se retira hacia la izquierda
  const sleeveX = d - ex * 40;
  const washX = d * 0.5 + ex * 40;
  c.save(); c.globalAlpha *= a; c.lineJoin = 'round';

  // --- Carcasa del compresor y tubo de entrada (fija) ---
  // Tubo de doble pared: labio delantero (asiento), pared exterior y hombro trasero.
  bSolid(o, [[-30, BR.seat], [-24, BR.seat], [-24, BR.bore], [66, BR.bore], [66, 27.4], [72, 27.4], [72, 37], [-30, 37]], ALU_B);
  // Cubierta del compresor: envolvente del rodete, difusor y voluta.
  bSolid(o, [[72, 27.4], [80, 26.2], [92, 25.6], [104, 26.6], [112, 30], [116, 44], [150, 44], [150, 74], [132, 78], [112, 74], [96, 58], [86, 40], [72, 37]], ALU_B2);
  // Voluta (sección del caracol).
  for (const sg of [1, -1]) { const [X, Y] = bP(o, 132, 58 * sg); c.fillStyle = COLOR.ink; c.beginPath(); c.arc(X, Y, 12 * o.s, 0, Math.PI * 2); c.fill(); c.strokeStyle = 'rgba(232,233,230,0.6)'; c.lineWidth = 1.5; c.stroke(); }

  // --- Rodete del compresor (vista meridional con álabes que giran) ---
  for (const sg of [1, -1]) {
    c.save();
    bPath(o, [[84, 4], [96, 8], [108, 16], [113, 22], [113, 29], [104, 26.2], [92, 25.2], [84, 25.2]], true, sg);
    c.fillStyle = '#9EA3A9'; c.fill();
    c.clip();
    c.strokeStyle = 'rgba(11,12,14,0.55)'; c.lineWidth = 2;
    for (let k = 0; k < 7; k++) { const ph = ((spin / (Math.PI * 2) * 7 + k) % 7) / 7; const x = 84 + ph * 30; c.beginPath(); const [x0, y0] = bP(o, x, 2 * sg), [x1, y1] = bP(o, x + 6, 30 * sg); c.moveTo(x0, y0); c.lineTo(x1, y1); c.stroke(); }
    c.restore();
  }
  { const [X0, Y0] = bP(o, 80, 0); c.fillStyle = '#55595F'; c.fillRect(X0, Y0 - 5 * o.s, 40 * o.s, 10 * o.s); }

  // --- Arandelas Belleville (tres conos alternos) entre el casquillo y el hombro de la carcasa ---
  {
    const x0 = 54 + sleeveX, x1 = 66 + (ex * 60), L = x1 - x0 - 1;
    for (let i = 0; i < 3; i++) {
      const xa = x0 + 0.5 + (i * L) / 3, xb = xa + L / 3 - 1.2;
      const flip = i % 2 === 0;
      for (const sg of [1, -1]) {
        c.save();
        const p0 = bP(o, flip ? xa : xb, 25.6 * sg), p1 = bP(o, flip ? xb : xa, 29.6 * sg);
        c.strokeStyle = washersHL > 0 ? `rgba(215,38,45,${0.6 + 0.4 * washersHL})` : '#C9CDD2'; c.lineWidth = 1.6 * o.s; c.lineCap = 'round';
        c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(p1[0], p1[1]); c.stroke();
        c.restore();
      }
    }
  }

  // --- Casquillo deslizante con la brida de 34 mm (sale hacia delante en el despiece) ---
  bSolid(o, [[-24, BR.sleeveIn], [54, BR.sleeveIn], [54, 29], [48, 29], [48, BR.sleeveOut], [-20, BR.sleeveOut], [-20, BR.flangeR], [-24, BR.flangeR]], STEEL_L, { dx: sleeveX });
  bSolid(o, [...VENTURI, [40, BR.sleeveIn], [-24, BR.sleeveIn]], COLOR.yellow, { dx: sleeveX, hatchA: 0.1, stroke: 'rgba(11,12,14,0.5)' });

  // --- Precinto de la FIA: alambre por dos orejetas de la carcasa y sello de plomo ---
  if (seal > 0) {
    c.save(); c.globalAlpha *= seal;
    const [a0, b0] = bP(o, -20, 37), [a1, b1] = bP(o, 20, 37);
    c.fillStyle = ALU_B; c.fillRect(a0 - 8, b0 - 22, 16, 22); c.fillRect(a1 - 8, b1 - 22, 16, 22);
    c.strokeStyle = '#C9CDD2'; c.lineWidth = 2; c.beginPath(); c.moveTo(a0, b0 - 12); c.quadraticCurveTo((a0 + a1) / 2, b0 - 70, a1, b1 - 12); c.stroke();
    const mx = (a0 + a1) / 2, my = b0 - 52;
    c.fillStyle = '#8C9096'; c.beginPath(); c.arc(mx, my, 16, 0, Math.PI * 2); c.fill(); c.strokeStyle = COLOR.paper; c.lineWidth = 2; c.stroke();
    c.restore();
  }

  // --- Manguera de goma (corrugada) con su borde rígido interior y la abrazadera ---
  if (hose > 0 || explode > 0) {
    const hx = hoseX + d;
    // Borde rígido segmentado (el que empuja el casquillo): dientes con huecos para el aire.
    for (let k = 0; k < 6; k++) bSolid(o, [[-118 + k * 16, 23], [-108 + k * 16, 23], [-108 + k * 16, 25.4], [-118 + k * 16, 25.4]], '#6B6F75', { dx: hx + 94, hatchA: 0, stroke: 'rgba(232,233,230,0.4)' });
    bSolid(o, [[-120, 23], [-24, 23], [-24, 23.8], [-120, 23.8]], '#6B6F75', { dx: hx, hatchA: 0, stroke: 'rgba(232,233,230,0.35)' });
    // Goma corrugada.
    const outer = []; for (let x = -170; x <= -8; x += 2) { const corr = x < -46 ? 3.2 * Math.max(0, Math.sin((x + 170) * 0.42)) : 0; outer.push([x, 43 + corr]); }
    bSolid(o, [[-170, 37], [-8, 37], ...outer.reverse()], RUBBER_B, { dx: hx, hatchA: 0.05, stroke: 'rgba(232,233,230,0.45)' });
    // Abrazadera metálica tipo «jubilee»: banda, alojamiento del tornillo y tornillo.
    const tight = clamp(cl);
    bSolid(o, [[-22, 43], [-12, 43], [-12, 45.5], [-22, 45.5]], '#C9CDD2', { dx: hx, hatchA: 0 });
    const [sx, sy] = bP(o, -17 + hx, 45.5);
    c.fillStyle = '#A9AEB4'; rr(c, sx - 7 * o.s, sy - 7 * o.s, 14 * o.s, 7 * o.s, 2); c.fill();
    c.save(); c.translate(sx, sy - 9 * o.s); c.rotate(tight * Math.PI * 6);
    c.fillStyle = '#D9D8D2'; c.beginPath(); c.arc(0, 0, 3.2 * o.s, 0, Math.PI * 2); c.fill();
    c.strokeStyle = '#2A2D31'; c.lineWidth = 2; c.beginPath(); c.moveTo(-2.4 * o.s, 0); c.lineTo(2.4 * o.s, 0); c.stroke();
    c.restore();
  }

  // --- Calibre pasa / no pasa (tampón de 34 mm) que entra por la boca ---
  if (gauge != null) {
    const gx = gauge;
    for (const [x0, x1, r, col] of [[gx - 40, gx, 16.9, '#D9D8D2'], [gx - 70, gx - 40, 17.4, '#9EA3A9'], [gx - 170, gx - 70, 9, '#55595F']]) {
      const [X0, Y0] = bP(o, x0, r), [X1, Y1] = bP(o, x1, -r);
      c.fillStyle = col; c.fillRect(X0, Y0, X1 - X0, Y1 - Y0); c.strokeStyle = 'rgba(11,12,14,0.5)'; c.lineWidth = 1.5; c.strokeRect(X0, Y0, X1 - X0, Y1 - Y0);
    }
  }

  // --- Flujos: aire legal por la garganta (azul) y aire extra por la ranura anular (rojo) ---
  if (flow > 0) {
    for (const r0 of [-12, -6, 0, 6, 12]) {
      const pts = [[-170, r0 * 1.7], [-60, r0 * 1.5], [-6 + sleeveX, r0 * 0.95], [40 + sleeveX, r0 * 1.3], [84, r0 * 1.6], [104, r0 * 1.9]];
      flowLine(poly(pts.map(([x, r]) => bP(o, x, r))), t, { color: COLOR.blue, width: 4, amount: flow, speed: 0.9, dash: [18, 16], offset: r0 * 3 });
    }
  }
  if (extra > 0 && d > 0.3) {
    for (const sg of [1, -1]) {
      const g = d / BR.travel;
      const pts = [[-150, 20.5 * sg], [-40 + d, 21.5 * sg], [-28 + d, 24.4 * sg], [-24 + d * 0.5, 26.8 * sg], [-18 + d, 28.7 * sg], [46 + d, 28.7 * sg], [60, 28.2 * sg], [76, 26 * sg], [92, 22 * sg], [104, 20 * sg]];
      flowLine(poly(pts.map(([x, r]) => bP(o, x, r))), t, { color: COLOR.red, width: 4, amount: extra * g, speed: 1.1, dash: [14, 12] });
    }
  }
  c.restore();
  return { d };
}

// Arandela Belleville en sección y en perspectiva: cono que se aplana con la carga (h: 0..1 de aplastamiento).
function drawBelleville(t, { cx, cy, R = 160, r = 70, h = 0, a = 1, tilt = 0.32, col = '#B9BDC2' } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  const H = 34 * (1 - h);
  // Perspectiva: dos elipses (borde exterior abajo, interior arriba) unidas por el cono.
  const ry = (x) => x * tilt;
  c.fillStyle = '#2A2D31';
  c.beginPath(); c.ellipse(cx, cy, R, ry(R), 0, 0, Math.PI); c.lineTo(cx - R, cy + 10); c.ellipse(cx, cy + 10, R, ry(R), 0, Math.PI, 0, true); c.closePath(); c.fill();
  const g = c.createLinearGradient(cx - R, 0, cx + R, 0);
  g.addColorStop(0, '#6E7379'); g.addColorStop(0.45, '#D9DCE0'); g.addColorStop(1, '#7A7F86');
  c.fillStyle = g;
  c.beginPath(); c.ellipse(cx, cy, R, ry(R), 0, 0, Math.PI * 2); c.ellipse(cx, cy - H, r, ry(r), 0, 0, Math.PI * 2, true); c.fill('evenodd');
  c.strokeStyle = 'rgba(11,12,14,0.35)'; c.lineWidth = 1.5; c.beginPath(); c.ellipse(cx, cy - H, r, ry(r), 0, 0, Math.PI * 2); c.stroke();
  c.beginPath(); c.ellipse(cx, cy, R, ry(R), 0, 0, Math.PI * 2); c.stroke();
  c.restore();
}

// Curva fuerza–deformación de una Belleville (no lineal, casi plana cerca del aplastamiento).
const bellevilleF = (u) => { const s = u * 1.0; return clamp(1.9 * s * ((1 - s) * (1 - s / 2) + 0.55) / 1.06); };

// Tobera convergente–divergente: el número de Mach crece hasta 1 en la garganta.
function drawNozzle(t, { cx, cy, L = 900, Rin = 170, Rt = 70, a = 1, mach = 1, k = 1 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  const prof = (u) => u < 0.45 ? lerp(Rin, Rt, ease.inOut(u / 0.45)) : lerp(Rt, Rin * 0.9, ease.inOut((u - 0.45) / 0.55));
  // Relleno del fluido con el Mach (azul a ámbar en la garganta).
  const N = 120;
  for (let i = 0; i < N; i++) {
    const u = i / N, x = cx - L / 2 + u * L, r = prof(u);
    const m = mach * (u < 0.45 ? Math.pow(u / 0.45, 1.6) : 1 - 0.25 * (u - 0.45));
    const col = m >= 0.98 ? COLOR.yellow : `rgba(127,180,221,${0.25 + 0.5 * m})`;
    c.fillStyle = col; c.fillRect(x, cy - r, L / N + 1, 2 * r);
  }
  c.strokeStyle = COLOR.paper; c.lineWidth = 4;
  for (const sg of [1, -1]) { c.beginPath(); for (let i = 0; i <= N; i++) { const u = i / N; const x = cx - L / 2 + u * L; const y = cy - sg * prof(u); i ? c.lineTo(x, y) : c.moveTo(x, y); } c.stroke(); }
  // Partículas de aire que aceleran (espaciado ∝ velocidad).
  c.fillStyle = 'rgba(232,233,230,0.85)';
  for (let lane = -2; lane <= 2; lane++) {
    let u = ((t * 0.12 * k) % 0.06);
    while (u < 1) {
      const x = cx - L / 2 + u * L, r = prof(u) * (lane / 2.6);
      c.beginPath(); c.arc(x, cy - r, 3.5, 0, Math.PI * 2); c.fill();
      const v = u < 0.45 ? 0.3 + 0.7 * (u / 0.45) : 1;
      u += 0.03 * v + 0.012;
    }
  }
  c.restore();
  return { throatX: cx - L / 2 + 0.45 * L };
}
// ---------------------------------------------------------------------------
// Escenas: apertura, la física del estrangulamiento y la trampa.

// Cámara sobre la brida: centra el punto (x, r) de la pieza en (sx, sy) con escala s px/mm.
const bCam = (x, r, sx, sy, s) => ({ cx: sx - x * s, cy: sy + r * s, s });
const lerpCam = (A, B, u) => ({ cx: lerp(A.cx, B.cx, u), cy: lerp(A.cy, B.cy, u), s: lerp(A.s, B.s, u) });
const SPIN = (t) => t * 9;

function sIdent(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, 0.05, 0.7)) * (1 - ease.inOut(prog(t, s1 - 0.45, s1)));
  const w = 760, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a;
  zoomAbout(lerp(1.05, 1.0, ease.outExpo(prog(t, 0.05, 2.4))));
  ctx.drawImage(lg, W / 2 - w / 2, 350 - h / 2, w, h);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 1 - ease.inOut(prog(t, s1 - 0.45, s1));
  revealText(ctx, 'La trampa mecánica más brillante', W / 2, 770, FONT.display(800, 96), COLOR.paper, prog(t, at(0) - 0.05, at(0) + 0.7), { align: 'center', stagger: 0.012 });
  revealText(ctx, 'de la historia del automovilismo', W / 2, 878, FONT.display(800, 96), COLOR.paper, prog(t, at(0) + 1.3, at(0) + 2.0), { align: 'center', stagger: 0.012 });
  ctx.restore();
  stripesH(ctx, 936, 10, prog(t, at(0) + 1.8, at(0) + 2.5), prog(t, s1 - 0.5, s1 - 0.1), { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// «Durante casi treinta años… la trampa más sofisticada, elegante y audaz.»
function sConsensus(t, s0, s1) {
  bg(); dots(0.03);
  const n = Math.round(30 * ease.outExpo(prog(t, s0 + 0.2, s0 + 1.6)));
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.3));
  counter(n, M - 8, 520, 300, COLOR.paper, 'left', 2); ctx.restore();
  label(ctx, 'años', M + 380, 520, DIM, prog(t, s0 + 0.8, s0 + 1.3), { size: 64, spacing: 0, weight: 700 });
  tag(t, 'UN CONSENSO UNÁNIME', M, 240, at(4, 0.2));
  label(ctx, 'ingenieros · pilotos · directores de equipo', M, 620, DIM, prog(t, at(5, 0), at(5, 0.5)), { size: 38, spacing: 0, weight: 600 });
  const words = [['Sofisticada', at(6, -0.4)], ['Elegante', at(6, 0.2)], ['Audaz', at(6, 0.7)]];
  ctx.save(); ctx.font = FONT.display(800, 96); let xx = M;
  const xs = words.map(([w]) => { const x0 = xx; xx += ctx.measureText(w).width + 80; return x0; }); ctx.restore();
  words.forEach(([w, t0], i) => revealText(ctx, w, xs[i], 860, FONT.display(800, 96), i === 2 ? COLOR.yellow : COLOR.paper, prog(t, t0, t0 + 0.6), { stagger: 0.02 }));
}

// «No utilizó electrónica oculta, ni software reprogramable, ni combustibles exóticos.»
function sNoElec(t, s0, s1) {
  bg(); dots(0.03);
  const items = [['Electrónica oculta', at(7, 0.3)], ['Software reprogramable', at(8, 0.2)], ['Combustibles exóticos', at(9, 0.2)]];
  items.forEach(([w, t0], i) => {
    const y = 420 + i * 170;
    revealText(ctx, w, M, y, FONT.display(700, 96), COLOR.paper, prog(t, t0 - 0.3, t0 + 0.3), { stagger: 0.012 });
    const sp = ease.inOut(prog(t, t0 + 0.5, t0 + 0.9));
    if (sp > 0) {
      ctx.save(); ctx.font = FONT.display(700, 96); const wd = ctx.measureText(w).width;
      ctx.fillStyle = COLOR.red; ctx.fillRect(M - 10, y - 36, (wd + 20) * sp, 10); ctx.restore();
    }
  });
  tag(t, 'NO UTILIZÓ', M, 260, s0 + 0.1);
}

// El Celica ST205: dibujo que se traza y se rellena.
function sHeroCelica(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = camAt(1270, 0, lerp(1000, 1040, u), 860, lerp(0.34, 0.36, u));
  const d = prog(t, s0 + 0.1, s0 + 1.8);
  if (d < 1) drawCelica(t, o, { mode: 'wire', draw: ease.inOut(d) });
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 1.4, s0 + 2.2)); drawCelica(t, o, { mode: 'solid' }); ctx.restore();
  tag(t, 'TOYOTA CELICA GT-FOUR · 1995', M, 210, s0 + 0.4);
  lines(t, ['Puro ingenio mecánico'], M, 320, 104, 100, s0 + 0.5, { maxW: 1200 });
  label(ctx, 'suizo-alemán', M, 400, DIM, prog(t, s0 + 1.4, s0 + 1.9), { size: 40, spacing: 0, weight: 600 });
}

// Teaser del mecanismo: la brida retrocede 5 mm y vuelve en cuanto se toca.
function sTeaser(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-10, 0, 1180, 730, 4.4);
  const back = at(12, 0.3);
  const sl = t < back ? ease.inOut(prog(t, s0 + 1.2, s0 + 2.6)) : 1 - ease.outExpo(prog(t, back + 1.4, back + 1.7));
  const hose = t < back + 1.2 ? 1 : 1 - ease.inOut(prog(t, back + 1.2, back + 1.5));
  drawBrida(t, o, { slide: sl, hose, flow: 0.8, extra: 1, spin: SPIN(t), seal: 0.9 });
  const [x0, y0] = bP(o, -24, 30), [x1] = bP(o, -24 + 5 * sl, 30);
  if (sl > 0.02) { dimLine(x0, x1, y0 - 120, ease.out(prog(t, s0 + 1.4, s0 + 1.9)), COLOR.red, `${(5 * sl).toFixed(0)} MM`); }
  tag(t, 'MUELLES INVISIBLES', M, 200, s0 + 0.2);
  if (t < back) lines(t, ['La brida retrocede', 'cinco milímetros'], M, 300, 96, 92, s0 + 0.4, { exit: [back - 0.4, back], maxW: 900 });
  else lines(t, ['Y vuelve a su', 'posición legal'], M, 300, 96, 92, back + 0.05, { maxW: 900, colors: [COLOR.paper, COLOR.yellow] });
}

// Grupo B prohibido en 1986: llega el Grupo A.
function sEras(t, s0, s1) {
  bg(); dots(0.03);
  const y = 620, x0 = M, x1 = W - M;
  const p = ease.inOut(prog(t, s0 + 0.2, s0 + 1.6));
  ctx.fillStyle = 'rgba(232,233,230,0.25)'; ctx.fillRect(x0, y, (x1 - x0) * p, 3);
  const mk = (x, str, sub, t0, col) => {
    const a = ease.outExpo(prog(t, t0, t0 + 0.5)); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(x, y + 1, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    label(ctx, str, x, y - 50, col, a, { size: 64, spacing: 0, weight: 800, align: 'center' });
    label(ctx, sub, x, y + 70, DIM, a, { size: 26, spacing: 6, weight: 700, align: 'center' });
  };
  mk(x0 + 260, 'Grupo B', 'EL SALVAJE', s0 + 0.4, COLOR.paper);
  mk(W / 2, '1986', 'PROHIBIDO', at(16, 1.2), COLOR.red);
  mk(x1 - 260, 'Grupo A', 'NUEVA ERA', at(17, 0.8), COLOR.yellow);
  tag(t, 'EL MUNDIAL DE RALLYS', M, 250, s0 + 0.1);
}

// 600 CV ingobernables: la brida pone el techo.
function s600(t, s0, s1) {
  bg(); dots(0.03);
  const x0 = M, w = W - 2 * M, y = 640, h = 80;
  const p = ease.out(prog(t, s0 + 0.3, s0 + 1.8));
  ctx.fillStyle = 'rgba(232,233,230,0.1)'; ctx.fillRect(x0, y, w, h);
  ctx.fillStyle = COLOR.red; ctx.fillRect(x0, y, w * p, h);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.6, s0 + 1.2)); counter(600 * p, x0, y - 40, 150, COLOR.paper); ctx.restore();
  label(ctx, 'CV', x0 + 300, y - 40, DIM, prog(t, s0 + 1.0, s0 + 1.4), { size: 48, spacing: 0, weight: 700 });
  // La regla de hierro: un tope de acero corta la barra.
  const cap = ease.outExpo(prog(t, at(19, 0.2), at(19, 0.8)));
  if (cap > 0) {
    const xc = x0 + w * 0.5;
    ctx.save(); ctx.globalAlpha = cap; ctx.fillStyle = 'rgba(11,12,14,0.8)'; ctx.fillRect(xc, y - 10, x0 + w - xc, h + 20);
    ctx.fillStyle = COLOR.yellow; ctx.fillRect(xc - 6, y - 60 + (1 - cap) * -80, 12, h + 120); ctx.restore();
    label(ctx, 'BRIDA RESTRICTORA', xc + 24, y - 30, COLOR.yellow, cap, { size: 24, spacing: 7, weight: 800 });
  }
  tag(t, 'PARA EVITARLO', M, 260, s0 + 0.1);
  lines(t, ['Potencias ingobernables'], M, 370, 96, 92, s0 + 0.2, { maxW: 1400 });
}

// Todo el aire pasa por la brida, justo delante del compresor.
function sAirPath(t, s0, s1) {
  bg(); dots(0.03);
  const y = 600;
  const nodes = [[260, 'FILTRO'], [620, 'BRIDA'], [960, 'COMPRESOR'], [1320, 'INTERCOOLER'], [1680, 'MOTOR']];
  const p = prog(t, s0 + 0.2, s0 + 3.0);
  ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.3)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(140, y); ctx.lineTo(lerp(140, 1800, ease.inOut(p)), y); ctx.stroke(); ctx.restore();
  flowLine(poly([[140, y], [1800, y]]), t, { color: COLOR.blue, width: 8, amount: ease.out(prog(t, s0 + 1.0, s0 + 2.0)), speed: 0.7 });
  nodes.forEach(([x, nm], i) => {
    const a = ease.outExpo(prog(t, s0 + 0.3 + i * 0.35, s0 + 0.8 + i * 0.35));
    const hl = i === 1;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = hl ? COLOR.yellow : COLOR.ink2; ctx.strokeStyle = hl ? COLOR.yellow : COLOR.paper; ctx.lineWidth = 3;
    if (i === 2) { ctx.beginPath(); ctx.arc(x, y, 70, 0, Math.PI * 2); ctx.fill(); ctx.stroke(); drawWheel(SPIN(t), 0, x, y, 54, a, { housing: false, blades: 10 }); }
    else if (hl) { rr(ctx, x - 22, y - 80, 44, 160, 8); ctx.fill(); }
    else { rr(ctx, x - 90, y - 60, 180, 120, 12); ctx.fill(); ctx.stroke(); }
    ctx.restore();
    label(ctx, nm, x, y + 130, hl ? COLOR.yellow : DIM, a, { size: 22, spacing: 6, weight: 800, align: 'center' });
  });
  tag(t, 'LA REGLA DE HIERRO', M, 230, s0 + 0.1);
  lines(t, ['Todo el aire, por la brida'], M, 330, 96, 92, s0 + 0.3, { maxW: 1500 });
}

// De 38 a 34 mm: el agujero se cierra.
function s3834(t, s0, s1) {
  bg(); dots(0.03);
  const cx = 1300, cy = 580, k = 9;
  const sh = ease.inOut(prog(t, at(23, 1.2), at(23, 3.0)));
  const D = lerp(38, 34, sh);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.5));
  ctx.fillStyle = '#3A3D42'; ctx.beginPath(); ctx.arc(cx, cy, 300, 0, Math.PI * 2); ctx.fill();
  hatch(ctx, () => { ctx.beginPath(); ctx.arc(cx, cy, 300, 0, Math.PI * 2); ctx.arc(cx, cy, D / 2 * k, 0, Math.PI * 2, true); }, 14, 0.14);
  ctx.fillStyle = COLOR.ink; ctx.beginPath(); ctx.arc(cx, cy, D / 2 * k, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, D / 2 * k, 0, Math.PI * 2); ctx.stroke();
  if (sh > 0) { ctx.setLineDash([8, 8]); ctx.strokeStyle = 'rgba(232,233,230,0.5)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, 19 * k, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
  dimLine(cx - D / 2 * k, cx + D / 2 * k, cy + 340, ease.out(prog(t, s0 + 0.4, s0 + 0.9)), COLOR.yellow, `Ø ${D.toFixed(0)} MM`);
  tag(t, '1995 · LA FIA ENDURECE LA NORMA', M, 380, s0 + 0.1);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.3, s0 + 0.8)); ctx.font = FONT.display(800, 190); ctx.fillStyle = COLOR.paper; ctx.fillText(`${D.toFixed(0)}`, M - 8, 600); ctx.restore();
  label(ctx, 'milímetros de diámetro interior', M, 680, DIM, prog(t, s0 + 0.6, s0 + 1.1), { size: 38, spacing: 0, weight: 600 });
  label(ctx, 'apenas cuatro menos', M, 750, COLOR.red, prog(t, at(24, -0.6), at(24, -0.1)), { size: 44, spacing: 0, weight: 700 });
}

// Flujo estrangulado: Mach 1 en la garganta.
function sChoke(t, s0, s1) {
  bg(); dots(0.03);
  const mach = ease.inOut(prog(t, s0 + 0.5, s0 + 3.0));
  const { throatX } = drawNozzle(t, { cx: 1180, cy: 600, L: 1100, Rin: 200, Rt: 80, mach, k: 1 + mach, a: ease.out(prog(t, s0, s0 + 0.5)) });
  const mp = prog(t, s0 + 2.6, s0 + 3.1);
  label(ctx, 'MACH 1', throatX, 360, COLOR.yellow, mp, { size: 34, spacing: 8, weight: 800, align: 'center' });
  label(ctx, 'GARGANTA DE 34 MM', throatX, 860, DIM, prog(t, s0 + 1.0, s0 + 1.5), { size: 22, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'DINÁMICA DE FLUIDOS', M, 180, s0 + 0.1);
  lines(t, ['Flujo estrangulado'], M, 280, 96, 92, at(26, 0.2), { maxW: 1300 });
  label(ctx, 'choked flow', M, 350, DIM, prog(t, at(26, 2.6), at(26, 3.1)), { size: 40, spacing: 0, weight: 600 });
}

// Caudal frente a presión del turbo: la curva se aplana en Mach 1.
function sChokeGraph(t, s0, s1) {
  bg(); dots(0.03);
  const x = 860, y = 300, w = 900, h = 480;
  axes(x, y, w, h, prog(t, s0 + 0.1, s0 + 0.6), { xl: 'PRESIÓN DEL TURBO · REVOLUCIONES', yl: 'CAUDAL DE AIRE' });
  const f = (u) => 0.82 * (1 - Math.exp(-u * 5.5)) / (1 - Math.exp(-5.5 * 0.45)) * (u < 0.45 ? 1 : 0) + (u >= 0.45 ? 0.82 : 0);
  const ideal = (u) => clamp(u * 1.9 * 0.82 / 0.9);
  plot(x, y, w, h, ideal, prog(t, s0 + 0.6, s0 + 2.0), 'rgba(232,233,230,0.35)', 4, { dash: [10, 10] });
  plot(x, y, w, h, f, prog(t, s0 + 0.8, s0 + 2.6), COLOR.yellow, 6);
  refLine(x, y + h * 0.18, x + w, y + h * 0.18, prog(t, s0 + 2.4, s0 + 2.9), COLOR.red, 'NI UNA MOLÉCULA MÁS', { size: 22, align: 'right', dx: -10, dy: -14 });
  side(t, 'MACH 1 EN EL CUELLO DE BOTELLA', ['Da igual cuánto', 'aumentes la presión'], s0 + 0.3, { y: 460, size: 80, maxW: 640 });
}

// El calibre pasa / no pasa entra en la brida de 34 mm.
function sGauge(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-20, 0, 1180, 720, 4.6);
  const g = lerp(-190, -6, ease.inOut(prog(t, s0 + 0.8, s0 + 3.0)));
  drawBrida(t, o, { hose: 0, gauge: g, seal: 1, spin: 0 });
  pin(t, ...bP(o, g - 20, 16.9), bP(o, g - 20, 16.9)[0], 420, 'PASA', s0 + 1.6, COLOR.paper, 'center');
  pin(t, ...bP(o, g - 55, -17.4), bP(o, g - 55, -17.4)[0], 1010, 'NO PASA', s0 + 1.9, COLOR.paper, 'center');
  tag(t, 'EN CADA VERIFICACIÓN', M, 200, s0 + 0.1);
  lines(t, ['Calibre pasa-no pasa'], M, 300, 96, 92, s0 + 0.3, { maxW: 1200 });
}

// «Haciendo que el aire rodeara la brida por fuera.»
function sAround(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(10, 0, 1120, 730, 4.4);
  drawBrida(t, o, { slide: 1, flow: 0.35, extra: ease.out(prog(t, s0 + 0.4, s0 + 1.2)), spin: SPIN(t) });
  tag(t, 'LA RESPUESTA', M, 200, s0 + 0.1);
  lines(t, ['Que el aire rodeara', 'la brida por fuera'], M, 300, 96, 92, s0 + 0.2, { maxW: 1000, colors: [COLOR.paper, COLOR.red] });
}

// A simple vista: carcasa estándar, brida de 34 mm soldada y precintada.
function sLegal(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = lerpCam(bCam(0, 0, 1120, 730, 4.2), bCam(-10, 0, 1180, 740, 4.9), u);
  drawBrida(t, o, { slide: 0, flow: 0.6, seal: ease.out(prog(t, at(41, 2.6), at(41, 3.4))), spin: SPIN(t) });
  pin(t, ...bP(o, -8, 17), bP(o, -8, 17)[0] - 220, 430, 'BRIDA DE 34 MM', at(41, 1.6), COLOR.yellow, 'right');
  pin(t, ...bP(o, 0, 50), bP(o, 0, 50)[0] + 220, 400, 'PRECINTO DE LA FIA', at(41, 3.4), COLOR.paper, 'left');
  tag(t, 'A SIMPLE VISTA', M, 170, s0 + 0.1);
  lines(t, ['Una carcasa de admisión estándar'], M, 270, 90, 86, s0 + 0.3, { maxW: 1500 });
}

// Tolerancia micrométrica: el soporte de la brida puede deslizar axialmente.
function sMachining(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(14, 27, 1150, 730, 11);
  const sl = 0.5 + 0.5 * Math.sin((t - s0) * 1.6 - Math.PI / 2);
  drawBrida(t, o, { slide: sl * ease.out(prog(t, s0 + 0.6, s0 + 1.4)), spin: 0 });
  // Holgura entre casquillo y carcasa, acotada.
  const [x, y0] = bP(o, 4, BR.sleeveOut), [, y1] = bP(o, 4, BR.bore);
  dimV(x, y1, y0, ease.out(prog(t, s0 + 1.2, s0 + 1.8)), 'TOLERANCIA MICROMÉTRICA');
  arrowPath([[1500, 1000], [1700, 1000]], ease.out(prog(t, s0 + 1.8, s0 + 2.4)), COLOR.yellow, 5, 18);
  label(ctx, 'DESLIZA HACIA ATRÁS', 1500, 1050, COLOR.yellow, prog(t, s0 + 2.0, s0 + 2.5), { size: 22, spacing: 6, weight: 800 });
  tag(t, 'SIN EMBARGO', M, 170, s0 + 0.1);
  lines(t, ['Mecanizado por dentro'], M, 270, 96, 92, s0 + 0.3, { maxW: 1200 });
}

// Muelles Belleville: arandela cónica, pila de tres y curva fuerza–deformación.
function sBelleville(t, s0, s1) {
  bg(); dots(0.03);
  const h = 0.5 + 0.5 * Math.sin((t - s0) * 1.4 - Math.PI / 2);
  for (let i = 0; i < 3; i++) drawBelleville(t, { cx: 560, cy: 640 - i * 70 * (1 - 0.45 * h), R: 190, r: 80, h, a: ease.out(prog(t, s0 + 0.2 + i * 0.2, s0 + 0.7 + i * 0.2)) });
  const x = 1100, y = 360, w = 640, hh = 400;
  axes(x, y, w, hh, prog(t, at(46, 0), at(46, 0.5)), { xl: 'APLASTAMIENTO', yl: 'FUERZA' });
  plot(x, y, w, hh, bellevilleF, prog(t, at(46, 0.3), at(46, 1.6)), COLOR.yellow, 6);
  const [px, py] = [x + h * w, y + hh - bellevilleF(h) * hh];
  if (t > at(46, 1.6)) { ctx.fillStyle = COLOR.red; ctx.beginPath(); ctx.arc(px, py, 10, 0, Math.PI * 2); ctx.fill(); }
  tag(t, 'ARANDELAS ELÁSTICAS DE ALTA PRECISIÓN', M, 200, s0 + 0.1);
  lines(t, ['Muelles Belleville'], M, 300, 96, 92, at(46, -0.2), { maxW: 1200 });
  label(ctx, 'calibrados con una tensión exacta', x, y + hh + 110, DIM, prog(t, at(47, 0), at(47, 0.5)), { size: 36, spacing: 0, weight: 600 });
}

// En el parque de asistencia, sin manguera: la brida, adelante y sellada.
function sParc(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(10, 0, 1150, 730, 4.4);
  drawBrida(t, o, { slide: 0, hose: 0, seal: 1, washersHL: ease.out(prog(t, at(49, 0), at(49, 0.6))), spin: 0 });
  arrowPath([[...bP(o, 64, 40)], [...bP(o, 30, 40)]], ease.out(prog(t, at(49, 0.4), at(49, 1.0))), COLOR.red, 5, 18);
  label(ctx, 'LOS MUELLES EMPUJAN', bP(o, 47, 40)[0], bP(o, 40, 40)[1] - 24, COLOR.red, prog(t, at(49, 0.6), at(49, 1.1)), { size: 22, spacing: 6, weight: 800, align: 'center' });
  const [a0, b0] = bP(o, -24, -17), [a1] = bP(o, -24, 17);
  dimV(bP(o, -6, 0)[0] - 90, bP(o, -6, 17)[1], bP(o, -6, -17)[1], ease.out(prog(t, at(51, 1.4), at(51, 2.0))), 'Ø 34 MM EXACTOS', 'right');
  void a0; void b0; void a1;
  tag(t, 'EN EL PARQUE DE ASISTENCIA', M, 170, s0 + 0.1);
  lines(t, ['Sellada contra su asiento'], M, 270, 96, 92, at(50, -0.2), { maxW: 1300 });
  label(ctx, 'precintos intactos', M, 340, DIM, prog(t, at(51, 0.2), at(51, 0.7)), { size: 40, spacing: 0, weight: 600 });
}

// Se monta la manguera, se aprieta la abrazadera: el borde rígido empuja el conjunto 5 mm.
function sClampOn(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = lerpCam(bCam(-30, 0, 1080, 730, 4.2), bCam(-15, 0, 1060, 740, 4.9), u);
  const hose = ease.inOut(prog(t, s0 + 0.4, s0 + 2.2));
  const cl = ease.inOut(prog(t, at(52, 3.2), at(53, 1.6)));
  const sl = ease.inOut(prog(t, at(53, 0.4), at(55, 1.2)));
  drawBrida(t, o, { slide: sl, hose, clamp: cl, washersHL: sl, spin: SPIN(t) });
  const [x0, y0] = bP(o, -24, 31);
  if (sl > 0.02) dimLine(x0, bP(o, -24 + 5 * sl, 31)[0], y0 - 110, 1, COLOR.red, `${(5 * sl).toFixed(1).replace('.', ',')} MM`);
  pin(t, ...bP(o, -17 + 5 * sl, 54), bP(o, -17, 54)[0] - 160, 390, 'ABRAZADERA', at(52, 3.0), COLOR.paper, 'right');
  tag(t, 'ANTES DE SALIR A TRAMO', M, 170, s0 + 0.1);
  if (t < at(55, -0.3)) lines(t, ['El borde rígido empuja'], M, 270, 90, 86, at(53, 0), { exit: [at(55, -0.7), at(55, -0.3)], maxW: 1500 });
  else lines(t, ['La brida retrocede 5 mm'], M, 270, 90, 86, at(55, -0.2), { maxW: 1500, colors: [COLOR.red] });
}

// La ranura anular: zoom al hueco que se abre y al aire que lo atraviesa.
function sGap(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = lerpCam(bCam(-22, 30, 1000, 740, 10), bCam(10, 10, 1050, 760, 6.5), u);
  drawBrida(t, o, { slide: 1, flow: ease.out(prog(t, at(58, 0), at(58, 0.8))), extra: ease.out(prog(t, at(59, 0), at(59, 1.0))), spin: SPIN(t) });
  tag(t, 'AL DESPLAZARSE HACIA ATRÁS', M, 170, s0 + 0.1);
  if (t < at(59, -0.2)) lines(t, ['Una ranura anular'], M, 270, 96, 92, at(57, 0), { exit: [at(59, -0.6), at(59, -0.2)], maxW: 1300 });
  else lines(t, ['Aire extra por fuera'], M, 270, 96, 92, at(59, -0.1), { maxW: 1300, colors: [COLOR.red] });
  label(ctx, 'burlando el límite sónico', M, 340, DIM, prog(t, at(60, 0.2), at(60, 0.7)), { size: 40, spacing: 0, weight: 600 });
}
// ---------------------------------------------------------------------------
// Escenas: los números, la inspección, Cataluña, París y el cierre.

// Área de un círculo de 34 mm: π · 17² = 907,9 mm².
function sArea(t, s0, s1) {
  bg(); dots(0.03);
  const cx = 1340, cy = 580, k = 13;
  const p = ease.out(prog(t, s0 + 0.2, s0 + 1.2));
  ctx.save(); ctx.globalAlpha = p;
  ctx.fillStyle = 'rgba(127,180,221,0.35)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, 17 * k, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * ease.inOut(prog(t, s0 + 0.6, s0 + 2.4))); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, cy, 17 * k, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(cx + 17 * k, cy); ctx.stroke();
  ctx.restore();
  label(ctx, 'r = 17 mm', cx + 17 * k / 2, cy - 18, COLOR.yellow, prog(t, s0 + 0.8, s0 + 1.3), { size: 26, spacing: 2, weight: 800, align: 'center' });
  tag(t, 'UN CÍRCULO DE 34 MM', M, 380, s0 + 0.1);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 1.0, s0 + 1.5)); ctx.font = FONT.display(700, 64); ctx.fillStyle = DIM; ctx.fillText('π · 17²', M, 480); ctx.restore();
  const v = 907.9 * ease.outExpo(prog(t, at(62, 3.0), at(62, 4.6)));
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(62, 2.8), at(62, 3.2))); ctx.font = FONT.display(800, 190); ctx.fillStyle = COLOR.paper;
  ctx.fillText(v.toFixed(1).replace('.', ','), M - 8, 680); ctx.restore();
  label(ctx, 'milímetros cuadrados', M, 760, DIM, prog(t, at(62, 4.0), at(62, 4.5)), { size: 44, spacing: 0, weight: 600 });
}

// Con la brida 5 mm atrás: +25 % de área efectiva, como una brida de casi 39 o 40 mm.
function sArea2(t, s0, s1) {
  bg(); dots(0.03);
  const cx = 1340, cy = 580, k = 11;
  const ring = ease.inOut(prog(t, at(63, 3.0), at(64, 2.0)));
  const rOut = Math.sqrt(17 * 17 * (1 + 0.25 * ring));
  ctx.save();
  ctx.fillStyle = 'rgba(215,38,45,0.55)'; ctx.beginPath(); ctx.arc(cx, cy, rOut * k, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(127,180,221,0.45)'; ctx.beginPath(); ctx.arc(cx, cy, 17 * k, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 17 * k, 0, Math.PI * 2); ctx.stroke();
  // Equivalente: círculo discontinuo de 39–40 mm.
  const eq = ease.out(prog(t, at(65, 0.4), at(65, 1.4)));
  if (eq > 0) { ctx.globalAlpha = eq; ctx.setLineDash([10, 8]); ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(cx, cy, 19.75 * k, 0, Math.PI * 2); ctx.stroke(); }
  ctx.restore();
  label(ctx, 'BRIDA DE 34 MM', cx, cy + 8, COLOR.ink, prog(t, s0 + 0.3, s0 + 0.8), { size: 20, spacing: 5, weight: 800, align: 'center' });
  label(ctx, 'RANURA ANULAR', cx, cy - rOut * k - 26, COLOR.red, prog(t, at(64, 0), at(64, 0.5)), { size: 22, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'ÁREA EFECTIVA HACIA EL COMPRESOR', M, 380, s0 + 0.1);
  const pc = Math.round(25 * ring);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(64, 0.2), at(64, 0.6))); ctx.font = FONT.display(800, 200); ctx.fillStyle = COLOR.red; ctx.fillText(`+${pc} %`, M - 8, 600); ctx.restore();
  label(ctx, 'más de un 25 por ciento', M, 680, DIM, prog(t, at(64, 4.2), at(64, 4.7)), { size: 40, spacing: 0, weight: 600 });
  label(ctx, 'como una brida de casi 39 o 40 mm', M, 760, COLOR.yellow, prog(t, at(65, 1.0), at(65, 1.5)), { size: 44, spacing: 0, weight: 700 });
}

// Presión de soplado frente a régimen: con 34 mm cae arriba; con la trampa se mantiene.
function sBoost(t, s0, s1) {
  bg(); dots(0.03);
  const x = 860, y = 300, w = 900, h = 480;
  axes(x, y, w, h, prog(t, s0 + 0.1, s0 + 0.6), { xl: 'RÉGIMEN DEL MOTOR', yl: 'PRESIÓN DE SOPLADO' });
  const legal = (u) => u < 0.4 ? 0.1 + 0.7 * ease.inOut(u / 0.4) : 0.8 - 0.42 * ease.inOut((u - 0.4) / 0.6);
  const trick = (u) => u < 0.4 ? 0.1 + 0.7 * ease.inOut(u / 0.4) : 0.8 - 0.06 * ease.inOut((u - 0.4) / 0.6);
  plot(x, y, w, h, legal, prog(t, s0 + 0.6, s0 + 2.4), 'rgba(232,233,230,0.55)', 5, { dash: [12, 10] });
  plot(x, y, w, h, trick, prog(t, s0 + 1.4, s0 + 3.2), COLOR.red, 6);
  // Zona media-alta sombreada.
  const zp = ease.out(prog(t, s0 + 2.6, s0 + 3.2));
  ctx.save(); ctx.globalAlpha = zp * 0.08; ctx.fillStyle = COLOR.paper; ctx.fillRect(x + w * 0.45, y, w * 0.55, h); ctx.restore();
  label(ctx, 'ZONA MEDIA Y ALTA', x + w * 0.72, y + 34, DIM, zp, { size: 20, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'CON LA BRIDA OCULTA', x + w - 10, y + h * 0.2 - 16, COLOR.red, prog(t, s0 + 3.0, s0 + 3.5), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'LOS RIVALES', x + w - 10, y + h * 0.62 + 40, DIM, prog(t, s0 + 2.2, s0 + 2.7), { size: 22, spacing: 6, weight: 800, align: 'right' });
  side(t, 'MÁS CAUDAL DE OXÍGENO', ['Presión alta', 'hasta arriba'], s0 + 0.3, { y: 460, size: 88, maxW: 600 });
}

// Unos 50 CV más y un par brutal.
function sPower50(t, s0, s1) {
  bg(); dots(0.03);
  const g = ease.outExpo(prog(t, at(69, 3.4), at(69, 4.6)));
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, at(69, 3.2), at(69, 3.6))); ctx.font = FONT.display(800, 300); ctx.fillStyle = COLOR.paper;
  ctx.fillText(`+${Math.round(50 * g)}`, M - 12, 640); ctx.restore();
  label(ctx, 'CV de potencia extra', M, 740, COLOR.paper, prog(t, at(69, 4.2), at(69, 4.7)), { size: 52, spacing: 0, weight: 700 });
  label(ctx, 'y un incremento brutal del par motor', M, 810, DIM, prog(t, at(69, 6.6), at(69, 7.1)), { size: 40, spacing: 0, weight: 600 });
  tag(t, 'CELICA ST205 · CÁLCULOS DE LA ÉPOCA', M, 330, s0 + 0.1);
  // Par motor: curva que se hincha.
  const x = 1100, y = 360, w = 680, h = 380;
  axes(x, y, w, h, prog(t, at(69, 6.0), at(69, 6.5)), { xl: 'RÉGIMEN', yl: 'PAR' });
  const base = (u) => 0.15 + 0.55 * Math.sin(Math.PI * clamp(u * 0.9 + 0.05)) * (1 - 0.35 * u);
  const more = (u) => base(u) + 0.2 * Math.sin(Math.PI * clamp(u * 0.9 + 0.05)) * clamp(u * 1.6);
  plot(x, y, w, h, base, prog(t, at(69, 6.2), at(69, 7.2)), 'rgba(232,233,230,0.5)', 4, { dash: [10, 8] });
  plot(x, y, w, h, more, prog(t, at(69, 6.8), at(69, 8.0)), COLOR.red, 5, { fill: 0.12 });
}

// La brida sigue delante del compresor: la depresión en la admisión parece normal.
function sDepression(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(20, 0, 1140, 740, 4.2);
  drawBrida(t, o, { slide: 1, flow: 0.8, extra: 0.8, spin: SPIN(t) });
  // Manómetro de depresión: aguja en zona normal (verde-gris).
  const gx = 1720, gy = 230;
  arcGauge(t, gx, gy, 80, 0.42 + 0.03 * Math.sin(t * 2), 1, ease.out(prog(t, at(72, 0), at(72, 0.5))), 8, COLOR.paper);
  label(ctx, 'DEPRESIÓN EN LA ADMISIÓN', gx - 100, gy + 120, DIM, prog(t, at(72, 0.2), at(72, 0.7)), { size: 20, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'Y LO MÁS BRILLANTE DE TODO', M, 170, s0 + 0.1);
  lines(t, ['Delante del compresor'], M, 270, 96, 92, at(71, 0), { maxW: 1100 });
  label(ctx, 'los sensores no levantaban sospechas', M, 340, DIM, prog(t, at(73, 1.0), at(73, 1.5)), { size: 40, spacing: 0, weight: 600 });
}

// El protocolo: aflojar la abrazadera, retirar el tubo, introducir el calibre. Y la brida vuelve con un clic.
function sProtocol(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-30, 0, 1160, 740, 4.4);
  const T1 = at(76, 1.0), T2 = at(77, 0), T3 = at(77, 2.4);
  const cl = 1 - ease.inOut(prog(t, T1, T1 + 1.4));
  const hose = 1 - ease.inOut(prog(t, T2, T2 + 1.6));
  const sl = hose >= 0.999 ? 1 : 1 - ease.outExpo(prog(t, T2 + 0.15, T2 + 0.35));
  const g = t < T3 ? null : lerp(-190, -6, ease.inOut(prog(t, T3, T3 + 1.6)));
  drawBrida(t, o, { slide: sl, hose, clamp: cl, gauge: g, seal: 1, spin: 0 });
  const steps = [['1', 'Aflojar la abrazadera', T1 - 0.2], ['2', 'Retirar el tubo de goma', T2 - 0.2], ['3', 'Introducir el calibre', T3 - 0.2]];
  steps.forEach(([n, s, t0], i) => {
    const a = ease.out(prog(t, t0, t0 + 0.4)), on = t >= t0 && (i === 2 || t < steps[i + 1][2]);
    label(ctx, n, M, 230 + i * 70, on ? COLOR.yellow : DIM, a, { size: 34, spacing: 0, weight: 800 });
    label(ctx, s, M + 50, 230 + i * 70, on ? COLOR.paper : DIM, a, { size: 34, spacing: 0, weight: 700 });
  });
  tag(t, 'EL PROTOCOLO DE LOS COMISARIOS', M, 150, s0 + 0.1);
}
function sClick(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-20, 20, 1080, 740, 9);
  const T = at(79, 0.6);
  const sl = 1 - ease.outExpo(prog(t, T, T + 0.25));
  const hose = 1 - ease.inOut(prog(t, s0 + 0.2, T));
  drawBrida(t, o, { slide: hose > 0.97 ? 1 : sl, hose: Math.max(hose, 0), clamp: 0, seal: 1, washersHL: 1 - sl, spin: 0 });
  // «Clic»: anillo que se expande en el asiento.
  const k = prog(t, T + 0.2, T + 0.9);
  if (k > 0 && k < 1) { const [x, y] = bP(o, -24, 28); ctx.save(); ctx.globalAlpha = 1 - k; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, 20 + 120 * k, 0, Math.PI * 2); ctx.stroke(); ctx.restore(); }
  label(ctx, 'CLIC', bP(o, -24, 28)[0] + 60, bP(o, -24, 28)[1] - 90, COLOR.yellow, prog(t, T + 0.2, T + 0.5) * (1 - prog(t, T + 2.2, T + 2.6)), { size: 40, spacing: 10, weight: 800 });
  tag(t, 'EN EL MISMÍSIMO INSTANTE', M, 170, s0 + 0.1);
  lines(t, ['Todo sellado y dentro de la ley'], M, 270, 90, 86, at(80, -0.2), { maxW: 1500 });
}

// Velocidad punta inexplicable en las rectas (sospecha 1).
function sSpeed(t, s0, s1) {
  bg(); dots(0.03);
  const rows = [['TOYOTA', 1.0, COLOR.red], ['SUBARU', 0.86, 'rgba(232,233,230,0.6)'], ['MITSUBISHI', 0.85, 'rgba(232,233,230,0.6)']];
  rows.forEach(([n, v, col], i) => meter(t, M, 520 + i * 140, 1100, v * ease.outExpo(prog(t, s0 + 0.6 + i * 0.2, s0 + 1.8 + i * 0.2)), ease.out(prog(t, s0 + 0.4 + i * 0.2, s0 + 0.8 + i * 0.2)), n, col, { h: 46 }));
  tag(t, 'POR UN LADO', M, 220, s0 + 0.1);
  lines(t, ['Velocidad punta inexplicable'], M, 320, 96, 92, at(92, 0), { maxW: 1600 });
  label(ctx, 'en las rectas', M, 390, DIM, prog(t, at(92, 2.0), at(92, 2.5)), { size: 40, spacing: 0, weight: 600 });
}

// Desgaste: el muelle no retorna del todo y queda una holgura visible.
function sWear(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-20, 22, 1100, 740, 9);
  const T = at(95, 0.8);
  const hose = 1 - ease.inOut(prog(t, s0 + 0.4, T));
  const sl = hose > 0.97 ? 1 : 1 - 0.8 * ease.inOut(prog(t, T, T + 2.4));   // vuelve despacio y no del todo
  drawBrida(t, o, { slide: sl, hose: Math.max(0, hose), clamp: 0, seal: 1, spin: 0 });
  const hp = ease.out(prog(t, at(97, 0.4), at(97, 1.0)));
  if (hp > 0) { const [x0, y] = bP(o, -24, 30), [x1] = bP(o, -24 + 5 * sl, 30); dimLine(x0, x1, y - 60, hp, COLOR.red, 'HOLGURA'); }
  tag(t, 'POR OTRO', M, 170, s0 + 0.1);
  lines(t, ['Vibración, temperatura', 'y desgaste'], M, 270, 96, 92, at(94, 0), { maxW: 1300 });
}

// El comisario empuja la carcasa con la mano y la brida cede hacia atrás.
function sPush(t, s0, s1) {
  bg(); dots(0.025);
  const o = bCam(-20, 10, 1120, 740, 6);
  const p = ease.inOut(prog(t, at(99, 0.4), at(99, 1.8)));
  drawBrida(t, o, { slide: p, hose: 0, clamp: 0, seal: 1, washersHL: p, spin: 0 });
  const [x, y] = bP(o, -40 + 5 * p, 0);
  arrowPath([[x - 260, y], [x - 30, y]], ease.out(prog(t, at(98, 1.6), at(98, 2.4))), COLOR.yellow, 8, 26);
  label(ctx, 'PRESIÓN MANUAL', x - 260, y - 30, COLOR.yellow, prog(t, at(98, 1.8), at(98, 2.3)), { size: 22, spacing: 6, weight: 800 });
  tag(t, 'CON EL TUBO QUITADO', M, 170, s0 + 0.1);
  lines(t, ['La brida cedía hacia atrás'], M, 270, 96, 92, at(99, 0.6), { maxW: 1500, colors: [COLOR.red] });
}

// 3 de noviembre de 1995, París: el Consejo Mundial del Deporte Motor.
function sParis(t, s0, s1) {
  bg(); dots(0.03);
  const p = ease.outExpo(prog(t, s0 + 0.2, s0 + 1.0));
  ctx.save(); ctx.globalAlpha = p; ctx.font = FONT.display(800, 280); ctx.fillStyle = COLOR.paper; ctx.fillText('3', M - 10, 620); ctx.restore();
  label(ctx, 'de noviembre de 1995', M + 180, 540, COLOR.paper, prog(t, s0 + 0.5, s0 + 1.0), { size: 64, spacing: 0, weight: 700 });
  label(ctx, 'PARÍS', M + 180, 610, COLOR.yellow, prog(t, at(102, 3.6), at(102, 4.1)), { size: 28, spacing: 10, weight: 800 });
  stripesH(ctx, 700, 10, prog(t, s0 + 0.8, s0 + 1.6), 0, { x0: M, x1: M + 700 });
  label(ctx, 'Consejo Mundial del Deporte Motor de la FIA', M, 800, DIM, prog(t, at(102, 0.4), at(102, 0.9)), { size: 44, spacing: 0, weight: 600 });
}

// La pieza desmontada sobre la mesa: despiece.
function sExploded(t, s0, s1) {
  bg(); dots(0.025);
  const ex = ease.inOut(prog(t, s0 + 0.4, s0 + 2.6));
  const o = bCam(-40, 0, 1000, 730, 3.6);
  drawBrida(t, o, { explode: ex, hose: 0, seal: 1, spin: 0 });
  const lp = prog(t, s0 + 2.4, s0 + 3.0);
  label(ctx, 'MANGUERA Y BORDE RÍGIDO', bP(o, -200, 0)[0], bP(o, 0, -60)[1], DIM, lp, { size: 20, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'CASQUILLO Y BRIDA', bP(o, -40, 0)[0], bP(o, 0, -46)[1], COLOR.yellow, lp, { size: 20, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'BELLEVILLE', bP(o, 120, 0)[0], bP(o, 0, -40)[1], COLOR.red, lp, { size: 20, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'SOBRE LA MESA', M, 170, s0 + 0.1);
  lines(t, ['Una calidad de fabricación', 'que dejó atónitos'], M, 270, 96, 92, at(104, 0.4), { maxW: 1400 });
}

// La sanción: 1995 descalificada, 1996 expulsada.
function sSanction(t, s0, s1) {
  bg(); dots(0.03);
  const y = 620, x0 = M, x1 = W - M;
  ctx.fillStyle = 'rgba(232,233,230,0.25)'; ctx.fillRect(x0, y, (x1 - x0) * ease.inOut(prog(t, s0 + 0.2, s0 + 1.4)), 3);
  const blk = (xa, xb, t0, str, sub, col) => {
    const a = ease.outExpo(prog(t, t0, t0 + 0.6)); if (a <= 0) return;
    ctx.save(); ctx.globalAlpha = a; ctx.fillStyle = col; ctx.fillRect(xa, y - 40, (xb - xa) * a, 80); ctx.restore();
    label(ctx, str, xa, y - 80, COLOR.paper, a, { size: 72, spacing: 0, weight: 800 });
    sub.forEach((ln, k) => label(ctx, ln, xa, y + 110 + k * 46, k ? DIM : COLOR.paper, prog(t, t0 + 0.4 + k * 0.3, t0 + 0.9 + k * 0.3), { size: 34, spacing: 0, weight: k ? 600 : 700 }));
  };
  blk(x0, W / 2 - 20, at(110, 0.6), '1995', ['Descalificada', 'sin puntos de pilotos ni constructores'], COLOR.red);
  blk(W / 2 + 20, x1, at(112, 0.6), '1996', ['Expulsada', 'toda la temporada'], 'rgba(232,233,230,0.35)');
  tag(t, 'EL REGLAMENTO ERA IMPLACABLE', M, 250, at(109, 0));
}

// Tolerancias micrométricas, muelles de disco y pura astucia física.
function sThree(t, s0, s1) {
  bg(); dots(0.03);
  const words = [['Tolerancias micrométricas', at(119, -0.4)], ['Muelles de disco', at(119, 1.0)], ['Pura astucia física', at(119, 2.0)]];
  words.forEach(([w, t0], i) => revealText(ctx, w, M, 560 + i * 130, FONT.display(800, 96), i === 2 ? COLOR.yellow : COLOR.paper, prog(t, t0, t0 + 0.6), { stagger: 0.012 }));
  tag(t, 'SIN ORDENADORES QUE GOBERNARAN EL MOTOR', M, 230, s0 + 0.1);
  lines(t, ['Un problema de dinámica', 'de fluidos resuelto con'], M, 330, 80, 72, at(118, 0), { maxW: 1500, color: DIM });
}

// Cierre: radiografía del Celica con la brida en su sitio y el aire extra.
function sMonument(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = camAt(1270, 0, lerp(980, 1020, u), 880, 0.34);
  drawCelica(t, o, { mode: 'xray', internals: () => drawCelInternals(t, o, { hl: 'turbo', flow: 1, extra: ease.out(prog(t, s0 + 1.0, s0 + 2.0)) }) });
  tag(t, 'LA BRIDA RETRÁCTIL · 1995', M, 200, s0 + 0.2);
  lines(t, ['Un monumento', 'a la creatividad'], M, 310, 104, 100, at(116, 0), { maxW: 1100 });
}

function sChannel(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, s0 + 0.1, s0 + 0.8));
  const w = 480, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a; zoomAbout(lerp(1.04, 1, ease.outExpo(prog(t, s0, s0 + 2.5))));
  ctx.drawImage(lg, W / 2 - w / 2, 290 - h / 2, w, h); ctx.restore();
  pill(t, 'Suscríbete', W / 2, 590, at(124, -0.1), { press: at(124, 0.5) });
  label(ctx, '¿Qué otra obra maestra oculta de la ingeniería', W / 2, 800, COLOR.paper, prog(t, at(126, 0), at(126, 0.6)), { size: 46, spacing: 0, weight: 700, align: 'center' });
  label(ctx, 'de competición quieres que analicemos?', W / 2, 864, COLOR.paper, prog(t, at(126, 0.4), at(126, 1.0)), { size: 46, spacing: 0, weight: 700, align: 'center' });
  label(ctx, 'Nos vemos en el próximo tramo', W / 2, 960, DIM, prog(t, at(127, 0), at(127, 0.6)), { size: 34, spacing: 0, weight: 600, align: 'center' });
}
// ---------------------------------------------------------------------------
// Montaje: [inicio, plano, transición de entrada]. Los cortes caen una décima antes de la frase que ilustran.
const SHOTS = [
  [0, sIdent],
  [cut(1), kClip({ seg: 'llegada', from: 0.0, z: [1.02, 1.08], fy: 0.5 }), 'dissolve'],
  [cut(3), sConsensus, 'wipe'],
  [cut(7), sNoElec, 'slices'],
  [cut(10), sHeroCelica, 'cube'],
  [cut(11), sTeaser, 'fly'],
  [cut(13), kPhoto3({ img: 'vanoCastrol', tag: 'EL MAYOR ESCÁNDALO DEL MUNDIAL DE RALLYS', title: ['Pieza por pieza'], tt: at(13, 0.6), size: 120, fx: 0.5, fy: 0.5, dark: 0.4, yaw: [-0.05, 0.03] }), 'whip'],
  // La física.
  [cut(14), kPhoto3({ img: 'sedeTTE', tag: 'TOYOTA TEAM EUROPE · 1995', title: ['La física del', 'estrangulamiento'], tt: at(15, 0.2), size: 110, fx: 0.5, fy: 0.5, dark: 0.45, yaw: [0.05, -0.02] }), 'wipe'],
  [cut(16), sEras, 'cube'],
  [cut(18), s600, 'slices'],
  [cut(20), sAirPath, 'cubeV'],
  [cut(21), s3834, 'wipe'],
  [cut(24), kClip({ seg: 'acerca', from: 0.0, tag: 'TOYOTA CELICA ST205', title: ['Un golpe devastador'], tt: at(24, 1.4), size: 110 }), 'whip'],
  [cut(25), sChoke, 'fly'],
  [cut(27), sChokeGraph, 'cube'],
  [cut(30), kType({ title: ['Sin oxígeno extra,', 'no hay más gasolina'], size: 130, tt: at(30, 0.0), colors: [COLOR.paper, COLOR.red] }), 'slices'],
  [cut(32), kPhoto3({ img: 'tresRivales', tag: 'SUBARU IMPREZA · MITSUBISHI LANCER EVOLUTION', title: ['Toyota, sin caballos'], tt: at(32, 0.6), size: 110, fx: 0.5, fy: 0.55, dark: 0.35, yaw: [-0.05, 0.03] }), 'whip'],
  // La trampa.
  [cut(33), sGauge, 'wipe'],
  [cut(34), kType({ title: ['¿Cómo metes más aire', 'en el turbo?'], size: 130, tt: at(34, 0.0) }), 'cubeV'],
  [cut(35), kPhoto3({ img: 'bridaCalibre', tag: 'TOYOTA TEAM EUROPE · COLONIA', title: ['Digno de un relojero'], tt: at(37, -0.2), size: 110, fx: 0.4, fy: 0.5, dark: 0.45, yaw: [0.05, -0.03] }), 'whip'],
  [cut(38), sAround, 'fly'],
  [cut(39), sLegal, 'dissolve'],
  [cut(42), sMachining, 'cube'],
  [cut(44), sBelleville, 'slices'],
  [cut(48), sParc, 'wipe'],
  [cut(52), sClampOn, 'dissolve'],
  [cut(56), sGap, 'cubeV'],
  // Los números.
  [cut(61), kType({ title: ['Hagamos', 'los números'], size: 150, tt: at(61, 0.0), stripes: true }), 'slices'],
  [cut(62), sArea, 'cube'],
  [cut(63), sArea2, 'dissolve'],
  [cut(66), kClip({ seg: 'motor', from: 0.0, tag: '3S-GTE · 2.0 TURBO · CUATRO CILINDROS', title: ['Más oxígeno'], tt: at(66, 0.6), size: 110 }), 'whip'],
  [cut(67), sBoost, 'fly'],
  [cut(69), sPower50, 'slices'],
  [cut(70), sDepression, 'cube'],
  // La inspección.
  [cut(74), kPhoto3({ img: 'inspeccion', tag: 'EL SISTEMA', title: ['Prácticamente', 'indetectable'], tt: at(74, 0.4), size: 110, fx: 0.5, fy: 0.45, dark: 0.4, yaw: [-0.05, 0.03] }), 'wipe'],
  [cut(75), sProtocol, 'cubeV'],
  [cut(78), sClick, 'dissolve'],
  // Cataluña.
  [cut(81), kClip({ seg: 'onboard', from: 0.0, tag: 'DURANTE VARIOS RALLYS', title: ['Sin dejar rastro'], tt: at(82, 0.2), size: 110 }), 'wipe'],
  [cut(83), kPhoto3({ img: 'curvaPublico', tag: 'OCTUBRE DE 1995', title: ['Rally de Cataluña'], tt: at(84, -0.2), size: 120, fx: 0.5, fy: 0.5, dark: 0.35, yaw: [0.05, -0.03] }), 'cube'],
  [cut(85), kPhoto3({ img: 'saltoAsfalto', tag: 'JUHA KANKKUNEN', title: ['Una superioridad', 'aplastante'], tt: at(85, 0.6), size: 110, fx: 0.5, fy: 0.45, dark: 0.35, yaw: [-0.05, 0.03], label: 'hasta que sufrió un accidente', labelT: at(85, 4.6) }), 'whip'],
  [cut(86), kClip({ seg: 'volante', from: 0.0, tag: 'DIDIER AURIOL', title: ['Problemas mecánicos', 'y de rendimiento'], tt: at(87, 1.2), size: 100 }), 'slices'],
  [cut(88), kType({ title: ['Algo no encajaba'], size: 160, tt: at(89, -0.3) }), 'cubeV'],
  [cut(91), sSpeed, 'wipe'],
  [cut(93), sWear, 'cube'],
  [cut(98), sPush, 'dissolve'],
  [cut(100), kType({ title: ['El secreto,', 'al descubierto'], size: 150, tt: at(100, 0.0), colors: [COLOR.paper, COLOR.red] }), 'slices'],
  // París.
  [cut(101), sParis, 'wipe'],
  [cut(103), sExploded, 'cube'],
  [cut(105), kPhoto3({ img: 'mosley', tag: 'MAX MOSLEY · PRESIDENTE DE LA FIA', title: ['«El dispositivo más', 'sofisticado»'], tt: at(107, 0.6), size: 100, fx: 0.4, fy: 0.4, dark: 0.45, yaw: [0.04, -0.02], label: 'en treinta años de inspecciones técnicas', labelT: at(107, 4.6) }), 'whip'],
  [cut(108), sSanction, 'slices'],
  [cut(113), kPhoto3({ img: 'revista', tag: 'SEGÚN TOYOTA, JAPÓN DESCONOCÍA EL DISPOSITIVO', title: ['Un golpe', 'reputacional sísmico'], tt: at(114, -0.2), size: 104, fx: 0.5, fy: 0.5, dark: 0.5, yaw: [-0.05, 0.03] }), 'cubeV'],
  // Cierre.
  [cut(115), sMonument, 'dissolve'],
  [cut(117), sThree, 'wipe'],
  [cut(120), kClip({ seg: 'final', from: 0.0, title: ['La admiración eterna'], tt: at(122, 0.2), size: 110, z: [1.02, 1.06] }), 'dissolve'],
  [cut(123), sChannel, 'dissolve'],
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
export const HITS = [cut(14), cut(33), cut(61), cut(74), cut(81), cut(101), cut(115)];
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
