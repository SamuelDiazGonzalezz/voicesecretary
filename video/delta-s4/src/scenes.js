// Render 3D real (WebGL 2 con three.js) para los componentes del twincharger. Todo se construye por código.
import * as THREE from '../node_modules/three/build/three.module.js';
import { RoomEnvironment } from '../node_modules/three/examples/jsm/environments/RoomEnvironment.js';
import { RoundedBoxGeometry } from '../node_modules/three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { toCreasedNormals } from '../node_modules/three/examples/jsm/utils/BufferGeometryUtils.js';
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
  if (o.stripes) stripesH(ctx, y0 + (n - 1) * lead + 56, 12, prog(t, (o.tt ?? s0) + 0.3, (o.tt ?? s0) + 1.1), 0, { x0: center ? W / 2 - 360 : M, x1: center ? W / 2 + 360 : M + 520 });
  ctx.restore();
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
export const CLIP_N = { aereo: 211, aldea: 226, campo: 198, culata: 37, horquilla: 162, onboard: 241, onboard2: 301, paisaje: 211, pasada: 103, pradera: 121, pueblo: 116, tienda: 115, trasera: 86 };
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
// El twincharger en 3D. Unidades: centímetros aproximados (escalas legibles, no plano de fábrica).
// Ejes: X a lo largo del cigüeñal (−X delante, donde van las poleas), Y arriba, Z hacia el lado de admisión.
// Recorrido del aire (según el guion): filtro → Volumex (Roots, por correa desde el cigüeñal, con embrague
// electromagnético) → antirretorno → turbo KKK (en serie) → intercooler → colector → cilindros.
// Derivación (bypass): del filtro al turbo saltándose el Volumex, con mariposa. Escape → turbina → wastegate.

const G = { ready: false };
const V3 = (x, y, z) => new THREE.Vector3(x, y, z);
const X_CYL = [-19.5, -6.5, 6.5, 19.5];
const CRANK_Y = -12, CRANK_R = 3.6, ROD_L = 12.5;
const PHASE = [0, Math.PI, Math.PI, 0];           // muñequillas 1-4 y 2-3 opuestas
const FIRE = [0, 3, 1, 2];                        // orden de encendido 1-3-4-2 (posición en el ciclo de 720°)

const HEX = { ink: 0x0b0c0e, paper: 0xe8e9e6, yellow: 0xe9a825, fire: 0xee7a1e, red: 0xd7262d, ice: 0x7fb4dd, blue: 0x2f6fb5 };

// Material físico con detalle procedural en espacio de objeto: grano de fundición (relieve), variación de rugosidad,
// suciedad en los poros y vista de rayos X por ángulo (los bordes se ven, el centro se vuelve transparente).
const GLSL_NOISE = `
varying vec3 vObj; uniform float uX; uniform vec4 uSurf; uniform mat3 normalMatrix;
float h31(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
// Ruido de valor con derivada analítica: el relieve sale liso, sin bloques de 2 × 2 píxeles.
vec4 vnd(vec3 x){ vec3 i = floor(x), f = x - i, u = f * f * (3.0 - 2.0 * f), du = 6.0 * f * (1.0 - f);
  float a = h31(i), b = h31(i + vec3(1,0,0)), c = h31(i + vec3(0,1,0)), d = h31(i + vec3(1,1,0)), e = h31(i + vec3(0,0,1)), g = h31(i + vec3(1,0,1)), h = h31(i + vec3(0,1,1)), k = h31(i + vec3(1,1,1));
  float k1 = b - a, k2 = c - a, k3 = e - a, k4 = a - b - c + d, k5 = a - c - e + h, k6 = a - b - e + g, k7 = -a + b + c - d + e - g - h + k;
  return vec4(a + k1 * u.x + k2 * u.y + k3 * u.z + k4 * u.x * u.y + k5 * u.y * u.z + k6 * u.z * u.x + k7 * u.x * u.y * u.z,
    du * (vec3(k1, k2, k3) + u.yzx * vec3(k4, k5, k6) + u.zxy * vec3(k6, k4, k5) + k7 * u.yzx * u.zxy)); }
float vn3(vec3 p){ return vnd(p).x; }
vec3 gObj;`;
function detail(m, { grain = 6, bump = 0.05, rough = 0.18, dirt = 0.25, tint = null, xray = true } = {}) {
  const surf = { value: new THREE.Vector4(grain, bump, rough, dirt) };
  m.userData.ux = { value: 0 };
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uX = xray ? m.userData.ux : { value: 0 }; sh.uniforms.uSurf = surf;
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\n' + GLSL_NOISE)
      .replace('#include <roughnessmap_fragment>', `#include <roughnessmap_fragment>
        // El grano se apaga cuando es más fino que el píxel (sin centelleo al mover la cámara).
        float fw = length(fwidth(vObj)) * uSurf.x, fA = 1.0 - smoothstep(0.35, 1.0, fw), fB = 1.0 - smoothstep(0.35, 1.0, fw * 0.3);
        vec4 v1 = vec4(0.5, 0.0, 0.0, 0.0), v2 = v1;
        if (fA > 0.01) v1 = vnd(vObj * uSurf.x);
        if (fB > 0.01 && uSurf.y > 0.0) v2 = vnd(vObj * uSurf.x * 0.3 + 3.0);
        float nA = mix(0.5, v1.x, fA), nB = vn3(vObj * uSurf.x * 0.13 + 7.0);
        gObj = v1.yzw * fA * 0.55 + v2.yzw * fB * 0.45;
        roughnessFactor = clamp(roughnessFactor + (nB - 0.5) * 1.3 * uSurf.z + (nA - 0.5) * uSurf.z * 0.6, 0.05, 1.0);
        diffuseColor.rgb *= 1.0 - uSurf.w * smoothstep(0.3, 1.0, nB * 0.6 + (1.0 - nA) * 0.4);
        ${tint ?? ''}`)
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance *= 0.35 + 1.3 * smoothstep(0.25, 0.8, vn3(vObj * 0.22 + 11.0));')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        { vec3 gv = normalMatrix * gObj * uSurf.y * 1.5; normal = normalize(normal - (gv - dot(gv, normal) * normal)); }`)
      .replace('#include <opaque_fragment>', `
        if (uX > 0.001) { float fr = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), 1.7);
          diffuseColor.a *= mix(1.0, clamp(0.035 + 0.62 * fr, 0.0, 1.0), uX); }
        #include <opaque_fragment>`);
  };
  m.customProgramCacheKey = () => 'd' + (tint ? tint.length : 0);
  m.userData.surf = surf;
  return m;
}
function mat(color, roughness, metalness, o = {}) {
  const { d, ...rest } = o;
  return detail(new THREE.MeshStandardMaterial({ color, roughness, metalness, ...rest }), d ?? {});
}
// Estudio fotográfico: caja oscura con ventanas de luz grandes; de ahí salen los reflejos del metal.
function studioEnv(r) {
  const s = new THREE.Scene();
  const box = new THREE.Mesh(new THREE.BoxGeometry(40, 24, 40), new THREE.MeshBasicMaterial({ color: 0x0b0d11, side: THREE.BackSide })); s.add(box);
  const soft = (w, h, x, y, z, k, tone = [1, 1, 1]) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide })); m.material.color.setRGB(k * tone[0], k * tone[1], k * tone[2]); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  soft(20, 7, 0, 11.5, 2, 9);                       // ventana cenital grande
  soft(3, 14, -17, 3, 9, 7, [1, 0.96, 0.9]);        // tira cálida, izquierda
  soft(3, 14, 17, 4, 6, 5, [0.9, 0.95, 1]);         // tira fría, derecha
  soft(24, 1.6, 0, 5, -18, 10);                     // contraluz alargado
  soft(10, 5, -8, 1, 19, 1.6);                      // relleno frontal
  soft(30, 30, 0, -11.8, 0, 0.12);                  // rebote del suelo
  const pm = new THREE.PMREMGenerator(r);
  return pm.fromScene(s, 0.015).texture;
}

// Planos de corte (vista seccionada). Se mantienen los puntos con distancia ≥ 0.
const CUT = {
  eng: new THREE.Plane(V3(0, 0, -1), 999),     // bloque y culata: quita la mitad +Z (lado de cámara)
  vx: new THREE.Plane(V3(1, 0, 0), 999),       // Volumex: quita la tapa delantera (−X)
  tb: new THREE.Plane(V3(-1, 0, 0), 999),      // carcasas del turbo: quita la mitad trasera (+X), de frente a los dos rodetes
  ic: new THREE.Plane(V3(0, -1, 0), 999),      // intercooler: quita la tapa superior
};

function roundBox(w, h, d, r = 1) { return new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.01, h / 2 - 0.01, d / 2 - 0.01)); }
function cylX(r, len, seg = 40, open = false) { const g = new THREE.CylinderGeometry(r, r, len, seg, 1, open); g.rotateZ(Math.PI / 2); return g; }
function cylZ(r, len, seg = 40, open = false) { const g = new THREE.CylinderGeometry(r, r, len, seg, 1, open); g.rotateX(Math.PI / 2); return g; }
function mesh(geo, material, x = 0, y = 0, z = 0, parent = null) { const m = new THREE.Mesh(geo, material); m.position.set(x, y, z); (parent ?? G.root).add(m); return m; }

// Perfil de rotor Roots de n lóbulos, cicloidal: epicicloide por fuera del círculo primitivo e hipocicloide por
// dentro. Dos rotores iguales, con ejes a 2R, engranan sin tocarse ni dejar hueco (es el perfil real de estos compresores).
function rootsShape(R, n = 2, steps = 40) {
  const g = R / (2 * n), s = new THREE.Shape(), pts = [];
  for (let k = 0; k < n; k++) {
    const a0 = (k * 2 * Math.PI) / n - Math.PI / (2 * n);
    for (let i = 0; i < steps; i++) { const th = (i / steps) * (Math.PI / n), c = R + g; pts.push([c * Math.cos(th) - g * Math.cos((c / g) * th), c * Math.sin(th) - g * Math.sin((c / g) * th), a0]); }
    for (let i = 0; i < steps; i++) { const th = (i / steps) * (Math.PI / n), c = R - g; pts.push([c * Math.cos(th) + g * Math.cos((c / g) * th), c * Math.sin(th) - g * Math.sin((c / g) * th), a0 + Math.PI / n]); }
  }
  pts.forEach(([x, y, a], i) => { const X = (x * Math.cos(a) - y * Math.sin(a)) * 0.985, Y = (x * Math.sin(a) + y * Math.cos(a)) * 0.985; i ? s.lineTo(X, Y) : s.moveTo(X, Y); });
  s.closePath();
  return s;
}
function gearShape(r, teeth, depth) {
  const s = new THREE.Shape(), N = teeth * 8;
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2, k = (i % 8);
    const rr = k < 3 ? r : (k === 3 || k === 7 ? r - depth / 2 : r - depth);
    if (i === 0) s.moveTo(rr * Math.cos(a), rr * Math.sin(a)); else s.lineTo(rr * Math.cos(a), rr * Math.sin(a));
  }
  return s;
}
// Alzado de válvula en función del ángulo de leva respecto al máximo: la misma ley dibuja la leva y mueve la válvula.
const CAM = { base: 1.3, lift: 1.45, half: 1.13 };
const camLift = (a) => { let d = Math.abs(((a + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI); return d < CAM.half ? CAM.lift * Math.cos((Math.PI / 2) * (d / CAM.half)) ** 2 : 0; };
function camShape() {
  const s = new THREE.Shape(), N = 96;
  for (let i = 0; i <= N; i++) { const a = (i / N) * Math.PI * 2, r = CAM.base + camLift(a); if (i === 0) s.moveTo(r * Math.cos(a), r * Math.sin(a)); else s.lineTo(r * Math.cos(a), r * Math.sin(a)); }
  return s;
}
const extr = (shape, depth, bevel = 0.15) => new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 2, curveSegments: 48 });

// Textura de franjas (aletas del intercooler, nervios de la correa) generada por código.
function stripeTex(n, light, dark, w = 256, h = 16) {
  const c = document.createElement('canvas'); c.width = w; c.height = h;
  const g = c.getContext('2d');
  g.fillStyle = dark; g.fillRect(0, 0, w, h);
  g.fillStyle = light;
  for (let i = 0; i < n; i++) g.fillRect((i / n) * w, 0, (w / n) * 0.5, h);
  const t = new THREE.CanvasTexture(c);
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  return t;
}

// Tubos: curva + radio + material + flujo. Devuelve el registro del conducto.
const PIPES = {};
// Tornillos (cabeza hexagonal y arandela) en instancias: [[x, y, z], ...] y normal.
function bolts(list, normal, size, parent, material = null) {
  const hex = new THREE.CylinderGeometry(size, size, size * 0.8, 6); hex.translate(0, size * 0.55, 0);
  const wash = new THREE.CylinderGeometry(size * 1.45, size * 1.45, size * 0.22, 20);
  const q = new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), V3(...normal).normalize()), one = V3(1, 1, 1);
  for (const [geo, m] of [[hex, material ?? G.M.steel], [wash, material ?? G.M.steelD]]) {
    const im = new THREE.InstancedMesh(geo, m, list.length);
    list.forEach((p, i) => im.setMatrixAt(i, new THREE.Matrix4().compose(V3(...p), q, one)));
    im.castShadow = false; im.receiveShadow = true; (parent ?? G.root).add(im);
  }
}
function cable(pts, r, m, parent) { const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => V3(...p))), 40, r, 10, false); return mesh(g, m, 0, 0, 0, parent); }
function pipe(id, pts, r, material, { coupler = true, tension = 0.5, flow = null, seg = 96 } = {}) {
  const curve = new THREE.CatmullRomCurve3(pts.map((p) => V3(...p)), false, 'catmullrom', tension);
  const geo = new THREE.TubeGeometry(curve, seg, r, 28, false);
  const m = mesh(geo, material);
  const rec = { id, curve, r, mesh: m, material, couplers: [], len: curve.getLength(), flow };
  if (coupler) for (const u of [0.035, 0.965]) {
    const p = curve.getPointAt(u), tng = curve.getTangentAt(u);
    const c = new THREE.Group(); c.position.copy(p); c.quaternion.setFromUnitVectors(V3(0, 1, 0), tng); G.root.add(c); rec.couplers.push(c);
    const L = r * 1.9;
    const sleeve = new THREE.Mesh(new THREE.LatheGeometry([[1.02, -0.5], [1.15, -0.5], [1.17, -0.46], [1.15, -0.4], [1.15, 0.4], [1.17, 0.46], [1.15, 0.5], [1.02, 0.5]].map(([a, b]) => new THREE.Vector2(a * r, b * L)), 40), G.M.hose); c.add(sleeve);
    for (const k of [-0.33, 0.33]) {
      const band = new THREE.Mesh(new THREE.LatheGeometry([[1.14, -0.24], [1.21, -0.24], [1.21, 0.24], [1.14, 0.24]].map(([a, b]) => new THREE.Vector2(a * r, b)), 40), G.M.steel); band.position.y = k * L; c.add(band);
      const scr = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.62, 1.1), G.M.steel); scr.position.set(r * 1.26, k * L, 0); c.add(scr);
      const head = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.5, 6), G.M.steelD); head.rotation.x = Math.PI / 2; head.position.set(r * 1.3, k * L, 0.75); c.add(head);
    }
  }
  PIPES[id] = rec;
  return rec;
}

// Trazadores del flujo: «cometas» alineados con el conducto, avanzan con la fase del flujo.
const FLOWS = {};
function flow(id, curve, n, color, { r = 0.55, len = 3.2 } = {}) {
  const geo = new THREE.CapsuleGeometry(r, len, 4, 10);
  const material = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.95, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const im = new THREE.InstancedMesh(geo, material, n);
  im.frustumCulled = false; im.renderOrder = 10;
  G.root.add(im);
  FLOWS[id] = { curve, n, im, material, base: color };
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _up = V3(0, 1, 0);
const _c0 = new THREE.Color(), _c1 = new THREE.Color(), _cc = new THREE.Color();
function setFlow(id, phase, amount, { color = null, scale = 1, grad = null } = {}) {
  const F = FLOWS[id];
  if (!F) return;
  F.im.visible = amount > 0.01;
  if (!F.im.visible) return;
  F.material.opacity = Math.min(1, amount);
  if (color != null) F.material.color.set(color); else F.material.color.set(F.base);
  for (let i = 0; i < F.n; i++) {
    const u = (((i / F.n + phase) % 1) + 1) % 1;
    const p = F.curve.getPointAt(u), tg = F.curve.getTangentAt(u);
    _q.setFromUnitVectors(_up, tg);
    // Aparecen y desaparecen en los extremos para no «cortarse» en seco.
    const fade = Math.min(1, u / 0.06, (1 - u) / 0.06);
    _s.set(scale * fade, scale * fade, scale * fade);
    _m4.compose(p, _q, _s);
    F.im.setMatrixAt(i, _m4);
    if (grad) { _c0.set(grad[0]); _c1.set(grad[1]); _cc.copy(_c0).lerp(_c1, clamp((u - grad[2]) / (grad[3] - grad[2]))); F.im.setColorAt(i, _cc); }
    else if (F.im.instanceColor) F.im.setColorAt(i, _cc.set(0xffffff));
  }
  if (grad) F.material.color.set(0xffffff);
  F.im.instanceMatrix.needsUpdate = true;
  if (F.im.instanceColor) F.im.instanceColor.needsUpdate = true;
}

function glInit() {
  if (G.ready) return;
  const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
  const r = new THREE.WebGLRenderer({ canvas, antialias: false, alpha: true, preserveDrawingBuffer: true, premultipliedAlpha: true });
  r.setPixelRatio(1); r.setSize(W, H, false);
  r.toneMapping = THREE.NoToneMapping;
  r.outputColorSpace = THREE.LinearSRGBColorSpace;      // la composición final aplica la curva y el sRGB
  r.localClippingEnabled = true;
  r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFSoftShadowMap;
  r.setClearColor(0x000000, 0);
  const scene = new THREE.Scene();
  scene.environment = studioEnv(r);
  scene.environmentIntensity = 0.85;
  const cam = new THREE.PerspectiveCamera(32, W / H, 4, 2400);
  const key = new THREE.DirectionalLight(0xfff3e2, 2.6); key.position.set(-90, 170, 110); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.35; key.shadow.radius = 5;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0xdfe9ff, 1.5); rim.position.set(130, 70, -150); scene.add(rim);
  const root = new THREE.Group(); scene.add(root);
  const carRoot = new THREE.Group(); scene.add(carRoot); carRoot.visible = false;
  Object.assign(G, { canvas, r, scene, cam, root, carRoot, key, rim });
  shadowBox(100);
  buildMaterials();
  buildCar();
  buildEngine(); buildVolumex(); buildTurbo(); buildIntake(); buildExhaust(); buildStand();
  G.ring = new THREE.Mesh(new THREE.TorusGeometry(1, 0.2, 12, 48), new THREE.MeshBasicMaterial({ color: HEX.red, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending }));
  G.ring.renderOrder = 12; root.add(G.ring);
  // Posición de reposo y dirección de despiece de cada pieza (desde el centro del conjunto).
  const C = V3(6, 6, 6), box = new THREE.Box3(), ctr = new THREE.Vector3();
  for (const o of root.children) {
    o.userData.base = o.position.clone();
    box.setFromObject(o); box.getCenter(ctr);
    const d = ctr.clone().sub(C); d.y *= 0.8;
    o.userData.exp = (o === G.eng.grp || o.isInstancedMesh || o === G.ring || o === G.stand) ? V3(0, 0, 0) : d.multiplyScalar(0.45);
  }
  root.traverse((o) => { if (o.isMesh && !(o.material instanceof THREE.MeshBasicMaterial)) { if (!o.isInstancedMesh) { o.geometry.computeBoundingSphere(); o.castShadow = o.geometry.boundingSphere.radius > 3.2; } o.receiveShadow = true; } });
  // Suelo del estudio: oscuro, recibe la sombra y se pierde en el fondo de marca.
  const floorM = new THREE.MeshStandardMaterial({ color: 0x131518, roughness: 0.78, metalness: 0.0, transparent: true });
  floorM.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vFl;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvFl = position.xy;');
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', '#include <common>\nvarying vec2 vFl;').replace('#include <opaque_fragment>', 'diffuseColor.a *= 1.0 - smoothstep(0.12, 1.0, length(vFl));\n#include <opaque_fragment>');
  };
  G.floor = new THREE.Mesh(new THREE.CircleGeometry(1, 96), floorM); G.floor.rotation.x = -Math.PI / 2; G.floor.receiveShadow = true; scene.add(G.floor);
  setFloor(-36, 330);
  // Composición: imagen lineal en coma flotante con MSAA y profundidad → oclusión ambiental, desenfoque óptico y curva.
  G.rt = new THREE.WebGLRenderTarget(W, H, { type: THREE.HalfFloatType, samples: 4, depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType) });
  G.post = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false, transparent: true, blending: THREE.NoBlending,
    uniforms: { tC: { value: G.rt.texture }, tD: { value: G.rt.depthTexture }, px: { value: new THREE.Vector2(1 / W, 1 / H) }, nf: { value: new THREE.Vector2(4, 2400) }, foc: { value: 150 }, ap: { value: 0 }, aoR: { value: 5 }, aoK: { value: 0.9 }, tanF: { value: 0.3 }, expo: { value: 1 } },
    vertexShader: 'varying vec2 u; void main(){ u = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `varying vec2 u; uniform sampler2D tC, tD; uniform vec2 px, nf; uniform float foc, ap, aoR, aoK, tanF, expo;
      float lin(vec2 q){ float z = texture2D(tD, q).x; return nf.x * nf.y / (nf.y - z * (nf.y - nf.x)); }
      float coc(float d){ return clamp(abs(d - foc) / d * ap, 0.0, 13.0); }
      vec3 aces(vec3 x){ return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0); }
      void main(){
        float d = lin(u); vec4 c = texture2D(tC, u);
        float r = coc(d);
        // Desenfoque óptico: disco de ángulo áureo; cada muestra solo cuenta si su propio círculo alcanza el píxel.
        if (ap > 0.0) { vec4 acc = c; float w = 1.0; float R = max(r, 1.0);
          float rm = 0.0; for (int k = 0; k < 4; k++) { vec2 o = vec2(k < 2 ? 9.0 : 0.0, k < 2 ? 0.0 : 9.0) * (k == 1 || k == 3 ? -1.0 : 1.0); rm = max(rm, min(coc(lin(u + o * px)), 13.0)); }
          R = max(r, rm * 0.8);
          if (R > 1.0) { for (int i = 1; i < 26; i++) { float f = sqrt(float(i) / 26.0) * R, a = float(i) * 2.39996; vec2 q = u + vec2(cos(a), sin(a)) * f * px; float dd = lin(q); float cs = coc(dd); if (dd > d + 2.0) cs = min(cs, r * 1.5); float ww = smoothstep(f - 1.0, f + 1.0, cs + 0.5); acc += texture2D(tC, q) * ww; w += ww; } c = acc / w; } }
        // Oclusión ambiental en pantalla: ennegrece juntas, rincones y contactos.
        float ao = 0.0;
        if (aoK > 0.0 && d < nf.y * 0.9) { float pr = aoR / (d * tanF) * 0.5; float n = 0.0;
          float h0 = fract(sin(dot(floor(u / px), vec2(12.9898, 78.233))) * 43758.5453) * 6.2831;
          for (int i = 0; i < 10; i++) { float f = (float(i) + 0.6) / 10.0, a = h0 + float(i) * 2.39996; vec2 o = vec2(cos(a) * px.x / px.y, sin(a)) * f * pr;
            float d1 = lin(u + o), d2 = lin(u - o); float dv = d - 0.5 * (d1 + d2);
            float rg = smoothstep(aoR * 3.0, aoR * 0.8, abs(d - d1)) * smoothstep(aoR * 3.0, aoR * 0.8, abs(d - d2));
            ao += smoothstep(0.02, 0.45, dv / aoR) * rg; }
          ao = ao / 10.0; }
        c.rgb *= 1.0 - aoK * ao;
        vec3 o = aces(c.rgb * expo);
        o = mix(o * 12.92, 1.055 * pow(max(o, 1e-5), vec3(1.0 / 2.4)) - 0.055, step(0.0031308, o));
        gl_FragColor = vec4(o * clamp(c.a, 0.0, 1.0), clamp(c.a, 0.0, 1.0));
      }`,
  });
  G.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), G.post); G.quad.frustumCulled = false;
  G.qScene = new THREE.Scene(); G.qScene.add(G.quad); G.qCam = new THREE.Camera();
  G.small = makeCanvas(W / 4, H / 4);
  G.ready = true;
}
function shadowBox(s) { const c = G.key.shadow.camera; c.left = -s; c.right = s; c.top = s; c.bottom = -s; c.near = 20; c.far = 700; c.updateProjectionMatrix(); }
function setFloor(y, rad) { G.floor.position.y = y; G.floor.scale.set(rad, rad, rad); }

function buildMaterials() {
  const fin = stripeTex(64, '#D3D7DB', '#24272B');
  fin.repeat.set(3, 1);
  const belt = stripeTex(8, '#33363B', '#0B0C0E', 256, 8);
  G.tex = { fin, belt };
  const ds = { side: THREE.DoubleSide };
  const heatTint = `{ float hb = vn3(vObj * 0.09 + 3.0); vec3 bronze = vec3(0.30, 0.24, 0.19), blue = vec3(0.16, 0.20, 0.34); diffuseColor.rgb = mix(diffuseColor.rgb, bronze, smoothstep(0.35, 0.8, hb) * 0.4); diffuseColor.rgb = mix(diffuseColor.rgb, blue, smoothstep(0.55, 0.85, hb) * 0.45); }`;
  G.M = {
    aluCast: mat(0x8b8f94, 0.6, 0.85, { clippingPlanes: [CUT.eng], ...ds, d: { grain: 5, bump: 0.10, rough: 0.12, dirt: 0.38 } }),
    head: mat(0xb0b4b8, 0.44, 0.92, { clippingPlanes: [CUT.eng], ...ds, d: { grain: 6, bump: 0.05, rough: 0.14, dirt: 0.25 } }),
    camCover: mat(0x9da1a5, 0.42, 0.92, { d: { grain: 7, bump: 0.06, rough: 0.14, dirt: 0.22 } }),
    polish: mat(0xe6e8ea, 0.16, 1.0, { d: { grain: 3, bump: 0.0, rough: 0.05, dirt: 0.05 } }),
    liner: mat(0x6a6e74, 0.28, 0.95, { clippingPlanes: [CUT.eng], ...ds, d: { grain: 9, bump: 0.02, rough: 0.1, dirt: 0.1 } }),
    steel: mat(0xc9cdd1, 0.24, 1.0, { d: { grain: 8, bump: 0.01, rough: 0.12, dirt: 0.12 } }),
    steelD: mat(0x83878c, 0.36, 0.95, { d: { grain: 7, bump: 0.03, rough: 0.16, dirt: 0.25 } }),
    piston: mat(0xc6c9cc, 0.3, 0.95, { d: { grain: 8, bump: 0.02, rough: 0.12, dirt: 0.2 } }),
    dark: mat(0x1c1e22, 0.6, 0.35, { d: { grain: 9, bump: 0.07, rough: 0.12, dirt: 0.2 } }),
    black: mat(0x101114, 0.72, 0.05, { d: { grain: 6, bump: 0.03, rough: 0.1, dirt: 0.1 } }),
    red: mat(0xa31a20, 0.5, 0.1, { d: { grain: 6, bump: 0.02, rough: 0.1, dirt: 0.15 } }),
    boot: mat(0xb8401c, 0.6, 0.0, { d: { grain: 6, bump: 0.02, rough: 0.1, dirt: 0.15 } }),
    hose: mat(0x143f6e, 0.46, 0.0, { ...ds, d: { grain: 4, bump: 0.02, rough: 0.12, dirt: 0.18 } }),   // manguitos azules, como en las fotos del vano
    tube: mat(0xb7bbc0, 0.3, 0.98, { ...ds, d: { grain: 1.6, bump: 0.0, rough: 0.16, dirt: 0.16 } }),
    tubeEx: mat(0x6e6761, 0.36, 0.95, { ...ds, d: { grain: 3, bump: 0.03, rough: 0.16, dirt: 0.15, tint: heatTint } }),
    vxBody: mat(0x9a9ea3, 0.55, 0.88, { clippingPlanes: [CUT.vx], ...ds, d: { grain: 5, bump: 0.09, rough: 0.12, dirt: 0.32 } }),
    vxCut: mat(0xb02028, 0.6, 0.1, { ...ds }),
    rotor: mat(0xd6d9dc, 0.22, 0.98, { d: { grain: 5, bump: 0.01, rough: 0.12, dirt: 0.08 } }),
    tcHouse: mat(0xa9adb2, 0.5, 0.9, { clippingPlanes: [CUT.tb], ...ds, d: { grain: 5, bump: 0.08, rough: 0.12, dirt: 0.25 } }),
    tbHouse: mat(0x4e443c, 0.7, 0.65, { clippingPlanes: [CUT.tb], ...ds, emissive: 0xff4a08, emissiveIntensity: 0, d: { grain: 6, bump: 0.14, rough: 0.12, dirt: 0.4 } }),
    wheel: mat(0xdde0e2, 0.2, 1.0, { ...ds, d: { grain: 6, bump: 0.0, rough: 0.08, dirt: 0.05 } }),
    wheelHot: mat(0x8a7a6a, 0.38, 0.9, { ...ds, emissive: 0xff4a08, emissiveIntensity: 0, d: { grain: 6, bump: 0.02, rough: 0.1, dirt: 0.15 } }),
    icCore: detail(new THREE.MeshStandardMaterial({ map: fin, color: 0xffffff, roughness: 0.5, metalness: 0.85, clippingPlanes: [CUT.ic], ...ds }), { grain: 4, bump: 0.02, rough: 0.1, dirt: 0.15 }),
    icFin: mat(0xc2c6c4, 0.4, 0.9, { clippingPlanes: [CUT.ic], ...ds, d: { grain: 3, bump: 0, rough: 0.05, dirt: 0.1 } }),
    icTank: mat(0xb0b4b8, 0.4, 0.95, { clippingPlanes: [CUT.ic], ...ds, d: { grain: 3, bump: 0.02, rough: 0.08, dirt: 0.06 } }),
    belt: detail(new THREE.MeshStandardMaterial({ map: belt, color: 0xffffff, roughness: 0.85, metalness: 0.0, ...ds }), { grain: 6, bump: 0.02, rough: 0.05, dirt: 0.1 }),
    coil: mat(0x9a5a1e, 0.35, 0.8, { emissive: HEX.yellow, emissiveIntensity: 0, d: { grain: 30, bump: 0.05, rough: 0.1, dirt: 0.1 } }),
    filter: mat(0x5a1512, 0.95, 0.0, { d: { grain: 9, bump: 0.05, rough: 0.05, dirt: 0.35 } }),
    filterCap: mat(0x17181b, 0.5, 0.1, { d: { grain: 6, bump: 0.03, rough: 0.1, dirt: 0.1 } }),
    valve: mat(0xd0d3d6, 0.22, 1.0, { d: { grain: 6, bump: 0.0, rough: 0.08, dirt: 0.08 } }),
    flap: mat(0xd9971a, 0.3, 0.9, { emissive: HEX.yellow, emissiveIntensity: 0, d: { grain: 6, bump: 0.0, rough: 0.08, dirt: 0.05 } }),
    glowChamber: new THREE.MeshBasicMaterial({ color: 0xff7a20, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false }),
  };
  // Piezas que no se vuelven transparentes con los rayos X (lo que se quiere enseñar por dentro).
  for (const k of ['steel', 'steelD', 'piston', 'rotor', 'wheel', 'wheelHot', 'valve', 'flap', 'coil', 'polish', 'dark', 'black', 'red', 'boot']) G.M[k].userData.solid = true;
  // Materiales que pueden atenuarse para el modo «rayos X» del circuito.
  const tubeAgain = () => mat(0xb7bbc0, 0.3, 0.98, { side: THREE.DoubleSide, d: { grain: 1.6, bump: 0.0, rough: 0.16, dirt: 0.16 } });
  G.M.tubeByp = tubeAgain(); G.M.tubeVx = tubeAgain();
  G.fadeable = Object.keys(G.M).filter((k) => !G.M[k].userData.solid && k !== 'glowChamber');
  for (const k of G.fadeable) G.M[k].transparent = true;
}

// ---------------------------------------------------------------------------
// Motor: bloque, culata, cigüeñal, bielas, pistones, árboles de levas y 16 válvulas.
function shapeOf(pts, holes = []) { const s = new THREE.Shape(); pts.forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y))); s.closePath(); for (const h of holes) { const p = new THREE.Path(); h.forEach(([x, y], i) => (i ? p.lineTo(x, y) : p.moveTo(x, y))); p.closePath(); s.holes.push(p); } return s; }
const circ = (cx, cy, r, n = 40) => Array.from({ length: n }, (_, i) => [cx + r * Math.cos((i / n) * 2 * Math.PI), cy + r * Math.sin((i / n) * 2 * Math.PI)]);
// Letras fundidas y pulidas de la tapa de balancines (como en la foto del motor del cliente).
function letterPlate(str, w, h) {
  const c = document.createElement('canvas'); c.width = 1024; c.height = Math.round(1024 * h / w);
  const g = c.getContext('2d'); g.font = `italic 900 ${c.height * 0.95}px "Red Hat Display"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#fff'; g.letterSpacing = '22px';
  g.fillText(str, 512, c.height * 0.54);
  const t = new THREE.CanvasTexture(c); t.anisotropy = 8;
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.42, metalness: 0.55, alphaMap: t, alphaTest: 0.5 });
  const grp = new THREE.Group();
  for (let i = 0; i < 6; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.rotation.x = -Math.PI / 2; p.position.y = i * 0.07; grp.add(p); }
  return grp;
}
function buildEngine() {
  const E = G.eng = {};
  const grp = E.grp = new THREE.Group(); G.root.add(grp);
  const add = (geo, m, x = 0, y = 0, z = 0) => mesh(geo, m, x, y, z, grp);
  G.M.boltClip = mat(0xb9bdc2, 0.3, 1.0, { clippingPlanes: [CUT.eng], d: { grain: 8, bump: 0, rough: 0.1, dirt: 0.15 } });
  const BC = G.M.boltClip;
  E.block = add(roundBox(58, 26, 27, 1.2), G.M.aluCast, 0, -4, 0);
  for (const x of [-26, -13, 0, 13, 26]) for (const z of [-13.7, 13.7]) add(roundBox(1.5, 21, 1.6, 0.5), G.M.aluCast, x, -4.5, z);
  for (const y of [-9, 1]) for (const z of [-13.6, 13.6]) add(roundBox(54, 1.0, 1.2, 0.4), G.M.aluCast, 0, y, z);
  for (const x of X_CYL) for (const z of [-13.6, 13.6]) add(cylZ(1.9, 0.9), BC, x, -4, z);           // tapones de fundición
  for (const z of [-13.6, 13.6]) add(roundBox(58.6, 1.5, 3, 0.4), G.M.aluCast, 0, -16.4, z);
  bolts([-26, -19.5, -13, -6.5, 0, 6.5, 13, 19.5, 26].map((x) => [x, -15.6, 14.2]), [0, 1, 0], 0.55, grp, BC);
  bolts([-26, -19.5, -13, -6.5, 0, 6.5, 13, 19.5, 26].map((x) => [x, -15.6, -14.2]), [0, 1, 0], 0.55, grp);
  add(roundBox(54, 7.5, 23, 1.6), G.M.aluCast, 0, -20.8, 0);
  for (let i = -5; i <= 5; i++) add(roundBox(0.7, 1.4, 21, 0.3), G.M.aluCast, i * 4.6, -24.9, 0);       // aletas del cárter
  add(new THREE.BoxGeometry(58.3, 0.45, 27.5), G.M.dark, 0, 9.0, 0).material = G.M.gasket = mat(0x2a2320, 0.8, 0.2, { clippingPlanes: [CUT.eng] });
  E.head = add(roundBox(58, 8.8, 28, 1.0), G.M.head, 0, 13.6, 0);
  add(roundBox(58.6, 1.0, 28.6, 0.4), G.M.head, 0, 17.8, 0);
  bolts([-27, -13, 0, 13, 27].flatMap((x) => [[x, 18.3, 13.1], [x, 18.3, -13.1]]), [0, 1, 0], 0.5, grp, BC);
  // Tapas de los árboles con nervios, tornillos y letras fundidas.
  E.covers = [-7.4, 7.4].map((z) => {
    const c = new THREE.Group(); c.position.set(0, 20.3, z); grp.add(c);
    mesh(roundBox(55, 4.8, 10.2, 1.9), G.M.camCover, 0, 0, 0, c);
    mesh(roundBox(56.4, 0.9, 11.4, 0.4), G.M.camCover, 0, -2.1, 0, c);
    for (const dz of [-3.4, 3.4]) mesh(roundBox(50, 0.5, 0.5, 0.2), G.M.polish, 0, 2.45, dz, c);
    const L = letterPlate('ABARTH', 30, 4.6); L.position.set(0, 2.42, 0); if (z < 0) L.rotation.y = Math.PI; c.add(L);
    bolts([-26.5, -13, 0, 13, 26.5].flatMap((x) => [[x, -1.6, 5.2], [x, -1.6, -5.2]]), [0, 1, 0], 0.42, c);
    return c;
  });
  // Bujías, capuchones y cables al distribuidor.
  X_CYL.forEach((x, i) => {
    add(new THREE.CylinderGeometry(0.95, 1.15, 4.2, 20), G.M.boot, x, 20.4, 0);
    add(new THREE.CylinderGeometry(1.2, 1.2, 0.6, 20), G.M.boot, x, 22.1, 0);
    cable([[x, 22.2, 0], [x + 1, 25.2, -0.6], [x + 5, 24.6, -1.2 + i * 0.5], [22 + i * 0.6, 24.2 + i * 0.35, -1 + i * 0.6], [31, 21, -3 + i * 1.4]], 0.36, G.M.black, grp);
  });
  add(cylX(3.6, 4.5), G.M.dark, 32.5, 20, -1); add(cylX(3.9, 0.7), G.M.steelD, 30.2, 20, -1);
  // Tapa de la distribución (delante) y volante de inercia (detrás).
  G.M.timing = mat(0x1a1c1f, 0.6, 0.2, { clippingPlanes: [CUT.eng], side: THREE.DoubleSide, d: { grain: 6, bump: 0.06, rough: 0.1, dirt: 0.15 } });
  add(roundBox(2.6, 38, 25, 1.2), G.M.timing, -30, 3.4, 0); add(roundBox(0.8, 30, 16, 0.4), G.M.timing, -31.4, 5, 0);
  bolts([[-31.4, 20.6, 10], [-31.4, 20.6, -10], [-31.4, 6, 11], [-31.4, 6, -11], [-31.4, -10, 11], [-31.4, -10, -11]], [-1, 0, 0], 0.5, grp, BC);
  const fly = extr(gearShape(11.6, 110, 0.5), 2.0, 0.05); fly.rotateY(Math.PI / 2);
  // Camisas y caras de corte pintadas de rojo, como en los motores seccionados de museo.
  E.liners = X_CYL.map((x) => add(new THREE.CylinderGeometry(5.35, 5.35, 18, 48, 1, true), G.M.liner, x, 0, 0));
  const rect = (x0, y0, x1, y1) => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  G.M.section = mat(0xa8171e, 0.55, 0.1, { side: THREE.DoubleSide, d: { grain: 5, bump: 0.02, rough: 0.08, dirt: 0.1 } }); G.M.section.userData.solid = true;
  const cols = [[-29, -24.85], [-14.15, -11.85], [-1.15, 1.15], [11.85, 14.15], [24.85, 29]];
  const secB = new THREE.Group();
  for (const [a, b] of cols) secB.add(new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(rect(a, -9.4, b, 8.78))), G.M.section));
  for (const [a, b] of [[-29, -27.4], [27.4, 29]]) secB.add(new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(rect(a, -17, b, -9.4))), G.M.section));
  const low = [[-29, 9.25]];
  for (const x of X_CYL) low.push([x - 5.1, 9.25], [x - 4.2, 10.6], [x - 1.0, 11.5], [x - 1.0, 17.5], [x + 1.0, 17.5], [x + 1.0, 11.5], [x + 4.2, 10.6], [x + 5.1, 9.25]);
  low.push([29, 9.25], [29, 18.2], [-29, 18.2]);
  const secH = new THREE.Mesh(new THREE.ShapeGeometry(shapeOf(low)), G.M.section);
  E.sect = new THREE.Group(); E.sect.add(secB, secH); E.sect.position.z = -0.02; grp.add(E.sect);
  E.plugsIn = X_CYL.map((x) => { const g = new THREE.Group(); mesh(new THREE.CylinderGeometry(0.75, 0.75, 6, 16), G.M.polish, 0, 14.6, 0, g); mesh(new THREE.CylinderGeometry(0.28, 0.28, 1, 10), G.M.steelD, 0, 11.2, 0, g); g.position.x = x; grp.add(g); return g; });
  // Destello de la combustión.
  E.flash = X_CYL.map((x) => { const m = add(new THREE.SphereGeometry(5.0, 28, 16), G.M.glowChamber.clone(), x, 9.2, 0); m.scale.set(1, 0.26, 1); m.renderOrder = 5; return m; });
  // Cigüeñal: apoyos, brazos con contrapeso, muñequillas y polea.
  E.crank = new THREE.Group(); E.crank.position.set(0, CRANK_Y, 0); grp.add(E.crank);
  for (const x of [-26.5, -13, 0, 13, 26.5]) mesh(cylX(2.0, 3.4), G.M.polish, x, 0, 0, E.crank);
  mesh(cylX(1.5, 8), G.M.steel, -31, 0, 0, E.crank); mesh(cylX(1.5, 8), G.M.steel, 29, 0, 0, E.crank);
  const web = []; const NW = 72;
  for (let i = 0; i < NW; i++) { const a = (i / NW) * 2 * Math.PI, back = Math.abs(Math.atan2(Math.sin(a - Math.PI), Math.cos(a - Math.PI))); const k = 1 - clamp((back - 1.0) / 0.35); const pinSide = 5.3 * Math.max(0.52, Math.cos(a)) ; const r = lerp(pinSide, 6.2, k); web.push([r * Math.cos(a), r * Math.sin(a)]); }
  // La forma se dibuja con la muñequilla hacia +x; al girarla queda x → arriba.
  const wg = extr(shapeOf(web), 1.5, 0.18); wg.translate(0, 0, -0.75);
  const basis = new THREE.Matrix4().makeBasis(V3(0, 1, 0), V3(0, 0, 1), V3(1, 0, 0)); wg.applyMatrix4(basis);
  X_CYL.forEach((x, i) => {
    const g = new THREE.Group(); g.position.x = x; g.rotation.x = -PHASE[i]; E.crank.add(g);
    for (const dx of [-3.0, 3.0]) { const w = mesh(wg, G.M.steelD, dx, 0, 0, g); void w; }
    mesh(cylX(1.75, 5), G.M.polish, 0, CRANK_R, 0, g);
  });
  E.fly = mesh(fly, G.M.steelD, 30.2, 0, 0, E.crank); mesh(cylX(9.6, 0.5), G.M.steel, 32.4, 0, 0, E.crank);
  E.pulley = mesh(pulleyGeo(4.3, 2.2), G.M.steelD, -33, 0, 0, E.crank);
  bolts([0, 1, 2, 3, 4].map((k) => [-34.3, 2.2 * Math.cos(k * 1.2566), 2.2 * Math.sin(k * 1.2566)]), [-1, 0, 0], 0.4, E.crank);
  // Pistones (corona, tres ranuras, falda) y bielas de sección en doble T.
  const pp = [[0, 2.9], [3.6, 2.9], [4.0, 3.1], [5.15, 3.1], [5.2, 3.0], [5.2, 2.3], [4.85, 2.3], [4.85, 1.95], [5.2, 1.95], [5.2, 1.4], [4.85, 1.4], [4.85, 1.05], [5.2, 1.05], [5.2, 0.5], [4.85, 0.5], [4.85, 0.1], [5.2, 0.1], [5.18, -3.1], [4.6, -3.1], [4.6, -0.6], [0, -0.6]];
  const pgeo = new THREE.LatheGeometry(pp.map(([a, b]) => new THREE.Vector2(a, b)), 56);
  const rg = new THREE.CylinderGeometry(5.24, 5.24, 0.3, 56, 1, true);
  E.pistons = X_CYL.map((x) => { const g = new THREE.Group(); g.position.x = x; grp.add(g); mesh(pgeo, G.M.piston, 0, 0, 0, g); for (const y of [2.12, 1.22, 0.3]) mesh(rg, G.M.steelD, 0, y, 0, g); mesh(cylX(1.1, 8.6), G.M.polish, 0, -1.6, 0, g); return g; });
  const rodPts = []; for (let i = 0; i <= 24; i++) { const a = Math.PI * 0.80 + (i / 24) * Math.PI * 1.40; rodPts.push([2.75 * Math.cos(a - Math.PI / 2 + Math.PI / 2), 2.75 * Math.sin(a)]); }
  const top = []; for (let i = 0; i <= 18; i++) { const a = -Math.PI * 0.22 + (i / 18) * Math.PI * 1.44; top.push([1.75 * Math.cos(a), ROD_L + 1.75 * Math.sin(a)]); }
  const rodShape = shapeOf([...rodPts, [1.2, 3.2], ...top, [-1.2, 3.2]], [circ(0, 0, 1.78), circ(0, ROD_L, 1.12, 28)]);
  const rgeo = extr(rodShape, 1.5, 0.12); rgeo.translate(0, 0, -0.75); rgeo.rotateY(Math.PI / 2);
  const flute = extr(shapeOf([[-0.62, 3.6], [0.62, 3.6], [0.45, ROD_L - 2.4], [-0.45, ROD_L - 2.4]]), 1.72, 0.02); flute.translate(0, 0, -0.86); flute.rotateY(Math.PI / 2);
  E.rods = X_CYL.map((x) => { const g = new THREE.Group(); g.position.x = x; grp.add(g); mesh(rgeo, G.M.steel, 0, 0, 0, g); mesh(flute, G.M.steelD, 0, 0, 0, g); for (const dz of [-2.35, 2.35]) mesh(new THREE.CylinderGeometry(0.42, 0.42, 3.2, 12), G.M.steelD, 0, -0.1, dz, g); return g; });
  // Árboles de levas y 16 válvulas inclinadas: el eje de cada válvula pasa por el centro de su árbol.
  const camGeo = extr(camShape(), 1.3, 0.1); camGeo.translate(0, 0, -0.65);
  camGeo.applyMatrix4(basis);                                  // el morro de la leva apunta a +Y
  E.cams = [-1, 1].map((s) => {
    const g = new THREE.Group(); g.position.set(0, CAMY, s * CAMZ); grp.add(g); g.userData = { s, lobes: [] };
    mesh(cylX(0.85, 59), G.M.polish, 0, 0, 0, g);
    for (const x of [-26, -13, 0, 13, 26]) mesh(cylX(1.35, 1.6), G.M.steelD, x, 0, 0, g);
    X_CYL.forEach((x, ci) => [-2.3, 2.3].forEach((dx) => g.userData.lobes.push([mesh(camGeo, G.M.steel, x + dx, 0, 0, g), ci])));
    return g;
  });
  const TILT = 0.3, DIST = CAMY - 9.9;
  const stem = new THREE.CylinderGeometry(0.27, 0.27, 4.4, 14); stem.translate(0, 2.2, 0);
  const vhead = new THREE.LatheGeometry([[0, -0.25], [2.0, -0.25], [2.05, 0.05], [1.5, 0.3], [0.7, 0.75], [0.3, 1.5], [0, 1.6]].map(([a, b]) => new THREE.Vector2(a, b)), 32);
  const tappet = new THREE.CylinderGeometry(1.25, 1.25, 0.9, 28);
  const coilPts = (n) => Array.from({ length: n * 14 + 1 }, (_, i) => V3(0.95 * Math.cos((i / 14) * 2 * Math.PI), (i / (n * 14)) * 2.7, 0.95 * Math.sin((i / 14) * 2 * Math.PI)));
  const spring = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(coilPts(5)), 170, 0.17, 8, false);
  const len = DIST / Math.cos(TILT) - CAM.base;               // de la cabeza al contacto con el círculo base
  E.valves = [];
  for (const s of [-1, 1]) X_CYL.forEach((x, ci) => [-2.3, 2.3].forEach((dx) => {
    const v = new THREE.Group(); v.rotation.x = s * TILT; grp.add(v);
    mesh(vhead, G.M.valve, 0, 0, 0, v); mesh(stem, G.M.valve, 0, 0, 0, v);
    mesh(tappet, G.M.polish, 0, len - 0.45, 0, v);
    const sp = mesh(spring, G.M.steelD, 0, 0, 0, v);
    v.userData = { sp, len, base: V3(x + dx, 9.9, s * (CAMZ - DIST * Math.tan(TILT))), axis: V3(0, Math.cos(TILT), s * Math.sin(TILT)) };
    E.valves.push({ v, ci, s });
  }));
}
const CAMY = 16.6, CAMZ = 5.6;
function pulleyGeo(r, w) {
  const p = [[0, -w / 2], [r + 0.5, -w / 2], [r + 0.5, -w / 2 + 0.3], [r, -w / 2 + 0.35]];
  for (let i = 0; i < 4; i++) { const y = -w / 2 + 0.45 + i * ((w - 0.9) / 4), d = (w - 0.9) / 4; p.push([r, y], [r - 0.25, y + d * 0.3], [r - 0.25, y + d * 0.7], [r, y + d]); }
  p.push([r, w / 2 - 0.35], [r + 0.5, w / 2 - 0.3], [r + 0.5, w / 2], [r * 0.82, w / 2], [r * 0.72, w / 2 - 0.5], [0, w / 2 - 0.5]);
  const g = new THREE.LatheGeometry(p.map(([a, b]) => new THREE.Vector2(a, b)), 64); g.rotateZ(Math.PI / 2); return g;
}
// Ciclo de cuatro tiempos: c = grados de cigüeñal desde el PMS de explosión de cada cilindro.
const IN_MAX = (470 / 180) * Math.PI, EX_MAX = (250 / 180) * Math.PI;
function poseEngine(theta) {
  const E = G.eng;
  E.crank.rotation.x = -theta;
  X_CYL.forEach((x, i) => {
    const a = theta + PHASE[i];
    const pinY = CRANK_Y + CRANK_R * Math.cos(a), pinZ = -CRANK_R * Math.sin(a);
    const top = CRANK_Y + CRANK_R * Math.cos(a) + Math.sqrt(ROD_L ** 2 - (CRANK_R * Math.sin(a)) ** 2);
    E.pistons[i].position.y = top + 1.6;
    E.rods[i].position.set(x, pinY, pinZ);
    E.rods[i].rotation.x = Math.atan2(-pinZ, top - pinY);
    const c = (((theta - FIRE[i] * Math.PI) % (4 * Math.PI)) + 4 * Math.PI) % (4 * Math.PI);
    E.flash[i].userData.k = c < 1.6 ? Math.exp(-c * 2.2) : c > 4 * Math.PI - 0.15 ? 0.6 : 0;
    E.flash[i].position.y = 9.4;
  });
  const camAng = (ci, s) => (theta - FIRE[ci] * Math.PI - (s > 0 ? IN_MAX : EX_MAX)) / 2;
  // Contacto: la leva empuja la válvula en la dirección opuesta a su eje (hacia abajo y hacia dentro).
  for (const g of E.cams) for (const [l, ci] of g.userData.lobes) l.rotation.x = Math.PI + g.userData.s * 0.3 - camAng(ci, g.userData.s);
  for (const { v, ci, s } of E.valves) {
    const lift = camLift(camAng(ci, s)), u = v.userData;
    v.position.copy(u.base).addScaledVector(u.axis, -lift);
    const free = u.len - 0.9 - 1.75;                          // muelle entre el asiento (fijo) y el taqué
    u.sp.position.y = 1.75 + lift; u.sp.scale.y = (free - lift) / 2.7;
  }
}

// ---------------------------------------------------------------------------
// Volumex: carcasa en ocho, dos rotores de tres lóbulos, engranajes de sincronía, polea con embrague electromagnético.
const VX = { x0: -26, x1: -7, cy: -3.2, cz: 27, R0: 2.9, tip: 4.35 };
const RATIO = 4.3 / 3.1;                                       // desarrollo de la correa: polea del cigüeñal / polea del Volumex
function buildVolumex() {
  const X = G.vx = {};
  const grp = X.grp = new THREE.Group(); G.root.add(grp);
  const yU = X.yU = VX.cy + VX.R0, yD = X.yD = VX.cy - VX.R0, L = VX.x1 - VX.x0;
  // Contorno en ocho (dos cilindros que se cortan), con radio dado.
  const eight = (R) => { const k = Math.acos(VX.R0 / R), p = []; for (let i = 0; i <= 48; i++) { const a = -Math.PI / 2 + k + (i / 48) * (2 * Math.PI - 2 * k); p.push([R * Math.cos(a), VX.R0 + R * Math.sin(a)]); } for (let i = 0; i <= 48; i++) { const a = Math.PI / 2 + k + (i / 48) * (2 * Math.PI - 2 * k); p.push([R * Math.cos(a), -VX.R0 + R * Math.sin(a)]); } return p; };
  const Rh = VX.tip + 0.12, Ro = Rh + 1.0;
  const along = (g, x) => { g.rotateY(Math.PI / 2); g.translate(x, VX.cy, VX.cz); return g; };
  X.body = mesh(along(extr(shapeOf(eight(Ro), [eight(Rh)]), L, 0.12), VX.x0), G.M.vxBody, 0, 0, 0, grp);
  // Aletas de refrigeración de la carcasa y bridas con tornillos.
  for (let i = 0; i < 9; i++) mesh(along(extr(shapeOf(eight(Ro + 0.75), [eight(Ro - 0.1)]), 0.38, 0.08), VX.x0 + 1.9 + i * 1.75), G.M.vxBody, 0, 0, 0, grp);
  for (const x of [VX.x0 - 0.2, VX.x1 - 0.9]) mesh(along(extr(shapeOf(eight(Ro + 1.0), [eight(Rh)]), 0.9, 0.1), x), G.M.vxBody, 0, 0, 0, grp);
  X.endF = mesh(along(extr(shapeOf(eight(Ro + 0.8), [circ(0, VX.R0, 1.5), circ(0, -VX.R0, 1.5)]), 1.0, 0.15), VX.x0 - 1.5), G.M.vxBody, 0, 0, 0, grp);
  X.endR = mesh(along(extr(shapeOf(eight(Ro + 0.8)), 4.6, 0.4), VX.x1 + 0.3), G.M.vxBody, 0, 0, 0, grp);
  const rimPts = (R, x) => eight(R).filter((_, i) => i % 8 === 4).map(([a, b]) => [x, VX.cy + b, VX.cz - a]);
  G.M.boltVx = mat(0xb9bdc2, 0.3, 1.0, { clippingPlanes: [CUT.vx], d: { grain: 8, bump: 0, rough: 0.1, dirt: 0.15 } });
  bolts(rimPts(Ro + 0.35, VX.x0 - 1.7), [-1, 0, 0], 0.42, grp, G.M.boltVx); bolts(rimPts(Ro + 0.35, VX.x1 + 5.3), [1, 0, 0], 0.42, grp, G.M.boltVx);
  for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3; for (const c of [-1, 1]) if (c * Math.cos(a) > -0.6) { const r = mesh(roundBox(0.8, 3.4, 0.6, 0.25), G.M.vxBody, VX.x1 + 5.2, VX.cy + c * VX.R0 + 2.5 * Math.cos(a), VX.cz + 2.5 * Math.sin(a), grp); r.rotation.x = a; } }
  for (const c of [-1, 1]) mesh(cylX(1.5, 1.2), G.M.vxBody, VX.x1 + 5.4, VX.cy + c * VX.R0, VX.cz, grp);
  // Cara de corte pintada: aparece al retirar la tapa delantera.
  X.sect = mesh(along(new THREE.ShapeGeometry(shapeOf(eight(Ro), [eight(Rh)])), 0), G.M.section, 0, 0, 0, grp);
  // Bocas con brida: entrada por fuera (+Z), salida hacia el bloque (−Z).
  for (const s of [1, -1]) { mesh(cylZ(3.0, 2.6, 40, true), G.M.vxBody, -16.5, VX.cy, VX.cz + s * (Ro + 0.6), grp); mesh(roundBox(9, 7.4, 1.0, 0.4), G.M.vxBody, -16.5, VX.cy, VX.cz + s * (Ro + 0.1), grp); bolts([[-20.3, 3.0], [-12.7, 3.0], [-20.3, -3.0], [-12.7, -3.0]].map(([x, y]) => [x, VX.cy + y, VX.cz + s * (Ro + 0.7)]), [0, 0, s], 0.4, grp); }
  // Rotores bilobulares con su eje.
  const rg = extr(rootsShape(VX.R0), L - 1.0, 0.06); rg.rotateY(Math.PI / 2); rg.translate(VX.x0 + 0.5, 0, 0);
  X.rotU = mesh(rg, G.M.rotor, 0, yU, VX.cz, grp); X.rotD = mesh(rg, G.M.rotor, 0, yD, VX.cz, grp);
  for (const y of [yU, yD]) mesh(cylX(0.95, y === yU ? L + 16 : L + 6), G.M.polish, (VX.x0 + VX.x1) / 2 - (y === yU ? 5 : 0), y, VX.cz, grp);
  // Rodamiento delantero, polea acanalada, bobina del electroimán y plato de arrastre con sus flejes.
  mesh((() => { const g = new THREE.TorusGeometry(1.35, 0.32, 14, 40); g.rotateY(Math.PI / 2); return g; })(), G.M.steelD, VX.x0 - 1.2, yU, VX.cz, grp);
  const PX = -33; X.PX = PX;
  X.pulley = new THREE.Group(); X.pulley.position.set(PX, yU, VX.cz); grp.add(X.pulley);
  mesh(pulleyGeo(3.1, 2.2), G.M.steelD, 0, 0, 0, X.pulley);
  for (let i = 0; i < 6; i++) { const a = (i / 6) * 2 * Math.PI; mesh(cylX(0.45, 0.5, 20), G.M.black, -0.75, 1.75 * Math.cos(a), 1.75 * Math.sin(a), X.pulley); }
  X.coil = new THREE.Group(); X.coil.position.set(PX + 2.5, yU, VX.cz); grp.add(X.coil);
  mesh((() => { const c = new THREE.TorusGeometry(2.35, 0.72, 18, 56); c.rotateY(Math.PI / 2); return c; })(), G.M.coil, 0, 0, 0, X.coil);
  mesh(cylX(3.3, 0.7), G.M.steelD, 1.0, 0, 0, X.coil); mesh(cylX(1.5, 4.4), G.M.vxBody, 2.2, 0, 0, X.coil);
  X.wire = cable([[PX + 3, yU + 3, VX.cz], [PX + 4, yU + 7, VX.cz - 2], [PX + 9, yU + 9.5, VX.cz - 6], [-12, 11, 15.5]], 0.3, G.M.red, grp);
  X.plate = new THREE.Group(); X.plate.position.set(PX - 2, yU, VX.cz); grp.add(X.plate);
  const tri = []; for (let i = 0; i < 72; i++) { const a = (i / 72) * 2 * Math.PI, r = 2.55 + 0.45 * Math.cos(3 * a); tri.push([r * Math.cos(a), r * Math.sin(a)]); }
  mesh((() => { const g = extr(shapeOf(tri, [circ(0, 0, 1.0)]), 0.45, 0.08); g.rotateY(Math.PI / 2); return g; })(), G.M.polish, 0, 0, 0, X.plate);
  mesh(cylX(1.0, 1.3), G.M.steelD, -0.3, 0, 0, X.plate); bolts([0, 1, 2].map((k) => [-0.1, 2.1 * Math.cos(k * 2.0944), 2.1 * Math.sin(k * 2.0944)]), [-1, 0, 0], 0.36, X.plate);
  // Soporte al bloque.
  for (const x of [-23, -10]) mesh(roundBox(2.2, 2.2, 9, 0.6), G.M.aluCast, x, 3.6, 18, grp);
  // Correa: tangentes exteriores entre las dos poleas.
  const c1 = new THREE.Vector2(CRANK_Y, 0), c2 = new THREE.Vector2(yU, VX.cz);
  const bg = beltGeometry(beltLoop(c1, 4.3 + 0.12, c2, 3.1 + 0.12), PX, 1.5, 0.42);
  X.belt = mesh(bg.geo, G.M.belt, 0, 0, 0, grp); X.beltLen = bg.len;
  X.beltRep = Math.round(bg.len / 7); G.tex.belt.repeat.set(X.beltRep, 1);
}

// Correa cerrada alrededor de dos poleas, en coordenadas (y, z).
function beltLoop(c1, r1, c2, r2, n = 240) {
  const d = c2.clone().sub(c1), D = d.length(), base = Math.atan2(d.y, d.x);
  const phi = Math.acos((r1 - r2) / D);
  const pts = [];
  const arc = (c, r, a0, a1, k) => { for (let i = 0; i <= k; i++) { const a = a0 + (a1 - a0) * (i / k); pts.push(new THREE.Vector2(c.x + r * Math.cos(a), c.y + r * Math.sin(a))); } };
  arc(c1, r1, base + phi, base + 2 * Math.PI - phi, Math.round(n * 0.6));
  arc(c2, r2, base - phi, base + phi, Math.round(n * 0.4));
  pts.push(pts[0].clone());
  return pts;
}
// Banda con espesor real: cara interior, exterior y cantos.
function beltGeometry(pts, x, width, thick) {
  const pos = [], uv = [], nor = [], idx = [], n = pts.length;
  const acc = [0]; for (let i = 1; i < n; i++) acc.push(acc[i - 1] + pts[i].distanceTo(pts[i - 1]));
  const L = acc[n - 1];
  const N = pts.map((p, i) => { const a = pts[i === 0 ? n - 2 : i - 1], b = pts[i === n - 1 ? 1 : i + 1]; const t = b.clone().sub(a).normalize(); return new THREE.Vector2(t.y, -t.x); });
  const h = width / 2;
  const strips = [[-h, thick, h, thick, 1, 0], [h, 0, -h, 0, -1, 0], [h, thick, h, 0, 0, 1], [-h, 0, -h, thick, 0, -1]];
  for (const [xa, ra, xb, rb, nr, nx] of strips) {
    const b0 = pos.length / 3;
    for (let i = 0; i < n; i++) { const p = pts[i], m = N[i]; for (const [xx, rr] of [[xa, ra], [xb, rb]]) { pos.push(x + xx, p.x + m.x * rr, p.y + m.y * rr); nor.push(nx, m.x * nr, m.y * nr); } uv.push(acc[i] / L, 0, acc[i] / L, 1); }
    for (let i = 0; i < n - 1; i++) { const a = b0 + i * 2; idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setIndex(idx);
  return { geo, len: L };
}

// ---------------------------------------------------------------------------
// Turbo KKK: turbina (escape, −Z) y compresor (+Z) sobre el mismo eje, detrás del motor (+X).
const TB = { x: 46, y: -1, zc: 4, zt: -12 };
function volute(cx, cy, cz, R, r0, r1, aEnd, m, dir = 1) {
  const pts = [];
  for (let i = 0; i <= 64; i++) { const a = aEnd - dir * Math.PI * 1.9 * (1 - i / 64); const rr = R + (r0 + (r1 - r0) * (i / 64)) * 0.75; pts.push(V3(cx + rr * Math.cos(a), cy + rr * Math.sin(a), cz)); }
  const cv = new THREE.CatmullRomCurve3(pts), seg = 128, rad = 32;
  const geo = new THREE.TubeGeometry(cv, seg, 1, rad, false);
  const p = geo.attributes.position, tmp = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    const u = Math.floor(i / (rad + 1)) / seg, rr = r0 + (r1 - r0) * u, c = cv.getPointAt(u);
    tmp.set(p.getX(i), p.getY(i), p.getZ(i)).sub(c).normalize().multiplyScalar(rr).add(c); p.setXYZ(i, tmp.x, tmp.y, tmp.z);
  }
  geo.computeVertexNormals();
  const me = new THREE.Mesh(geo, m); me.userData.end = cv.getPointAt(1); return me;
}
// Rodete con álabes reales: superficie reglada entre la línea del cubo y la de la punta, con ángulo de ataque a la entrada.
function wheel({ n, R, eye, hub, L, wrap, exitH, m, split = true }) {
  const g = new THREE.Group(), S = 14;
  const hubC = (s) => { const a = s * Math.PI / 2; return [hub + (R - hub) * (1 - Math.cos(a)), L * (1 - Math.sin(a))]; };
  const tipC = (s) => { const a = s * Math.PI / 2; return [eye + (R - eye) * (1 - Math.cos(a)), exitH + (L - exitH) * (1 - Math.sin(a))]; };
  const lathe = [[0, L + 0.7], [hub * 0.7, L + 0.55], [hub, L]]; for (let i = 0; i <= 20; i++) lathe.push(hubC(i / 20)); lathe.push([R, -0.25], [R * 0.6, -0.5], [0, -0.5]);
  const lg = new THREE.LatheGeometry(lathe.map(([r, z]) => new THREE.Vector2(r, z)), 64); lg.rotateX(Math.PI / 2); mesh(lg, m, 0, 0, 0, g);
  const nut = new THREE.CylinderGeometry(hub * 0.7, hub * 0.7, 0.7, 6); nut.rotateX(Math.PI / 2); mesh(nut, G.M.steelD, 0, 0, L + 0.8, g);
  const pos = [], idx = [];
  for (let k = 0; k < n * (split ? 2 : 1); k++) {
    const half = split && k % 2 === 1, a0 = (k / (n * (split ? 2 : 1))) * 2 * Math.PI, s0 = half ? 0.35 : 0;
    for (const th of [-0.05, 0.05]) {
      const b = pos.length / 3;
      for (let i = 0; i <= S; i++) { const s = s0 + (1 - s0) * (i / S), tw = wrap * (1 - s) ** 2; const h = hubC(s), t = tipC(s); for (let j = 0; j <= 3; j++) { const q = j / 3, r = lerp(h[0], t[0], q), z = lerp(h[1], t[1], q), a = a0 + tw * (0.75 + 0.35 * q) + th / Math.max(1, r) * (1.6 - q); pos.push(r * Math.cos(a), r * Math.sin(a), z); } }
      for (let i = 0; i < S; i++) for (let j = 0; j < 3; j++) { const a = b + i * 4 + j; idx.push(a, a + 1, a + 4, a + 1, a + 5, a + 4); }
    }
  }
  const bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setIndex(idx); bg.computeVertexNormals(); mesh(bg, m, 0, 0, 0, g);
  return g;
}
function shroud(pts, m, x, y, z, parent) { const g = new THREE.LatheGeometry(pts.map(([r, h]) => new THREE.Vector2(r, h)), 72); g.rotateX(Math.PI / 2); return mesh(g, m, x, y, z, parent); }
function buildTurbo() {
  const T = G.tb = {};
  const grp = T.grp = new THREE.Group(); G.root.add(grp);
  const c = G.M.tcHouse, h = G.M.tbHouse;
  // Compresor: caracol, envolvente que sigue al rodete, boca de aspiración y contraplato atornillado.
  T.comp = volute(TB.x, TB.y, TB.zc, 5.6, 1.1, 3.0, 0, c); grp.add(T.comp);
  shroud([[5.9, 0.9], [5.3, 1.0], [4.6, 1.6], [3.75, 2.9], [3.55, 4.2], [3.6, 6.6], [4.0, 6.9], [4.0, 6.0], [4.0, 4.4], [4.6, 3.0], [5.8, 2.2]], c, TB.x, TB.y, TB.zc, grp);
  shroud([[0.6, -1.4], [7.2, -1.4], [7.6, -1.6], [7.6, -2.6], [7.0, -2.9], [3.0, -3.1], [0.6, -3.1]], c, TB.x, TB.y, TB.zc, grp);
  bolts(Array.from({ length: 8 }, (_, i) => [TB.x + 7.0 * Math.cos(i * 0.785 + 0.2), TB.y + 7.0 * Math.sin(i * 0.785 + 0.2), TB.zc - 3.0]), [0, 0, -1], 0.42, grp);
  const ce = T.comp.userData.end;
  mesh(new THREE.CylinderGeometry(2.7, 3.0, 5, 40, 1, true), c, ce.x, ce.y + 2.4, ce.z, grp);
  // Turbina: caracola de fundición, brida de entrada, envolvente y salida axial.
  T.turb = volute(TB.x, TB.y, TB.zt, 5.4, 1.3, 3.2, Math.PI, h, -1); grp.add(T.turb);
  shroud([[5.7, -0.9], [5.1, -1.0], [4.4, -1.6], [3.95, -2.9], [3.95, -6.2], [4.9, -6.3], [4.9, -5.4], [4.35, -5.2], [4.4, -3.4], [5.0, -2.6], [5.8, -2.1]], h, TB.x, TB.y, TB.zt, grp);
  shroud([[0.6, 1.4], [6.6, 1.4], [7.2, 1.6], [7.2, 2.5], [6.6, 2.8], [2.6, 3.0], [0.6, 3.0]], h, TB.x, TB.y, TB.zt, grp);
  const te = T.turb.userData.end; T.te = te; T.ce = ce;
  mesh(new THREE.CylinderGeometry(3.2, 2.9, 3.4, 40, 1, true), h, te.x, te.y + 1.7, te.z, grp).rotation.x = Math.PI;
  mesh(roundBox(8.6, 1.1, 7.6, 0.5), h, te.x, te.y + 3.4, te.z, grp);
  bolts([[-3.5, -3], [3.5, -3], [-3.5, 3], [3.5, 3]].map(([a, b]) => [te.x + a, te.y + 4.0, te.z + b]), [0, 1, 0], 0.5, grp);
  // Cuerpo central con cojinetes, aletas de fundición, abrazadera en V y tubos de aceite.
  shroud([[2.6, -4.4], [3.0, -4.2], [2.7, -2.2], [2.5, 0], [2.7, 2.2], [3.0, 4.0], [2.6, 4.2]], G.M.steelD, TB.x, TB.y, (TB.zc + TB.zt) / 2, grp);
  for (const z of [-8.6, -0.1]) { const tr = new THREE.TorusGeometry(3.5, 0.45, 12, 64); mesh(tr, G.M.steel, TB.x, TB.y, z + 0.2, grp); }
  mesh(roundBox(3.4, 2.4, 3.6, 0.5), G.M.steelD, TB.x, TB.y + 3.1, -4, grp); mesh(new THREE.CylinderGeometry(0.7, 0.7, 1.6, 6), G.M.polish, TB.x, TB.y + 4.9, -4, grp);
  T.oil1 = cable([[TB.x, TB.y + 5.4, -4], [TB.x - 1, TB.y + 9, -4.5], [38, 13, -7], [30, 12, -9]], 0.42, G.M.steel, grp);
  T.oil2 = cable([[TB.x, TB.y - 3, -4], [TB.x - 1, TB.y - 9, -4], [38, -17, -3], [27, -19, -3]], 0.75, G.M.black, grp);
  mesh(cylZ(0.55, 17), G.M.polish, TB.x, TB.y, (TB.zc + TB.zt) / 2, grp);
  T.cw = wheel({ n: 6, R: 5.0, eye: 3.4, hub: 1.0, L: 4.2, wrap: 1.0, exitH: 0.75, m: G.M.wheel }); T.cw.position.set(TB.x, TB.y, TB.zc - 0.6); grp.add(T.cw);
  T.tw = wheel({ n: 11, R: 4.8, eye: 3.7, hub: 1.15, L: 3.6, wrap: -0.8, exitH: 0.9, m: G.M.wheelHot, split: false }); T.tw.rotation.y = Math.PI; T.twSpin = new THREE.Group(); T.twSpin.position.set(TB.x, TB.y, TB.zt + 0.6); T.twSpin.add(T.tw); grp.add(T.twSpin);
}

// ---------------------------------------------------------------------------
// Admisión: filtro, derivación con mariposa, antirretorno, intercooler, colector y válvula de alivio.
const Q_Y = (tan) => new THREE.Quaternion().setFromUnitVectors(V3(0, 1, 0), tan);
function buildIntake() {
  const I = G.in = {};
  G.M.valveBody = mat(0x9a9ea3, 0.45, 0.9, { side: THREE.DoubleSide, d: { grain: 5, bump: 0.07, rough: 0.12, dirt: 0.25 } });
  // Filtro: bote cilíndrico negro con toma lateral, como en las fotos y en el esquema de fábrica; dentro, el cartucho plisado.
  I.fil = new THREE.Group(); I.fil.position.set(-49, -6, 44); G.root.add(I.fil);
  G.M.can = mat(0x1b1d20, 0.5, 0.35, { side: THREE.DoubleSide, d: { grain: 5, bump: 0.05, rough: 0.12, dirt: 0.2 } });
  mesh((() => { const g = new THREE.LatheGeometry([[0, -9.6], [6.6, -9.4], [7.6, -8.6], [7.6, -7.4], [7.95, -7.2], [7.95, -6.6], [7.6, -6.4], [7.6, 6.2], [7.95, 6.4], [7.95, 7.0], [7.6, 7.2], [7.4, 8.0], [5.2, 8.9], [3.0, 9.2], [2.75, 11.2]].map(([a, b]) => new THREE.Vector2(a, b)), 64); g.rotateZ(-Math.PI / 2); return g; })(), G.M.can, 0, 0, 0, I.fil);
  const NP = 60, fg = new THREE.CylinderGeometry(5.6, 5.6, 13, NP * 4, 2, true), pp = fg.attributes.position;
  for (let i = 0; i < pp.count; i++) { const x = pp.getX(i), z = pp.getZ(i), a = Math.atan2(z, x), k = 1 + 0.06 * Math.cos(a * NP); pp.setX(i, x * k); pp.setZ(i, z * k); }
  fg.computeVertexNormals(); fg.rotateZ(Math.PI / 2); G.M.paper = mat(0xb9a57a, 0.95, 0, { side: THREE.DoubleSide }); G.M.paper.userData.solid = true;
  mesh(fg, G.M.paper, 0, 0, 0, I.fil);
  { const g = new THREE.CylinderGeometry(3.0, 3.6, 7, 36, 1, true); const q = mesh(g, G.M.can, -4.6, -5.4, 6.6, I.fil); q.rotation.x = 2.25; const lip = mesh(new THREE.TorusGeometry(3.05, 0.35, 10, 40).rotateX(Math.PI / 2), G.M.can, 0, 3.5, 0, q); void lip; }
  for (let i = 0; i < 6; i++) { const a = i * 1.0472; mesh(roundBox(1.2, 0.5, 1.4, 0.2), G.M.steel, 6.7, 7.9 * Math.cos(a), 7.9 * Math.sin(a), I.fil).rotation.x = a; }
  const T = G.M.tube;
  const J1 = [-27, -6, 41], J2 = [16, -10, 21];
  pipe('filt', [[-38.4, -6, 44], [-33, -6, 43.5], J1], 2.6, T);
  pipe('vin', [J1, [-22, -5, 39.5], [-16.5, VX.cy, 37.5], [-16.5, VX.cy, VX.cz + 7.2]], 2.5, T, { coupler: false });
  pipe('vout', [[-16.5, VX.cy, VX.cz - 7.0], [-15, -6, 19.4], [-4, -10, 19.8], [8, -10, 20.6], J2], 2.5, G.M.tubeVx);
  pipe('byp', [J1, [-20, -11, 42], [-2, -15, 38], [9, -14, 29], J2], 2.4, G.M.tubeByp, { coupler: false });
  pipe('tin', [J2, [30, -9, 22], [TB.x - 2, TB.y - 2, 21], [TB.x, TB.y, 17], [TB.x, TB.y, TB.zc + 6.8]], 2.9, T);
  const ce = G.tb.ce;
  pipe('cout', [[ce.x, ce.y + 4.6, ce.z], [ce.x + 0.6, 10, TB.zc - 1], [57.4, 18, -7], [57.0, 24, -12]], 2.7, T);
  pipe('iclink', [[27.4, 34, -12], [22.5, 34.4, -11], [19.6, 34.6, -5], [19.6, 34.6, 5], [22.5, 34.4, 11], [27.4, 34, 12]], 2.6, T);
  pipe('icout', [[57.0, 24, 12], [56.4, 19.4, 15], [50, 16.4, 22], [41, 16, 23], [32.6, 16, 22.8]], 2.6, T);
  for (const p of [J1, J2]) { const s = mesh(new THREE.SphereGeometry(3.0, 32, 20), T, ...p); (I.joints ??= []).push(s); }
  // Mariposa de la derivación: cuerpo, eje, plato y actuador con su varilla.
  const bpc = PIPES.byp.curve;
  I.byp = new THREE.Group(); I.byp.position.copy(bpc.getPointAt(0.5)); I.byp.quaternion.copy(Q_Y(bpc.getTangentAt(0.5))); G.root.add(I.byp);
  mesh(new THREE.LatheGeometry([[2.45, -2.6], [3.6, -2.6], [3.6, -1.9], [2.95, -1.7], [2.95, 1.7], [3.6, 1.9], [3.6, 2.6], [2.45, 2.6]].map(([a, b]) => new THREE.Vector2(a, b)), 48), G.M.valveBody, 0, 0, 0, I.byp);
  I.bypFlap = new THREE.Group(); I.byp.add(I.bypFlap);
  mesh(new THREE.CylinderGeometry(2.36, 2.36, 0.28, 40), G.M.flap, 0, 0, 0, I.bypFlap); mesh(cylX(0.34, 9.4), G.M.polish, 0.8, 0, 0, I.bypFlap);
  const lev = mesh(roundBox(0.5, 0.8, 3.4, 0.2), G.M.steel, 5.2, 0, 1.2, I.bypFlap); void lev;
  I.act = new THREE.Group(); I.act.position.set(5.2, -7.5, 2.8); I.byp.add(I.act);
  mesh(new THREE.CylinderGeometry(2.0, 2.0, 2.4, 36), G.M.dark, 0, 0, 0, I.act); mesh(new THREE.TorusGeometry(2.05, 0.16, 8, 48).rotateX(Math.PI / 2), G.M.steel, 0, 0.2, 0, I.act); mesh(new THREE.CylinderGeometry(0.3, 0.3, 6.6, 12), G.M.polish, 0, 4, 0, I.act);
  // Antirretorno en la salida del Volumex: clapeta con bisagra.
  const vo = PIPES.vout.curve;
  I.chk = new THREE.Group(); I.chk.position.copy(vo.getPointAt(0.68)); I.chk.quaternion.copy(Q_Y(vo.getTangentAt(0.68))); G.root.add(I.chk);
  mesh(new THREE.LatheGeometry([[2.55, -3.2], [3.8, -3.2], [3.8, -2.4], [3.3, -2.1], [3.3, 2.1], [3.8, 2.4], [3.8, 3.2], [2.55, 3.2]].map(([a, b]) => new THREE.Vector2(a, b)), 48), G.M.valveBody, 0, 0, 0, I.chk);
  mesh(new THREE.TorusGeometry(2.25, 0.24, 10, 48).rotateX(Math.PI / 2), G.M.polish, 0, -0.9, 0, I.chk);
  I.chkFlap = new THREE.Group(); I.chkFlap.position.set(-2.3, -0.55, 0); I.chk.add(I.chkFlap);
  mesh(new THREE.CylinderGeometry(2.3, 2.3, 0.26, 40), G.M.flap, 2.3, 0, 0, I.chkFlap); mesh(cylZ(0.3, 3.4), G.M.polish, 0, 0, 0, I.chkFlap);
  // Dos intercoolers en la zaga, uno junto a otro, con las aletas a la vista, cajas fundidas y bocas hacia abajo (fotos del cliente).
  I.ic = new THREE.Group(); I.ic.position.set(42, 34, 0); G.root.add(I.ic);
  for (const s of [-1, 1]) {
    const q = new THREE.Group(); q.position.z = s * 12; I.ic.add(q);
    for (const y of [-3.3, 3.3]) for (const z of [-9.6, 9.6]) mesh(roundBox(25, 0.7, 1.4, 0.2), G.M.icTank, 0, y, z, q);
    for (let i = 0; i < 9; i++) { const z = -9.4 + i * 2.35; mesh(new THREE.BoxGeometry(24.4, 6.2, 0.5), G.M.icTank, 0, 0, z, q); if (i < 8) mesh(new THREE.BoxGeometry(24.4, 5.9, 1.75), G.M.icCore, 0, 0, z + 1.17, q); }
    // Aletas inclinadas en la cara superior.
    const fins = new THREE.InstancedMesh(new THREE.BoxGeometry(0.16, 0.5, 1.7), G.M.icFin, 8 * 44), mm = new THREE.Matrix4(), qq = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.5, 0)); let n = 0;
    for (let i = 0; i < 8; i++) for (let k = 0; k < 44; k++) fins.setMatrixAt(n++, mm.compose(V3(-11.9 + k * 0.553, 3.05, -9.4 + i * 2.35 + 1.17), qq, V3(1, 1, 1)));
    q.add(fins);
    const tg = extr(shapeOf([[0, -3.8], [1.8, -3.6], [3.0, -2.2], [3.0, 2.2], [1.8, 3.6], [0, 3.8]]), 20.4, 0.3); tg.translate(0, 0, -10.2); mesh(tg, G.M.icTank, 12.2, 0, 0, q);
    const tf = tg.clone(); tf.rotateY(Math.PI); mesh(tf, G.M.icTank, -12.2, 0, 0, q);
    // Boca trasera fundida, que se estrecha hacia el manguito.
    const sp = new THREE.LatheGeometry([[2.75, -10.4], [2.8, -8], [3.4, -5.4], [5.2, -2.6], [7.4, -0.6]].map(([a, b]) => new THREE.Vector2(a, b)), 40); sp.scale(0.42, 1, 1); const sm = mesh(sp, G.M.icTank, 15.0, 0, 0, q); sm.scale.set(2.38, 1, 1); sm.geometry = (() => { const g = new THREE.LatheGeometry([[2.75, -10.2], [2.8, -8], [3.0, -6], [3.3, -4], [3.6, -2]].map(([a, b]) => new THREE.Vector2(a, b)), 40); return g; })(); sm.scale.set(1, 1, 1);
    const bl = mesh(roundBox(4.6, 5.4, 16, 2.2), G.M.icTank, 14.6, -0.6, 0, q); void bl;
    const st = mesh(new THREE.CylinderGeometry(2.9, 2.9, 3.4, 36), G.M.icTank, -14.2, 0, 0, q); st.rotation.z = Math.PI / 2;
  }
  // Colector de admisión, mariposa principal, cuatro conductos, rampa e inyectores.
  I.ple = new THREE.Group(); I.ple.position.set(0, 16, 23.4); G.root.add(I.ple);
  mesh((() => { const g = new THREE.CapsuleGeometry(3.9, 46, 12, 40); g.rotateZ(Math.PI / 2); return g; })(), G.M.aluCast, 0, 0, 0, I.ple);
  for (const x of [-13, 0, 13]) mesh((() => { const g = new THREE.TorusGeometry(3.95, 0.3, 8, 48); g.rotateY(Math.PI / 2); return g; })(), G.M.aluCast, x, 0, 0, I.ple);
  mesh(cylX(3.4, 4), G.M.valveBody, 28.6, 0, -0.6, I.ple); mesh(roundBox(1, 8, 8, 0.6), G.M.valveBody, 26.6, 0, -0.6, I.ple); bolts([[27.2, 3.1, 2.6], [27.2, 3.1, -3.8], [27.2, -3.1, 2.6], [27.2, -3.1, -3.8]], [1, 0, 0], 0.4, I.ple);
  X_CYL.forEach((x, i) => { pipe('run' + i, [[x, 15.4, 20.6], [x, 14.4, 17.4], [x, 13, 14.2]], 1.95, G.M.aluCast, { coupler: false, seg: 24 }); mesh(roundBox(8.4, 5.4, 0.9, 0.5), G.M.head, x, 13, 14.5); });
  bolts(X_CYL.flatMap((x) => [[x - 3.4, 13, 15], [x + 3.4, 13, 15]]), [0, 0, 1], 0.42);
  mesh(cylX(0.85, 47), G.M.polish, 0, 20.6, 17.2); for (const x of X_CYL) { mesh(new THREE.CylinderGeometry(0.62, 0.5, 4.2, 18), G.M.dark, x, 18.2, 17.1).rotation.x = 0.1; mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.7, 18), G.M.red, x, 19.4, 17.2); }
  // Válvula de alivio en el tubo hacia el colector.
  const rp = PIPES.icout.curve.getPointAt(0.66);
  I.rel = new THREE.Group(); I.rel.position.copy(rp); I.rel.rotation.x = 0.35; G.root.add(I.rel); I.reliefPos = rp;
  mesh(new THREE.CylinderGeometry(1.7, 1.9, 4.4, 32), G.M.valveBody, 0, 4, 0, I.rel); mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.7, 36), G.M.valveBody, 0, 6.2, 0, I.rel);
  mesh(new THREE.LatheGeometry([[0, 2.6], [1.9, 2.4], [2.6, 1.6], [2.7, 0]].map(([a, b]) => new THREE.Vector2(a, b)), 36), G.M.red, 0, 6.5, 0, I.rel); bolts([0, 1, 2, 3].map((k) => [2.35 * Math.cos(k * 1.5708), 6.6, 2.35 * Math.sin(k * 1.5708)]), [0, 1, 0], 0.28, I.rel);
  mesh(cylZ(0.9, 3, 24, true), G.M.valveBody, 0, 4.4, 2.6, I.rel);
  // Trazadores de flujo.
  const AIR = 0x9fc4e4;
  flow('filt', PIPES.filt.curve, 5, AIR); flow('vin', PIPES.vin.curve, 6, AIR); flow('byp', PIPES.byp.curve, 13, AIR);
  flow('vout', PIPES.vout.curve, 10, HEX.yellow); flow('tin', PIPES.tin.curve, 10, HEX.yellow); flow('cout', PIPES.cout.curve, 11, 0xff6a10);
  flow('icout', PIPES.icout.curve, 10, HEX.ice);
for (let j = 0; j < 3; j++) { const o = (j - 1) * 6.2; flow('ic' + j, new THREE.CatmullRomCurve3([V3(56, 33.4, -12 + o * 0.3), V3(51, 34, -12 + o), V3(33, 34, -12 + o), V3(28, 34, -12 + o * 0.3)]), 6, 0xffffff); flow('id' + j, new THREE.CatmullRomCurve3([V3(28, 34, 12 + o * 0.3), V3(33, 34, 12 + o), V3(51, 34, 12 + o), V3(56, 33.4, 12 + o * 0.3)]), 6, 0xffffff); }
  flow('iclink', PIPES.iclink.curve, 9, 0xe0a070);
  X_CYL.forEach((x, i) => flow('run' + i, PIPES['run' + i].curve, 2, HEX.ice, { r: 0.45, len: 1.6 }));
  // Aire atrapado entre lóbulo y carcasa: da la vuelta por fuera, nunca pasa por el centro.
  for (const [id, s] of [['rotor', 1], ['rotor2', -1]]) flow(id, new THREE.CatmullRomCurve3(Array.from({ length: 13 }, (_, i) => { const a = Math.PI / 2 - (i / 12) * Math.PI; return V3(-16.5, VX.cy + s * (VX.R0 + 3.5 * Math.cos(a)) * (i === 0 || i === 12 ? 0.3 : 1), VX.cz + 3.6 * Math.sin(a) + (i === 0 ? 2 : i === 12 ? -2 : 0)); })), 5, HEX.yellow, { r: 0.42, len: 1.5 });
}

// ---------------------------------------------------------------------------
// Escape: colector 4 en 1 hacia la turbina, wastegate con su descarga y bajante.
function buildExhaust() {
  const X = G.ex = {}, M = G.M.tubeEx, te = G.tb.te;
  const col = [33, 3, -25];
  X_CYL.forEach((x, i) => {
    const y = 9.2 - (3 - i) * 3.9, ox = (i % 2 ? 1.5 : -1.5), oy = i < 2 ? -1.5 : 1.5;
    pipe('ex' + i, [[x, 11.6, -14.4], [x + 0.6, 11, -19], [x + 3.4, lerp(11, y, 0.75), -23.6], [x + 7.5, y, -25], [Math.max(x + 9, 24), lerp(y, 3 + oy, 0.6), -25 + ox * 0.6], [29, 3 + oy, -25 + ox], [32, 3 + oy * 0.4, -25 + ox * 0.4]], 1.75, M, { coupler: false, seg: 90 });
    mesh(roundBox(8.2, 5.6, 1.0, 0.5), M, x, 11.6, -14.8);
    const tr = new THREE.TorusGeometry(1.85, 0.2, 8, 40); mesh(tr, M, x + 0.05, 11.55, -15.4);
  });
  bolts(X_CYL.flatMap((x) => [[x - 3.3, 11.6, -15.3], [x + 3.3, 11.6, -15.3]]), [0, 0, -1], 0.45);
  mesh((() => { const g = new THREE.LatheGeometry([[3.7, -3.2], [3.75, -1.6], [2.9, 2.0], [2.9, 2.8]].map(([a, b]) => new THREE.Vector2(a, b)), 48); g.rotateZ(-Math.PI / 2); return g; })(), M, 32, 3, -25);
  pipe('tbin', [[33.6, 3, -25], [37, 5.4, -23.6], [te.x + 0.2, 10.2, -18], [te.x, 9.0, te.z - 1.4], [te.x, 6.2, te.z], [te.x, te.y + 3.4, te.z]], 2.7, M, { coupler: false });
  pipe('down', [[TB.x, TB.y, TB.zt - 5.8], [TB.x + 1, TB.y - 1.5, -23.5], [54, -7, -29], [66, -12, -33], [77, -14, -33.5], [82, -14.4, -29], [82, -14.4, -24]], 3.4, M, { coupler: false });
  G.sil = new THREE.Group(); G.sil.position.set(82, -14.4, 0); G.root.add(G.sil);
  mesh((() => { const g = new THREE.LatheGeometry([[3.4, -25], [3.6, -23], [7.6, -21], [8.4, -19.4], [8.4, 19.4], [7.6, 21], [3.6, 23], [3.4, 25]].map(([a, b]) => new THREE.Vector2(a, b)), 64); g.rotateX(Math.PI / 2); return g; })(), M, 0, 0, 0, G.sil);
  for (const z of [-19.4, 19.4]) mesh(new THREE.TorusGeometry(8.45, 0.28, 8, 64), M, 0, 0, z, G.sil);
  mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0, 0, 24), V3(1, 0, 28), V3(6, 0.4, 31), V3(16, 0.8, 32)]), 40, 3.4, 28, false), M, 0, 0, 0, G.sil);
  mesh(new THREE.TorusGeometry(3.95, 0.5, 12, 56), G.M.steel, TB.x, TB.y, TB.zt - 6);
  // Wastegate: cuerpo, válvula de plato, vástago, muelle y membrana dentro de la cápsula.
  X.wgPos = V3(31, 9.4, -32);
  pipe('wgin', [[33, 4, -27], [32, 4.6, -30.4], [31, 6, -32], [31, 8.2, -32]], 1.9, M, { coupler: false });
  G.M.wgBody = mat(0x8a8078, 0.5, 0.8, { side: THREE.DoubleSide, d: { grain: 5, bump: 0.09, rough: 0.12, dirt: 0.3 } });
  X.wg = new THREE.Group(); X.wg.position.copy(X.wgPos); G.root.add(X.wg);
  mesh(new THREE.LatheGeometry([[2.0, -1.8], [3.3, -1.8], [3.3, -1.0], [2.9, -0.6], [3.1, 1.2], [3.0, 3.2], [1.2, 3.8], [1.0, 5.0]].map(([a, b]) => new THREE.Vector2(a, b)), 48), G.M.wgBody, 0, 0, 0, X.wg);
  mesh(new THREE.TorusGeometry(1.95, 0.28, 10, 48).rotateX(Math.PI / 2), G.M.polish, 0, -0.7, 0, X.wg);
  mesh(new THREE.LatheGeometry([[1.0, 5.0], [3.6, 5.2], [4.0, 5.6], [4.0, 6.4], [4.3, 6.5], [4.3, 7.0], [4.0, 7.1], [4.0, 9.4], [3.2, 10.4], [0, 10.6]].map(([a, b]) => new THREE.Vector2(a, b)), 56), G.M.valveBody, 0, 0, 0, X.wg);
  bolts(Array.from({ length: 6 }, (_, i) => [4.15 * Math.cos(i * 1.0472), 7.0, 4.15 * Math.sin(i * 1.0472)]), [0, 1, 0], 0.3, X.wg);
  X.pop = new THREE.Group(); X.wg.add(X.pop);
  mesh(new THREE.LatheGeometry([[0, -0.85], [2.15, -0.8], [2.2, -0.5], [1.4, -0.1], [0.36, 0.9], [0.34, 6.6], [0, 6.7]].map(([a, b]) => new THREE.Vector2(a, b)), 40), G.M.flap, 0, 0, 0, X.pop);
  mesh(new THREE.CylinderGeometry(3.5, 3.5, 0.24, 40), G.M.polish, 0, 6.75, 0, X.pop);
  X.sp = mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(Array.from({ length: 71 }, (_, i) => V3(2.1 * Math.cos((i / 14) * 2 * Math.PI), i / 70 * 3, 2.1 * Math.sin((i / 14) * 2 * Math.PI)))), 200, 0.24, 8, false), G.M.steel, 0, 7, 0, X.wg);
  pipe('wg', [[33.8, 10.4, -32], [40, 9.6, -34], [51, 0, -36], [58, -8, -35], [65, -11.8, -33]], 1.75, M, { coupler: false });
  X_CYL.forEach((x, i) => flow('ex' + i, PIPES['ex' + i].curve, 6, 0xff5a10, { r: 0.5, len: 2.4 }));
  flow('tbin', PIPES.tbin.curve, 6, 0xff5a10, { r: 0.75, len: 2.6 }); flow('down', PIPES.down.curve, 9, HEX.red, { r: 0.8, len: 3.2 });
  flow('wg', new THREE.CatmullRomCurve3([V3(33, 4, -27), V3(31, 6, -32), V3(31.4, 9.6, -32), V3(34, 10.4, -32), V3(40, 9.6, -34), V3(51, 0, -34.5), V3(58, -8, -34.5), V3(64, -11.6, -33)]), 11, 0xff3a10, { r: 0.55, len: 2.4 });
  // El gas entra por la caracola, gira y sale por el eje.
  flow('tbspin', new THREE.CatmullRomCurve3(Array.from({ length: 34 }, (_, i) => { const u = i / 33, a = Math.PI + u * 3.4 * Math.PI, r = lerp(7.2, 2.4, u ** 0.8); return V3(TB.x + r * Math.cos(a), TB.y + r * Math.sin(a), TB.zt - Math.max(0, u - 0.55) * 14); })), 12, 0xff5a10, { r: 0.4, len: 1.5 });
  flow('cpspin', new THREE.CatmullRomCurve3(Array.from({ length: 34 }, (_, i) => { const u = i / 33, a = -3.6 * Math.PI * (1 - u), r = lerp(1.8, 7.4, u ** 1.2); return V3(TB.x + r * Math.cos(a), TB.y + r * Math.sin(a), TB.zc + 5 * (1 - u) ** 2); })), 12, HEX.yellow, { r: 0.4, len: 1.5 });
}
// Bancada de taller: dos largueros, travesaños, patas y montantes que sostienen el intercooler.
function buildStand() {
  const S = G.stand = new THREE.Group(); G.root.add(S);
  G.M.stand = mat(0x23262b, 0.5, 0.5, { d: { grain: 4, bump: 0.02, rough: 0.12, dirt: 0.2 } });
  const b = (w, h, d, x, y, z) => mesh(roundBox(w, h, d, 0.4), G.M.stand, x, y, z, S);
  for (const z of [-17, 17]) b(106, 3, 3, 15, -28.2, z);
  for (const x of [-34, 4, 64]) b(3, 3, 34, x, -28.2, 0);
  for (const x of [-34, 64]) for (const z of [-17, 17]) { b(3, 6, 3, x, -32, z); b(7, 0.8, 7, x, -35.5, z); }
  for (const x of [-22, 22]) for (const z of [-15.2, 15.2]) b(4, 10.5, 1.4, x, -21.8, z);
  const top = new THREE.Group(); S.add(top); S.userData.top = top;
  for (const z of [-17, 17]) { b(1.6, 57, 1.6, 64, 0, z); b(34, 1.6, 1.6, 47.5, 29.2, z); }
  b(1.6, 1.6, 36, 64, 29.2, 0); for (const o of S.children.slice(-5)) if (o !== top) top.add(o);
}

// ---------------------------------------------------------------------------
// Estado de la máquina en el instante t (todo son funciones puras de t):
// crank: ángulo del cigüeñal · vx: ángulo de los rotores (por defecto, el que impone la correa) · tb: ángulo del turbo
// clutch, bypass, check (1 = cerrada), wg: 0..1 · heat: 0..1 · cut {eng, vx, tb, ic}: posición del plano de corte
// xray 0..1 o {material: 0..1} · flows {id: [fase, cantidad, color, escala, degradado]} · hl {material: 0..1}
function integ(t, s0, fn, step = 1 / 60) {
  let a = 0;
  for (let x = s0; x < t; x += step) a += fn(Math.min(t, x + step / 2)) * Math.min(step, t - x);
  return a;
}
function rig(st) {
  glInit();
  const E = G.eng, X = G.vx, T = G.tb, I = G.in, Xh = G.ex;
  G.root.visible = true; G.carRoot.visible = false; G.floor.visible = st.floor ?? true;
  G.root.position.set(0, 0, 0); G.root.scale.setScalar(1); setFloor(-36, 330); G.post.uniforms.aoR.value = 5;
  const th = st.crank ?? 0;
  poseEngine(th);
  const cut = st.cut ?? {};
  const kf = st.flash ?? 0;
  E.flash.forEach((f) => { f.visible = kf > 0 && f.userData.k > 0.02; f.material.opacity = kf * f.userData.k; });
  E.sect.visible = (cut.eng ?? 999) < 0.6;
  E.plugsIn.forEach((p) => (p.visible = (cut.eng ?? 999) < 20));
  // Volumex: la polea la mueve siempre la correa; los rotores solo cuando el embrague une polea y eje.
  const pa = th * RATIO, va = st.vx ?? pa, cl = st.clutch ?? 1;
  X.rotU.rotation.x = -va; X.rotD.rotation.x = va + Math.PI / 2;
  X.pulley.rotation.x = -pa; X.plate.rotation.x = -va; X.plate.position.x = X.PX - 2.15 + cl * 0.75;
  G.M.coil.emissiveIntensity = cl * (st.coil ?? 0.5);
  G.tex.belt.offset.x = ((th * 4.42) / X.beltLen * X.beltRep) % 1;
  X.sect.visible = (cut.vx != null && cut.vx > VX.x0 - 0.5) || (cut.vxr != null && cut.vxr < VX.x1 + 0.4); X.sect.position.x = cut.vxr != null ? cut.vxr - 0.02 : (cut.vx ?? 0) + 0.02;
  X.endF.visible = !(cut.vx != null && cut.vx > VX.x0);
  // Turbo: un solo eje para los dos rodetes.
  T.cw.rotation.z = st.tb ?? 0; T.twSpin.rotation.z = st.tb ?? 0;
  const heat = st.heat ?? 0.4;
  G.M.tbHouse.emissiveIntensity = heat ** 2 * 0.11; G.M.wheelHot.emissiveIntensity = heat ** 2 * 0.3;
  G.M.tubeEx.emissive.set(0xff4a08); G.M.tubeEx.emissiveIntensity = heat ** 2 * 0.02;
  // Válvulas del circuito.
  I.bypFlap.rotation.x = (st.bypass ?? 0) * 1.5;
  I.chkFlap.rotation.z = (1 - (st.check ?? 0)) * 1.15;
  Xh.pop.position.y = (st.wg ?? 0) * 1.7; Xh.sp.scale.y = 1 - (st.wg ?? 0) * 0.55; Xh.sp.position.y = 7 + (st.wg ?? 0) * 1.7;
  G.M.flap.emissiveIntensity = st.flapGlow ?? 0.04;
  CUT.eng.constant = cut.eng ?? 999; if (cut.vxr != null) { CUT.vx.normal.set(-1, 0, 0); CUT.vx.constant = cut.vxr; } else { CUT.vx.normal.set(1, 0, 0); CUT.vx.constant = cut.vx != null ? -cut.vx : 999; } CUT.tb.constant = cut.tb ?? 999; CUT.ic.constant = cut.ic ?? 999;
  for (const kk of Object.keys(G.M)) {
    const m = G.M[kk];
    if (!m.userData.ux) continue;
    const x = m.userData.solid ? 0 : typeof st.xray === 'object' ? (st.xray[kk] ?? st.xray.all ?? 0) : (st.xray ?? 0);
    m.userData.ux.value = x; m.transparent = x > 0.002; m.depthWrite = x < 0.5;
    if (['tbHouse', 'wheelHot', 'coil', 'flap'].includes(kk)) continue;
    const h = st.hl?.[kk] ?? 0;
    if (h > 0) { m.emissive.set(HEX.yellow); m.emissiveIntensity = h * 0.35; } else if (kk !== 'tubeEx') m.emissiveIntensity = 0;
  }
  const xa = typeof st.xray === 'object' ? (st.xray.all ?? 0) : (st.xray ?? 0);
  G.key.shadow.intensity = 1 - clamp(xa / 0.8); G.key.castShadow = xa < 0.8;
  G.post.uniforms.aoK.value = 0.9 * (1 - clamp(xa / 0.95) * 0.8);
  const fl = st.flows ?? {};
  for (const id of Object.keys(FLOWS)) { const f = fl[id]; f ? setFlow(id, f[0], f[1], { color: f[2] ?? null, scale: f[3] ?? 1, grad: f[4] ?? null }) : setFlow(id, 0, 0); }
  // Despiece y crecimiento de los conductos.
  const ex = st.explode ?? 0;
  for (const o of G.root.children) if (o.userData.base) o.position.copy(o.userData.base).addScaledVector(o.userData.exp, ex);
  const grow = st.grow ?? null;
  for (const p of Object.values(PIPES)) {
    const g = p.mesh.geometry, n = g.index.count, u = grow == null ? 1 : clamp(typeof grow === 'number' ? grow : (grow[p.id] ?? 1));
    g.setDrawRange(0, Math.floor((n * u) / 6) * 6); p.grown = u;
  }
  const rg = st.ring;
  G.ring.visible = !!rg && rg[2] > 0.01;
  if (G.ring.visible) { const P = PIPES[rg[0]], uu = clamp(rg[1], 0.001, 0.999); G.ring.position.copy(P.curve.getPointAt(uu)); G.ring.quaternion.setFromUnitVectors(V3(0, 0, 1), P.curve.getTangentAt(uu)); G.ring.scale.setScalar(P.r * (rg[3] ?? 0.8)); G.ring.material.opacity = rg[2]; }
  // Visibilidad por grupos.
  const vis = st.vis ?? {}, pipesOn = vis.pipes ?? true;
  for (const o of G.root.children) if (!o.isInstancedMesh && o !== G.ring) o.visible = pipesOn;
  X.grp.visible = vis.vx ?? true; T.grp.visible = vis.tb ?? true; E.grp.visible = vis.eng ?? true; G.stand.visible = vis.stand ?? true; G.stand.userData.top.visible = (vis.standTop ?? true) && pipesOn;
  for (const o of G.root.children) if (o.isInstancedMesh && !Object.values(FLOWS).some((f) => f.im === o)) o.visible = pipesOn;
  E.covers.forEach((c) => (c.visible = vis.covers ?? true));
  T.oil1.visible = T.oil2.visible = X.wire.visible = vis.cables ?? true;
  for (const p of Object.values(PIPES)) { p.mesh.visible = (pipesOn || (vis.only?.includes(p.id) ?? false)) && p.grown > 0.002 && !(vis.hide?.includes(p.id)); p.couplers.forEach((c) => (c.visible = p.mesh.visible && p.grown > 0.97)); }
  if (vis.ic === false) I.ic.visible = false;
  if (vis.hide?.includes('ic')) I.ic.visible = false;
  if (vis.hide?.includes('down')) G.sil.visible = false;
  G.ap = st.ap ?? 4; G.post.uniforms.expo.value = st.expo ?? 0.95;
}

// Cámara: posición, objetivo, focal y desplazamiento de encuadre.
function setCam(pos, tgt, fov = 32, shift = 0, sy = 0) {
  const c = G.cam; shift += G.off?.[0] ?? 0; sy += G.off?.[1] ?? 0;
  c.fov = fov;
  if (shift || sy) c.setViewOffset(W, H, -shift * W, -sy * H, W, H); else c.clearViewOffset();
  c.updateProjectionMatrix();
  c.position.set(...pos); c.up.set(0, 1, 0); c.lookAt(V3(...tgt)); c.updateMatrixWorld();
  G.focus = Math.hypot(pos[0] - tgt[0], pos[1] - tgt[1], pos[2] - tgt[2]);
  G.post.uniforms.tanF.value = Math.tan((fov * Math.PI) / 360) * 2;
}
// Recorrido de cámara por llaves: curva cúbica que no frena en cada llave intermedia (vuela entre piezas).
function camKeys(t, keys) {
  const n = keys.length;
  if (t <= keys[0][0]) { const k = keys[0]; return setCam(k[1], k[2], k[3], k[4] ?? 0); }
  if (t >= keys[n - 1][0]) { const k = keys[n - 1]; return setCam(k[1], k[2], k[3], k[4] ?? 0); }
  let i = 0; while (t > keys[i + 1][0]) i++;
  const A_ = keys[i], B_ = keys[i + 1], P_ = keys[Math.max(0, i - 1)], N_ = keys[Math.min(n - 1, i + 2)], dt = B_[0] - A_[0], u = (t - A_[0]) / dt;
  const h00 = 2 * u ** 3 - 3 * u ** 2 + 1, h10 = u ** 3 - 2 * u ** 2 + u, h01 = -2 * u ** 3 + 3 * u ** 2, h11 = u ** 3 - u ** 2;
  const H1 = (g) => {
    const a = g(A_), b = g(B_), p = g(P_), q = g(N_);
    // Tangentes monótonas (sin pasarse de largo); en los extremos, velocidad cero.
    const s = (b - a) / dt, sp = i > 0 ? (a - p) / (A_[0] - P_[0]) : 0, sn = i < n - 2 ? (q - b) / (N_[0] - B_[0]) : 0;
    const ma = i > 0 && s * sp > 0 ? (2 * s * sp) / (s + sp) : 0, mb = i < n - 2 && s * sn > 0 ? (2 * s * sn) / (s + sn) : 0;
    return h00 * a + h10 * dt * ma + h01 * b + h11 * dt * mb;
  };
  setCam([0, 1, 2].map((j) => H1((k) => k[1][j])), [0, 1, 2].map((j) => H1((k) => k[2][j])), H1((k) => k[3]), H1((k) => k[4] ?? 0));
}
function orbitPos(tgt, yaw, pitch, dist) { return [tgt[0] + dist * Math.cos(pitch) * Math.sin(yaw), tgt[1] + dist * Math.sin(pitch), tgt[2] + dist * Math.cos(pitch) * Math.cos(yaw)]; }
function orbit(tgt, yaw, pitch, dist, fov = 32, shift = 0, sy = 0) { setCam(orbitPos(tgt, yaw, pitch, dist), tgt, fov, shift, sy); }
// Llave de cámara en forma de órbita: [t, objetivo, yaw, pitch, distancia, focal, desplazamiento].
const ok = (t, tgt, yaw, pitch, dist, fov = 32, shift = 0) => [t, orbitPos(tgt, yaw, pitch, dist), tgt, fov, shift];

const _dc = new THREE.Vector3();
function depthOf(o) { const u = o.userData; if (u.dS !== G.stamp) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); _dc.copy(o.geometry.boundingSphere.center).applyMatrix4(o.matrixWorld); u.dz = _dc.distanceTo(G.cam.position) - o.geometry.boundingSphere.radius * 0.5 * G.root.scale.x; u.dS = G.stamp; } return u.dz; }
// Render: escena → imagen lineal con profundidad → composición → lienzo 2D, con halo suave en las altas luces.
function draw3D({ bloom = 0.3 } = {}) {
  const u = G.post.uniforms;
  u.foc.value = G.focus; u.ap.value = G.ap; u.nf.value.set(G.cam.near, G.cam.far);
  // Orden de dibujo de delante atrás según el centro real de cada pieza: casi no se sombrea nada que luego se tape.
  G.scene.updateMatrixWorld();
  if (!G.sorted) { G.sorted = true; G.r.setOpaqueSort((a, b) => a.renderOrder - b.renderOrder || depthOf(a.object) - depthOf(b.object) || a.id - b.id); }
  G.stamp = (G.stamp ?? 0) + 1;
  G.r.setRenderTarget(G.rt); G.r.clear(); G.r.render(G.scene, G.cam);
  G.r.setRenderTarget(null); G.r.clear(); G.r.render(G.qScene, G.qCam);
  ctx.drawImage(G.canvas, 0, 0, W, H);
  if (bloom > 0) {
    const s = G.small, g = s.getContext('2d');
    g.save(); g.setTransform(1, 0, 0, 1, 0, 0); g.globalCompositeOperation = 'copy'; g.filter = 'brightness(0.72) contrast(3.2) blur(7px)'; g.drawImage(G.canvas, 0, 0, s.width, s.height); g.restore();
    ctx.save(); ctx.globalCompositeOperation = 'lighter'; ctx.globalAlpha *= bloom; ctx.imageSmoothingQuality = 'high'; ctx.drawImage(s, 0, 0, W, H); ctx.restore();
  }
}
// Proyección de un punto 3D a la pantalla (para rótulos).
const _pv = new THREE.Vector3();
function proj(p) {
  if (p.isVector3) _pv.copy(p); else _pv.set(...p);
  _pv.project(G.cam);
  return [(_pv.x * 0.5 + 0.5) * W, (-_pv.y * 0.5 + 0.5) * H];
}
// ---------------------------------------------------------------------------
// Lancia Delta S4 en 3D, levantado del plano de cuatro vistas del cliente. Unidades: píxeles del plano
// (batalla 280 px = 2440 mm; 1 px = 8,71 mm). X: 0 morro → 490 zaga; H: altura sobre el suelo; Z: lateral (eje en 0).
const CAR = { fx: 116.5, rx: 396.5, wh: 35, rad: 35.5, archF: 43, archR: 42.5 };
const key1 = (tab) => (x) => { if (x <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (x <= tab[i][0]) { const [a, va] = tab[i - 1], [b, vb] = tab[i]; return lerp(va, vb, (x - a) / (b - a)); } return tab.at(-1)[1]; };
const CS = {
  yb: key1([[25, 45], [66, 45], [76, 18], [160, 17], [355, 17], [438, 18], [441, 60], [487, 61]]),
  zs: key1([[25, 86], [36, 93], [76, 96], [116, 98], [160, 93], [355, 95], [396, 99], [440, 101], [487, 96]]),
  zm: key1([[25, 88], [33, 95], [60, 99], [85, 103], [116, 106], [146, 104], [166, 98], [182, 94], [300, 94], [335, 97], [366, 104], [396, 107.5], [428, 106], [465, 101], [487, 98]]),
  yc: key1([[25, 69], [45, 77], [80, 81], [180, 84], [330, 85], [480, 88], [487, 88]]),
  zc: key1([[25, 88], [33, 93.5], [60, 95.5], [116, 98.5], [166, 95], [182, 93.5], [300, 93.5], [396, 100], [440, 100], [487, 96]]),
  ye: key1([[25, 73], [34, 77.5], [45, 80], [80, 86], [120, 92], [163, 97.5], [182, 98.5], [390, 99.5], [487, 100]]),
  ze: key1([[25, 84], [33, 88], [60, 90], [116, 91], [182, 89], [300, 89], [390, 91], [487, 92]]),
  yr: key1([[25, 74.5], [34, 79], [45, 81.5], [80, 87.7], [120, 93.7], [163, 101], [225, 143], [238, 145.5], [320, 150.5], [392, 152], [418, 138.5], [487, 100.8]]),
  zr: key1([[25, 70], [34, 74], [80, 77], [163, 79], [225, 64], [238, 62.5], [320, 60], [392, 60], [418, 64], [487, 84]]),
  yt: key1([[25, 75], [34, 80], [45, 83], [80, 89.5], [120, 96], [160, 102.5], [165, 103.5], [225, 146.5], [238, 149], [320, 154], [392, 155], [418, 140.5], [487, 101.5]]),
};
function carSec(x) {
  const yb = CS.yb(x), yr = CS.yr(x), zr = CS.zr(x), yt = CS.yt(x);
  return [[0, yb], [CS.zs(x) - 7, yb], [CS.zs(x), yb + 5], [CS.zm(x), Math.max(yb + 8, 58)], [CS.zc(x), CS.yc(x)], [CS.ze(x), CS.ye(x)], [zr, yr], [zr - 5, yr + (yt - yr) * 0.55], [zr * 0.55, yt - (yt - yr) * 0.12], [0, yt]];
}
const noseX = (x, z) => x + (x < 70 ? 9 * (Math.abs(z) / 95) ** 3 * (70 - x) / 45 : 0) - (x > 470 ? 4 * (Math.abs(z) / 95) ** 2 * (x - 470) / 17 : 0);

function carTextures() {
  const K = 6, mk = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
  const tex = (c) => { const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t; };
  const WHITE = '#E9E9E4', BLK = '#08090B', LB = '#2E9CCB', DB = '#14224E', RED = '#C8161D';
  const pg = (g, pts, f) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.closePath(); if (f) { g.fillStyle = f; g.fill(); } };
  const ln = (g, pts, w, col) => { g.beginPath(); pts.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y))); g.lineWidth = w; g.strokeStyle = col; g.lineJoin = 'round'; g.stroke(); };
  const BANDS = [[0, 0.12, LB], [0.12, 0.19, DB], [0.19, 0.31, LB], [0.31, 0.68, RED], [0.68, 0.8, LB], [0.8, 0.87, DB], [0.87, 1, LB]];
  // Costado (x, H). `flip`: en el otro lado los textos se dibujan espejados para que se lean bien.
  const sideC = (flip) => {
    const c = mk(500 * K, 200 * K), g = c.getContext('2d'); g.setTransform(K, 0, 0, -K, 0, 200 * K);
    g.fillStyle = WHITE; g.fillRect(0, 0, 500, 200);
    // Franjas Martini: aleta delantera y zaga (suben por el montante trasero hasta el techo).
    for (const [a, b, col] of BANDS) pg(g, [[38, lerp(72.5, 46, a)], [184, lerp(96, 90, a)], [184, lerp(96, 90, b)], [38, lerp(72.5, 46, b)]], col);
    const F = [[296, 34], [330, 50], [366, 66], [417, 91], [374, 150], [366, 160]], R = [[352, 34], [364, 44], [400, 72], [460, 91], [428, 126], [392, 160]];
    for (const [a, b, col] of BANDS) { const A1 = F.map((p, i) => [lerp(p[0], R[i][0], a), lerp(p[1], R[i][1], a)]), B1 = F.map((p, i) => [lerp(p[0], R[i][0], b), lerp(p[1], R[i][1], b)]); pg(g, [...A1, ...B1.reverse()], col); }
    // Cristales y marcos.
    pg(g, [[181, 97], [205, 117], [232, 144], [240, 145], [319, 147], [305, 98.5]], BLK);
    pg(g, [[312, 99.5], [326, 146.5], [374, 146.5], [392, 121], [378, 99.5]], BLK);
    ln(g, [[246, 104], [246, 128], [290, 128], [290, 105], [246, 104]], 0.7, '#4A4D52');
    // Faldón negro y juntas de chapa.
    g.fillStyle = BLK; g.fillRect(150, 0, 208, 33);
    ln(g, [[180, 33], [180, 97]], 0.7, '#3A3C40'); ln(g, [[306, 98], [301, 82], [289, 33]], 0.7, '#3A3C40'); ln(g, [[302, 81], [360, 62]], 0.6, '#55575B'); ln(g, [[42, 48], [42, 78]], 0.6, '#55575B'); ln(g, [[155, 56], [180, 80]], 0.6, '#55575B'); ln(g, [[180, 82], [302, 83]], 0.35, '#B9B9B4');
    // Marca de la puerta: disco rojo y rótulo.
    const text = (s, x, y, h, col, f = '900') => { g.save(); g.translate(x, y); g.scale(flip ? -1 : 1, -1); g.font = `${f} ${h}px "Red Hat Display"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = col; g.fillText(s, 0, h * 0.06); g.restore(); };
    g.fillStyle = RED; g.beginPath(); g.arc(238, 62, 15, 0, 7); g.fill(); g.fillStyle = BLK; g.fillRect(203, 55.5, 70, 13.5); text('MARTINI', 238, 62, 13.5, '#F2F2EE');
    g.fillStyle = '#C46A1A'; g.fillRect(56, 65, 7, 3);
    return tex(c);
  };
  // Planta (x, z): capó, parabrisas, techo y portón.
  const topC = mk(500 * K, 220 * K), g = topC.getContext('2d'); g.setTransform(K, 0, 0, K, 0, 110 * K);
  g.fillStyle = WHITE; g.fillRect(0, -110, 500, 220);
  const both = (pts, f) => { pg(g, pts, f); pg(g, pts.map(([x, z]) => [x, -z]), f); };
  ln(g, [[58, -73], [128, -73], [128, 73], [58, 73], [58, -73]], 0.6, '#55575B');
  g.fillStyle = BLK; g.beginPath(); g.roundRect(66, -48, 16, 96, 3); g.fill();
  both([[137, 8], [150, 8], [156, 68], [137, 70]], BLK);
  for (let i = 0; i < 9; i++) { g.fillStyle = '#2C2F34'; g.fillRect(68, -46 + i * 10.4, 12, 1.2); }
  pg(g, [[163, -40], [161.5, 0], [163, 40], [168, 72], [173, 77], [180, 78], [221, 65], [225, 60], [225, -60], [221, -65], [180, -78], [173, -77], [168, -72]], BLK);
  g.fillStyle = RED; g.beginPath(); g.arc(49, 0, 7, 0, 7); g.fill(); g.fillStyle = BLK; g.fillRect(46, -17, 6, 34);
  g.save(); g.translate(49, 0); g.rotate(Math.PI / 2); g.fillStyle = '#F2F2EE'; g.font = '900 6px "Red Hat Display"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('MARTINI', 0, 0.3); g.restore();
  g.save(); g.translate(217.5, 0); g.rotate(Math.PI / 2); g.fillStyle = '#F2F2EE'; g.font = '900 7px "Red Hat Display"'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.letterSpacing = '1px'; g.fillText('LANCIA   MARTINI', 0, 0); g.restore();
  for (const s of [-1, 1]) { g.fillStyle = BLK; g.fillRect(240, s * 15 - 8, 17, 16); g.fillStyle = '#3A3D42'; g.fillRect(242, s * 15 - 6, 13, 12); }
  pg(g, [[324, -47], [366, -31], [366, 31], [324, 47]], '#15171A'); for (let i = 0; i < 11; i++) { g.fillStyle = '#3A3D42'; g.fillRect(325, -39 + i * 7.6, 40, 1.4); }
  ln(g, [[228, -62], [324, -62]], 0.5, '#8A8A86'); ln(g, [[228, 62], [324, 62]], 0.5, '#8A8A86');
  pg(g, [[420, -61], [474, -76], [476, -70], [476, 70], [474, 76], [420, 61]], BLK);
  for (const z of [-32, -11, 11, 32]) for (let i = 0; i < 4; i++) { g.fillStyle = '#34373C'; g.fillRect(421 + i * 3.4, z - 8, 1.8, 16); }
  // Frontal y trasera (z, H).
  const face = (rear) => {
    const c = mk(220 * K, 200 * K), f = c.getContext('2d'); f.setTransform(K, 0, 0, -K, 110 * K, 200 * K);
    f.fillStyle = WHITE; f.fillRect(-110, 0, 220, 200);
    const mesh2 = (pts, step) => { f.save(); pg(f, pts); f.clip(); f.fillStyle = '#060708'; f.fillRect(-110, 0, 220, 200); f.strokeStyle = '#54585E'; f.lineWidth = 0.3; for (let k = -120; k < 320; k += step) { f.beginPath(); f.moveTo(k - 110, 0); f.lineTo(k + 90, 200); f.moveTo(k - 110, 200); f.lineTo(k + 90, 0); f.stroke(); } f.restore(); };
    if (!rear) {
      mesh2([[-41, 69], [-2, 69], [-1, 56], [-37, 56]], 2.2); mesh2([[41, 69], [2, 69], [1, 56], [37, 56]], 2.2); ln(f, [[-41, 69], [-2, 69], [-1, 56], [-37, 56], [-41, 69]], 0.9, '#C9CCCF'); ln(f, [[41, 69], [2, 69], [1, 56], [37, 56], [41, 69]], 0.9, '#C9CCCF');
      f.fillStyle = '#0A0B0D'; for (const s of [-1, 1]) { f.beginPath(); f.arc(s * 83, 63.5, 11.4, 0, 7); f.fill(); f.beginPath(); f.arc(s * 60.5, 63.5, 11.4, 0, 7); f.fill(); }
    } else {
      mesh2([[-73, 98], [73, 98], [68, 80], [-68, 80]], 2.0);
      for (const s of [-1, 1]) { f.fillStyle = '#0A0B0D'; f.fillRect(s * 82 - 7.5, 68, 15, 23); f.fillStyle = '#C8161D'; f.fillRect(s * 82 - 6.5, 69, 13, 11); f.fillStyle = '#D9741A'; f.fillRect(s * 82 - 6.5, 81, 13, 9); }
      f.fillStyle = '#E4E4DC'; f.fillRect(-31, 64, 62, 14); ln(f, [[-31, 64], [31, 64], [31, 78], [-31, 78], [-31, 64]], 0.5, '#33363B');
    }
    return tex(c);
  };
  return { L: sideC(false), R: sideC(true), top: tex(topC), front: face(false), rear: face(true) };
}

function buildCar() {
  const C = G.car = {}, root = G.carRoot, T = carTextures();
  const paint = (map, o = {}) => {
    const m = new THREE.MeshPhysicalMaterial({ map, color: 0xcfcfcc, roughness: 0.42, metalness: 0.0, clearcoat: 1, clearcoatRoughness: 0.06, side: THREE.DoubleSide, ...o });
    detail(m, { grain: 1, bump: 0, rough: 0.05, dirt: 0.03 });
    // Pasos de rueda: se recorta la chapa con el cilindro exacto de cada arco.
    const prev = m.onBeforeCompile;
    m.onBeforeCompile = (sh) => { prev(sh); sh.fragmentShader = sh.fragmentShader.replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>
      if (abs(vObj.z) > 52.0 && (distance(vObj.xy, vec2(${CAR.fx.toFixed(1)}, ${CAR.wh.toFixed(1)})) < ${CAR.archF.toFixed(1)} || distance(vObj.xy, vec2(${CAR.rx.toFixed(1)}, ${CAR.wh.toFixed(1)})) < ${CAR.archR.toFixed(1)})) discard;`); };
    m.customProgramCacheKey = () => 'car';
    return m;
  };
  const cm = (c, r, me, o = {}) => detail(new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: me, ...o }), { grain: 2, bump: 0.02, rough: 0.08, dirt: 0.1 });
  const M = C.M = { L: paint(T.L), R: paint(T.R), top: paint(T.top), front: paint(T.front), rear: paint(T.rear), white: paint(null, { color: 0xb9b9b3 }), blk: cm(0x0b0c0e, 0.5, 0.1, { side: THREE.DoubleSide }), well: cm(0x050607, 0.95, 0, { side: THREE.DoubleSide }), tyre: cm(0x101113, 0.86, 0), rim: cm(0xb4b5b2, 0.38, 0.3), chrome: cm(0xe4e6e8, 0.12, 1), steel: cm(0x6e655d, 0.4, 0.9),
    glass: new THREE.MeshPhysicalMaterial({ color: 0xffffff, roughness: 0.03, metalness: 0, transparent: true, opacity: 0.18, clearcoat: 1 }), lamp: new THREE.MeshStandardMaterial({ color: 0xffffff, emissive: 0xffe9c0, emissiveIntensity: 0, roughness: 0.3 }) };
  const add = (geo, m, p = root) => { const e = new THREE.Mesh(geo, m); e.castShadow = true; e.receiveShadow = true; p.add(e); return e; };
  // Carrocería por secciones.
  const xs = []; for (let x = 25; x < 487; x += 4) xs.push(x); for (const k of [33, 45, 163, 165, 182, 225, 238, 320, 392, 418, 487]) xs.push(k);
  xs.sort((a, b) => a - b); const X = xs.filter((x, i) => i === 0 || x - xs[i - 1] > 0.5);
  const S = X.map(carSec);
  const strip = (i0, i1, sgn, uv, m) => {
    const pos = [], u = [];
    for (let a = 0; a < X.length - 1; a++) for (let b = i0; b < i1; b++) {
      const q = [[a, b], [a + 1, b], [a + 1, b + 1], [a, b + 1]].map(([i, j]) => { const [z, y] = S[i][j]; return [noseX(X[i], z), y, z * sgn, X[i]]; });
      for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(q[k][0], q[k][1], q[k][2]); u.push(...uv(q[k])); }
    }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2));
    g = toCreasedNormals(g, 0.5); return add(g, m);
  };
  const uvS = ([, y, , x]) => [x / 500, y / 200], uvT = ([, , z, x]) => [x / 500, 1 - (z + 110) / 220], uvF = (z, y, r) => [((r ? -z : z) + 110) / 220, y / 200];
  strip(2, 6, 1, uvS, M.L); strip(2, 6, -1, uvS, M.R);          // +Z es el costado izquierdo del coche
  strip(6, 9, 1, uvT, M.top); strip(6, 9, -1, uvT, M.top);
  M.under = paint(null, { color: 0x0b0c0e, clearcoat: 0, roughness: 0.8 }); strip(0, 2, 1, uvS, M.under); strip(0, 2, -1, uvS, M.under);
  for (const [i, m, r] of [[0, M.front, false], [X.length - 1, M.rear, true]]) {
    const pos = [], u = [], s = S[i], N = 24;
    const zAt = (y) => { let z = 0; for (let k = 1; k < 6; k++) { const [za, ya] = s[k], [zb, yb] = s[k + 1]; if (y >= ya && y <= yb) z = lerp(za, zb, (y - ya) / Math.max(1e-6, yb - ya)); } return z; };
    const y0 = s[0][1], y1 = s[6][1] - 0.01;
    for (let a = 0; a < 16; a++) for (let b = -N; b < N; b++) { const P = (aa, bb) => { const y = lerp(y0, y1, aa / 16), z = (Math.max(zAt(y), 4) * bb) / N; return [noseX(X[i], z) + (r ? 1.5 : -1.5) * Math.sin((aa / 16) * Math.PI), y, z]; }; const q = [P(a, b), P(a, b + 1), P(a + 1, b + 1), P(a + 1, b)]; for (const k of [0, 1, 2, 0, 2, 3]) { pos.push(...q[k]); u.push(...uvF(q[k][2], q[k][1], !r)); } }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g = toCreasedNormals(g, 0.8); add(g, m);
  }
  // Pasos de rueda interiores y labio de los arcos.
  for (const [cx, r] of [[CAR.fx, CAR.archF], [CAR.rx, CAR.archR]]) for (const s of [-1, 1]) {
    const g = new THREE.CylinderGeometry(r, r, 46, 48, 1, true); g.rotateX(Math.PI / 2); const w = add(g, M.well); w.position.set(cx, CAR.wh, s * 74); w.castShadow = false;
    const d = add(new THREE.CircleGeometry(r, 40), M.well); d.position.set(cx, CAR.wh, s * 52); d.castShadow = false;
    const pts = []; for (let i = 0; i <= 40; i++) { const a = lerp(-0.32, Math.PI + 0.32, i / 40), x = cx + (r + 0.3) * Math.cos(a), y = CAR.wh + (r + 0.3) * Math.sin(a); const sc = carSec(x); let z = sc[3][0]; for (let k = 1; k < 6; k++) if (y >= sc[k][1] && y <= sc[k + 1][1]) z = lerp(sc[k][0], sc[k + 1][0], (y - sc[k][1]) / Math.max(1e-6, sc[k + 1][1] - sc[k][1])); if (y > CS.yb(x) + 1.5) pts.push(V3(x, y, s * (z + 0.2))); }
    add(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 60, 1.3, 8, false), M.white);
  }
  // Paragolpes delantero con faldón y divisor de aire.
  const up = [[76, 97, 50], [50, 97.5, 50], [36, 95, 50], [29, 84, 50], [25.5, 55, 50], [24, 0, 50]], dn = [[76, 101, 19], [48, 102, 19], [28, 97, 19], [17, 82, 19], [13.5, 50, 19], [12.5, 0, 19]];
  const cur = (t) => { const a = t.map(([x, z]) => V3(x, 0, z)), b = t.slice(0, -1).reverse().map(([x, z]) => V3(x, 0, -z)); return new THREE.CatmullRomCurve3([...a, ...b]); };
  const cu = cur(up), cd = cur(dn), pos = [], nU = 80, nV = 8;
  const pt = (i, j) => { const a = cu.getPoint(i / nU), b = cd.getPoint(i / nU), v = j / nV, k = v ** 1.9; return [lerp(a.x, b.x, k), lerp(50, 19, v), lerp(a.z, b.z, k)]; };
  for (let i = 0; i < nU; i++) for (let j = 0; j < nV; j++) { const q = [pt(i, j), pt(i + 1, j), pt(i + 1, j + 1), pt(i, j + 1)]; for (const k of [0, 1, 2, 0, 2, 3]) pos.push(...q[k]); }
  let bg = new THREE.BufferGeometry(); bg.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); bg.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(pos.length / 3 * 2).fill(0), 2)); bg = toCreasedNormals(bg, 0.7); add(bg, M.white);
  const spl = new THREE.Shape(); cd.getPoints(80).forEach((p, i) => (i ? spl.lineTo(p.x, p.z) : spl.moveTo(p.x, p.z))); const sg = new THREE.ExtrudeGeometry(spl, { depth: 2.2, bevelEnabled: true, bevelSize: 1.4, bevelThickness: 0.5, bevelSegments: 2 }); sg.rotateX(Math.PI / 2); add(sg, M.blk).position.y = 19;
  // Boca inferior del paragolpes y faros de niebla.
  const boca = add(new RoundedBoxGeometry(6, 8, 78, 3, 2), M.blk); boca.position.set(24.5, 46.5, 0);
  for (const s of [-1, 1]) for (const z of [64, 50]) { const l = add(new RoundedBoxGeometry(4, 7, 12, 3, 1.4), M.chrome); l.position.set(z > 60 ? 22.5 : 20.6, 38, s * z); }
  // Cuatro faros redondos con parábola y cristal.
  C.lamps = [];
  for (const s of [-1, 1]) for (const [z, r] of [[83, 10.2], [60.5, 10.2]]) {
    const g = new THREE.Group(); g.position.set(noseX(25, z) - 1.6, 63.5, s * z); g.rotation.y = s * (z > 70 ? 0.16 : 0.07); root.add(g);
    const ring = new THREE.TorusGeometry(r, 1.0, 12, 48); ring.rotateY(Math.PI / 2); add(ring, M.chrome, g);
    const bowl = new THREE.LatheGeometry(Array.from({ length: 12 }, (_, i) => new THREE.Vector2((i / 11) * r * 0.98, (i / 11) ** 2 * 6)), 40); bowl.rotateZ(Math.PI / 2); bowl.translate(6, 0, 0); add(bowl, detail(new THREE.MeshStandardMaterial({ color: 0xe8eaec, roughness: 0.14, metalness: 1, side: THREE.DoubleSide }), { bump: 0, dirt: 0.02 }), g);
    C.lamps.push(add(new THREE.SphereGeometry(2.4, 20, 14).translate(3.2, 0, 0), M.lamp, g));
    const dome = new THREE.SphereGeometry(r * 1.25, 36, 12, 0, Math.PI * 2, 0, 0.92); dome.rotateZ(Math.PI / 2); dome.translate(r * 0.76, 0, 0); const dm = add(dome, M.glass, g); dm.castShadow = false;
  }
  // Escudo de la calandra.
  const em = add(cylX(5.2, 1.6, 6), M.chrome); em.position.set(22.6, 63, 0);
  // Tomas laterales del montante trasero: caja que se separa de la carrocería y respira hacia delante.
  const sp = [[366, 153], [391, 154.5], [451, 109], [465, 92], [380, 92], [387, 109], [394, 120]];
  for (const s of [-1, 1]) {
    const out = (x, y) => lerp(103, 65, clamp((y - 92) / 62)) + (x < 400 ? 0 : -(x - 400) * 0.045), inn = (x, y) => lerp(88, 58, clamp((y - 92) / 62));
    const p = [], u = [], tri = THREE.ShapeUtils.triangulateShape(sp.map(([x, y]) => new THREE.Vector2(x, y)), []);
    for (const f of tri) for (const k of f) { const [x, y] = sp[k]; p.push(x, y, s * out(x, y)); u.push(x / 500, y / 200); }
    let g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(u, 2)); g.computeVertexNormals(); add(g, s > 0 ? M.L : M.R);
    for (let i = 0; i < sp.length; i++) { const a = sp[i], b = sp[(i + 1) % sp.length], dark = i >= 4; const e = new THREE.BufferGeometry(); const v = [[...a, s * out(...a)], [...b, s * out(...b)], [...b, s * inn(...b)], [...a, s * inn(...a)]]; e.setAttribute('position', new THREE.Float32BufferAttribute([0, 1, 2, 0, 2, 3].flatMap((k) => v[k]), 3)); e.setAttribute('uv', new THREE.Float32BufferAttribute(new Array(12).fill(0), 2)); e.computeVertexNormals(); add(e, dark ? M.blk : M.white); }
  }
  // Alerón de techo con derivas, retrovisores, antena, faldillas, silencioso y rejilla de techo.
  const bl = []; for (let i = 0; i <= 14; i++) { const v = i / 14; bl.push([lerp(389, 418, v), 155.5 + 14.5 * v ** 0.62]); }
  const blade = shapeOf([...bl, ...bl.slice().reverse().map(([x, y]) => [x + 0.8, y - 2.2])]); const ag = new THREE.ExtrudeGeometry(blade, { depth: 122, bevelEnabled: true, bevelSize: 0.5, bevelThickness: 0.5, bevelSegments: 2 }); ag.translate(0, 0, -61); add(ag, M.blk);
  for (const s of [-1, 1]) {
    const d = new THREE.ExtrudeGeometry(shapeOf([[388, 154], [400, 169], [418, 171], [418.5, 141], [404, 147]]), { depth: 1.8, bevelEnabled: true, bevelSize: 0.4, bevelThickness: 0.4 }); d.translate(0, 0, -0.9); add(d, M.blk).position.z = s * 62;
    const mi = add(new THREE.SphereGeometry(7.5, 28, 18), M.white); mi.scale.set(0.75, 0.8, 1.1); mi.position.set(203, 108, s * 101); const arm = add(new THREE.CylinderGeometry(1.2, 1.6, 9, 12), M.blk); arm.rotation.x = s * 1.1; arm.position.set(201, 103, s * 94);
    const mg = add(new RoundedBoxGeometry(1, 11, 14, 2, 0.4), M.chrome); mg.position.set(208.6, 108, s * 101);
    const fl = add(new RoundedBoxGeometry(1.2, 34, 34, 2, 0.5), M.white); fl.position.set(446, 44, s * 80); fl.rotation.z = -0.12;
  }
  const an = add(new THREE.CylinderGeometry(0.35, 0.7, 62, 10), M.blk); an.position.set(293, 184, 0); an.rotation.z = -0.06;
  const si = add((() => { const g = new THREE.CapsuleGeometry(10.5, 46, 10, 32); g.rotateX(Math.PI / 2); return g; })(), M.steel); si.position.set(462, 38, 0);
  for (const s of [-1, 1]) { const t = add(new THREE.CylinderGeometry(4.4, 4.4, 20, 24, 1, true), detail(new THREE.MeshStandardMaterial({ color: 0x6e655d, roughness: 0.4, metalness: 0.9, side: THREE.DoubleSide }), {})); t.rotation.z = Math.PI / 2 - 0.12; t.position.set(478, 35, s * 36); }
  // Ruedas: neumático con dibujo, llanta blanca con ventanas redondas, buje y tuercas.
  C.wheels = [];
  const tp = []; const half = 15; for (let i = 0; i <= 28; i++) { const a = -Math.PI / 2 + (i / 28) * Math.PI; const e = Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** 0.42, c = Math.abs(Math.cos(a)) ** 0.5; tp.push([25 + 10.5 * c, half * e]); }
  const tg = new THREE.LatheGeometry([[24, -half + 1.5], ...tp, [24, half - 1.5]].map(([r, z]) => new THREE.Vector2(r, z)), 180); { const p = tg.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), r = Math.hypot(x, z), a = Math.atan2(z, x); if (r > 34.2) { const k = Math.sin(a * 45 + Math.sign(y) * 0.9 + y * 0.25) > 0.55 ? -0.9 : 0, k2 = Math.abs(Math.abs(y) - 5) < 0.9 ? -1.0 : 0, d = 1 + Math.min(k, k2) / r; p.setX(i, x * d); p.setZ(i, z * d); } } tg.computeVertexNormals(); } tg.rotateX(Math.PI / 2);
  const holes = Array.from({ length: 12 }, (_, i) => circ(16.6 * Math.cos((i / 12) * 6.28319), 16.6 * Math.sin((i / 12) * 6.28319), 2.5, 20));
  const disc = extr(shapeOf(circ(0, 0, 21.5, 72), holes), 1.8, 0.4);
  const barrel = new THREE.LatheGeometry([[25.4, -14], [26, -13], [23.4, -11.5], [22, -6], [21.4, 3], [22.4, 10], [24.4, 12.6], [26, 13.4], [25.2, 14.2], [23.6, 13], [21.6, 10]].map(([r, z]) => new THREE.Vector2(r, z)), 72); barrel.rotateX(Math.PI / 2);
  const hub = new THREE.LatheGeometry([[0, 5.4], [2.6, 5.2], [3.4, 4.4], [3.6, 2.6], [9.5, 1.6], [12, 0], [0, -1]].map(([r, z]) => new THREE.Vector2(r, z)), 48); hub.rotateX(Math.PI / 2);
  for (const cx of [CAR.fx, CAR.rx]) for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(cx, CAR.wh, s * 88); if (s < 0) w.rotation.y = Math.PI; root.add(w);
    const sp2 = new THREE.Group(); w.add(sp2); add(tg, M.tyre, sp2); add(barrel, M.rim, sp2); const dd = add(disc, M.rim, sp2); dd.position.z = 5.4; const hh = add(hub, M.rim, sp2); hh.position.z = 7.4;
    const br = add(cylZ(18, 2.4, 48), M.steel, w); br.position.z = 0; br.castShadow = false;
    for (let i = 0; i < 5; i++) { const a = (i / 5) * 6.28319 + 0.3, n = add(new THREE.CylinderGeometry(1.15, 1.15, 2.2, 6).rotateX(Math.PI / 2), M.chrome, sp2); n.position.set(6.8 * Math.cos(a), 6.8 * Math.sin(a), 10); }
    C.wheels.push([sp2, s, w, cx]);
  }
  // Escala y origen: centro entre ejes, suelo en y = 0. 1 unidad = 2 cm.
  C.k = 0.4355; for (const o of root.children) { o.position.x -= 256.5; } root.scale.setScalar(C.k);
}
// Coche: giro de ruedas, dirección, faros, rayos X (0..1) y, si se pide, el conjunto motor dentro.
const CAR_ENG = { x: 362, y: 53, s: 0.40 };
function rigCar(st) {
  glInit();
  rig({ ...(st.engine ?? {}), vis: { ...(st.engine?.vis ?? {}), stand: false, hide: ['down'] } });
  const C = G.car, x = st.xray ?? 0;
  G.carRoot.visible = true; G.carRoot.position.set(0, -36 + (st.lift ?? 0), 0);
  G.root.visible = !!st.engine;
  G.root.scale.setScalar(CAR_ENG.s); G.root.position.set((CAR_ENG.x - 256.5) * C.k, -36 + CAR_ENG.y * C.k, 0);
  G.post.uniforms.aoR.value = 6;
  for (const m of Object.values(C.M)) { if (m.userData.ux) { m.userData.ux.value = x; m.transparent = x > 0.002; m.depthWrite = x < 0.5; } }
  C.M.glass.opacity = 0.18 * (1 - x);
  C.M.lamp.emissiveIntensity = (st.lights ?? 0) * 9;
  for (const [sp, s] of C.wheels) sp.rotation.z = -s * (st.roll ?? 0);
  for (const [, s, w, cx] of C.wheels) w.rotation.y = (s < 0 ? Math.PI : 0) + (cx < 200 ? (st.steer ?? 0) : 0);
  G.key.castShadow = true; G.key.shadow.intensity = 1 - 0.6 * x; G.post.uniforms.aoK.value = 0.9 * (1 - x);
  if (st.pos) { G.carRoot.position.set(st.pos[0], -36, st.pos[1]); } G.carRoot.rotation.y = st.rot ?? 0; G.floor.visible = st.floor ?? true;
  G.ap = st.ap ?? 2; G.post.uniforms.expo.value = st.expo ?? 0.66;
}
// ---------------------------------------------------------------------------
// Plano 3D: fondo de estudio, estado de la máquina, cámara y rótulos encima.
function studio() { bg(); }
function scrimTL(a = 0.75, w = 1150, h = 460) {
  const g = ctx.createRadialGradient(0, 0, 60, 0, 0, w);
  g.addColorStop(0, `rgba(11,12,14,${a})`); g.addColorStop(0.45, `rgba(11,12,14,${a * 0.75})`); g.addColorStop(1, 'rgba(11,12,14,0)');
  ctx.save(); ctx.scale(1, h / w * 1.25); ctx.fillStyle = g; ctx.fillRect(0, 0, w, w); ctx.restore();
}
const k3D = (o) => (t, s0, s1) => {
  studio(); G.off = o.off ?? (o.car ? [0, 0] : [0.06, 0.07]);
  if (o.car) rigCar(o.car(t, s0, s1)); else rig(o.state(t, s0, s1));
  o.cam(t, s0, s1);
  o.under?.(t, s0, s1);
  draw3D({ bloom: o.bloom ?? 0.28 });
  vignette(ctx, 0, 0, W, H, 0.42);
  if (o.scrim !== false) scrimTL(o.scrim ?? 0.85);
  o.over?.(t, s0, s1);
};
// Placa oscura para que las gráficas se lean sobre el render.
function panel(x, y, w, h, a) { if (a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = 'rgba(11,12,14,0.72)'; rr(ctx, x, y, w, h, 14); ctx.fill(); ctx.restore(); }
// Rótulo anclado a un punto 3D: punto, línea y texto sobre una placa oscura, siempre dentro de los márgenes.
function tag3(t, p3, dx, dy, str, t0, color = COLOR.yellow, t1 = null) {
  const p = ease.outExpo(prog(t, t0, t0 + 0.6)); if (p <= 0) return;
  const out = t1 != null ? 1 - ease.inOut(prog(t, t1, t1 + 0.35)) : 1; if (out <= 0) return;
  const [x, y] = proj(p3);
  ctx.save(); ctx.globalAlpha *= out;
  ctx.font = FONT.text(800, 27); ctx.letterSpacing = '4px';
  const w = ctx.measureText(str).width + 44, h = 54;
  let lx = x + dx, ly = y + dy;
  const right = dx >= 0;
  lx = right ? clamp(lx, 70, W - 70 - w) : clamp(lx, 70 + w, W - 70); ly = clamp(ly, 70, H - 70);
  ctx.strokeStyle = color; ctx.fillStyle = color; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(x, y, 7 * p, 0, 7); ctx.fill();
  ctx.save(); ctx.globalAlpha *= 0.55; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, 17 * p, 0, 7); ctx.stroke(); ctx.restore();
  ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(lerp(x, lx, p), lerp(y, ly, p)); ctx.stroke();
  const q = ease.outExpo(prog(t, t0 + 0.18, t0 + 0.8));
  if (q > 0) {
    const bx = right ? lx : lx - w * q;
    ctx.beginPath(); ctx.rect(bx, ly - h / 2, w * q, h); ctx.save(); ctx.clip();
    ctx.fillStyle = 'rgba(11,12,14,0.86)'; ctx.fillRect(bx, ly - h / 2, w, h);
    ctx.fillStyle = color; ctx.fillRect(right ? lx : lx - 5, ly - h / 2, 5, h);
    ctx.fillStyle = COLOR.paper; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(str, right ? lx + 24 : lx - w + 20, ly + 2);
    ctx.restore();
  }
  ctx.restore();
}
// ---------------------------------------------------------------------------
// Escenas 2D: entrada, el dilema de la sobrealimentación, Fiorio y Lombardi.

function sIdent(t, s0, s1) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, 0.05, 0.7)) * (1 - ease.inOut(prog(t, s1 - 0.45, s1)));
  const w = 700, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a;
  zoomAbout(lerp(1.05, 1.0, ease.outExpo(prog(t, 0.05, 2.4))));
  ctx.drawImage(lg, W / 2 - w / 2, 320 - h / 2, w, h);
  ctx.restore();
  ctx.save(); ctx.globalAlpha = 1 - ease.inOut(prog(t, s1 - 0.45, s1));
  revealText(ctx, 'El motor más loco del Grupo B:', W / 2, 752, FONT.display(800, 82), COLOR.paper, prog(t, at(0) - 0.05, at(0) + 0.7), { align: 'center', stagger: 0.012 });
  revealText(ctx, 'así funcionaba el twincharger del Lancia Delta S4', W / 2, 852, FONT.display(800, 66), COLOR.paper, prog(t, at(1) - 0.1, at(1) + 0.6), { align: 'center', stagger: 0.01 });
  ctx.restore();
  stripesH(ctx, 916, 10, prog(t, at(1) + 1.4, at(1) + 2.1), prog(t, s1 - 0.5, s1 - 0.1), { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// ---------------------------------------------------------------------------
// El Delta S4 en el estudio: se encienden los faros y la cámara lo rodea.
const sCar = k3D({
  bloom: 0.2, off: [0.05, 0.09],
  car: (t, s0) => { const on = ease.inOut(prog(t, s0 + 0.5, s0 + 1.1)); return { lights: on, expo: lerp(0.05, 0.55, ease.inOut(prog(t, s0 + 0.7, s0 + 2.4))), ap: 3 }; },
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [-46, -14, 12], -1.25, 0.06, 120, 30), ok(s0 + 2.2, [-20, -8, 6], -0.95, 0.12, 200, 30), ok(s1 + 0.4, [2, -3, 0], -0.55, 0.2, 300, 30)]),
  over: (t, s0) => {
    tag(t, 'EN LA HISTORIA DEL MUNDIAL DE RALLYS', M, 150, s0 + 0.2);
    lines(t, ['Una contradicción física'], M, 246, 0, 84, at(3, 0.9), { maxW: 1200 });
    label(ctx, 'Lancia Delta S4', W - M, 975, COLOR.paper, prog(t, at(3, 3.3), at(3, 3.8)), { size: 60, spacing: 0, weight: 800, align: 'right' });
  },
});
// La carrocería se vuelve transparente y la cámara entra hasta el motor, detrás de los asientos.
const sXray = k3D({
  car: (t, s0, s1) => { const x = ease.inOut(prog(t, s0 + 0.5, s0 + 1.8)); return { xray: x, expo: 0.72, ap: 3, engine: x > 0.01 ? { crank: t * 5, tb: t * 8, heat: 0.6 } : null }; },
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [4, -4, 0], 0.35, 0.2, 280, 30), ok(s0 + 1.6, [16, -6, 0], 0.62, 0.3, 230, 30), ok(s1 + 0.35, [50, -12, 0], 0.7, 0.36, 92, 30)]),
  over: (t, s0) => { tag(t, 'MOTOR CENTRAL, DETRÁS DE LOS ASIENTOS', M, 150, s0 + 0.4); lines(t, ['Un sistema twincharger'], M, 246, 0, 84, s0 + 0.7, { maxW: 1200 }); },
});

// Cilindrada contenida: la cifra y las cuatro bocas de los cilindros.
function sDisplacement(t, s0, s1) {
  bg();
  const u = span(t, s0, s1);
  ctx.save(); zoomAbout(lerp(1.0, 1.03, ease.inOut(u)));
  tag(t, 'LOS INGENIEROS DE ABARTH Y LANCIA', M, 300, s0 + 0.15);
  lines(t, ['Un motor de', 'cilindrada contenida'], M, 410, 100, 92, s0 + 0.5, { maxW: 900 });
  const tv = at(6, 4.2);
  ctx.globalAlpha = ease.out(prog(t, tv, tv + 0.2));
  ctx.save(); ctx.font = FONT.display(900, 230); ctx.fillStyle = COLOR.yellow; ctx.textAlign = 'left'; ctx.fillText(fmt(lerp(1000, 1759, ease.outExpo(prog(t, tv, tv + 1.4)))), M - 8, 840); const wN = ctx.measureText('1.759').width; ctx.restore();
  ctx.globalAlpha = 1;
  label(ctx, 'cm³', M + wN + 30, 840, COLOR.paper, prog(t, tv + 0.9, tv + 1.4), { size: 72, spacing: 0, weight: 800 });
  label(ctx, 'APENAS', M, 590, DIM, prog(t, tv - 0.3, tv + 0.2), { size: 26, spacing: 6, weight: 700 });
  // Cuatro cilindros vistos desde arriba, en línea.
  for (let i = 0; i < 4; i++) {
    const p = ease.outExpo(prog(t, s0 + 0.9 + i * 0.12, s0 + 1.8 + i * 0.12));
    const cx = 1250 + i * 150, cy = 560;
    ctx.save(); ctx.globalAlpha = p; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(cx, cy, 62 * p, 0, Math.PI * 2); ctx.stroke();
    ctx.globalAlpha = p * 0.35; ctx.beginPath(); ctx.arc(cx, cy, 48 * p, 0, Math.PI * 2); ctx.stroke();
    // Cuatro válvulas por cilindro.
    ctx.globalAlpha = p * 0.8; ctx.fillStyle = COLOR.yellow;
    for (const [dx, dy] of [[-20, -20], [20, -20], [-20, 20], [20, 20]]) { ctx.beginPath(); ctx.arc(cx + dx, cy + dy, 11 * ease.outExpo(prog(t, at(6, 4.2) + i * 0.08, at(6, 4.8) + i * 0.08)), 0, Math.PI * 2); ctx.fill(); }
    ctx.restore();
  }
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 1.4, s0 + 2.0)); ctx.strokeStyle = COLOR.faint; ctx.lineWidth = 2;
  rr(ctx, 1160, 470, 630, 180, 26); ctx.stroke(); ctx.restore();
  label(ctx, '4 CILINDROS EN LÍNEA', 1160, 710, DIM, prog(t, s0 + 1.8, s0 + 2.3), { size: 24, spacing: 6, weight: 700 });
  ctx.restore();
}

// Coche 3D visto desde arriba, colocado en un punto de la pantalla (escala: anchura de mundo por píxel).
function topCar(x, y, ang, k, alpha = 1, t = 0, dist = 900) {
  if (alpha <= 0) return;
  G.off = null;
  const fov = 24, c = (2 * dist * Math.tan((fov * Math.PI) / 360)) / H;
  rigCar({ floor: false, expo: 0.8, ap: 0, pos: [(x - W / 2) * c, (y - H / 2) * c], rot: Math.PI - ang, roll: 0 });
  G.carRoot.scale.setScalar(G.car.k * k); G.carRoot.position.y = -20;
  setCam([0, dist, 0.01], [0, 0, 0], fov);
  ctx.save(); ctx.globalAlpha *= alpha; draw3D({ bloom: 0 }); ctx.restore();
  G.carRoot.scale.setScalar(G.car.k);
}
// La horquilla y la recta: respuesta inmediata y, tres segundos después, avalancha de potencia.
function sHairpin(t, s0, s1) {
  bg();
  const u = span(t, s0, s1);
  // Trazado: horquilla abajo a la izquierda y recta que sale hacia la derecha.
  const road = [];
  for (let i = 0; i <= 24; i++) { const a = Math.PI * 0.5 + (i / 24) * Math.PI; road.push([520 + 170 * Math.cos(a), 700 + 170 * Math.sin(a)]); }
  const P = poly([[960, 870], [700, 870], ...road, [700, 530], [1760, 530]]);
  const d = ease.inOut(prog(t, s0 + 0.1, s0 + 1.4));
  ctx.save();
  ctx.strokeStyle = 'rgba(232,233,230,0.12)'; ctx.lineWidth = 150; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  trace(ctx, P, d);
  ctx.strokeStyle = 'rgba(232,233,230,0.5)'; ctx.lineWidth = 2; ctx.setLineDash([18, 16]);
  trace(ctx, P, d);
  ctx.restore();
  // El coche recorre el trazado: lento en la horquilla, explosivo en la recta.
  const tExit = at(6, 9.2), t3 = at(7, 0.0);
  const pos = (tt) => {
    const a = prog(tt, s0 + 1.2, tExit), b = prog(tt, tExit, t3 + 3.4);
    return 0.525 * ease.inOut(a) + 0.475 * (b ** 2.2);
  };
  const q = pos(t);
  const [cx, cy] = pointAt(P, q);
  const [nx, ny] = pointAt(P, Math.min(1, q + 0.004));
  const ang = Math.atan2(ny - cy, nx - cx);
  // Estela proporcional a la velocidad.
  const v = (pos(t) - pos(t - 0.1)) * 10;
  ctx.save();
  for (let k = 1; k <= 10; k++) {
    const [tx, ty] = pointAt(P, Math.max(0, q - k * v * 0.012));
    ctx.globalAlpha = 0.45 * (1 - k / 11); ctx.fillStyle = COLOR.yellow;
    ctx.beginPath(); ctx.arc(tx, ty, 12 * (1 - k / 14), 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
  topCar(cx, cy, ang, 0.52, ease.out(prog(t, s0 + 0.5, s0 + 1.0)), t);
  // Mensajes: uno por momento.
  tag(t, 'A LA SALIDA DE UNA HORQUILLA EN MONTECARLO', M, 200, at(6, 7.6));
  lines(t, ['Respuesta instantánea'], M, 300, 0, 88, at(6, 8.2), { exit: [t3 - 0.3, t3] });
  lines(t, ['Una avalancha', 'de caballos'], M, 300, 92, 88, t3 + 0.1, { colors: [COLOR.paper, COLOR.yellow] });
  // Cota de tres segundos sobre la recta.
  const dp = ease.inOut(prog(t, t3 - 0.2, t3 + 0.8));
  if (dp > 0) {
    ctx.save(); ctx.globalAlpha = dp;
    dimLine(820, lerp(820, 1640, dp), 420, 1, COLOR.yellow); ctx.fillStyle = COLOR.ink; ctx.fillRect(1175, 390, 110, 60); ctx.fillStyle = COLOR.yellow; ctx.font = FONT.display(800, 54); ctx.textAlign = 'center'; ctx.fillText('3 s', 1230, 439);
    ctx.restore();
  }
  void u;
}

// Gráfica sencilla: ejes, rótulos y curvas trazadas progresivamente.
function axes(t, x, y, w, h, appear, xl, yl) {
  ctx.save(); ctx.globalAlpha = appear;
  ctx.strokeStyle = 'rgba(232,233,230,0.55)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x, y); ctx.lineTo(x + w * ease.inOut(appear), y); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,233,230,0.08)';
  for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.moveTo(x, y - (h * i) / 4); ctx.lineTo(x + w, y - (h * i) / 4); ctx.stroke(); }
  ctx.restore();
  label(ctx, xl, x + w, y + 46, DIM, appear, { size: 22, spacing: 5, weight: 700, align: 'right' });
  label(ctx, yl, x, y - h - 22, DIM, appear, { size: 22, spacing: 5, weight: 700 });
}
function curve(x, y, w, h, fn, p, color, width = 6, dash = null) {
  if (p <= 0) return;
  ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width; ctx.lineJoin = 'round'; ctx.lineCap = 'round';
  if (dash) ctx.setLineDash(dash);
  ctx.beginPath();
  const n = 120;
  for (let i = 0; i <= n * p; i++) { const u = i / n; const px = x + u * w, py = y - fn(u) * h; i ? ctx.lineTo(px, py) : ctx.moveTo(px, py); }
  ctx.stroke(); ctx.restore();
  const u = p, px = x + u * w, py = y - fn(u) * h;
  ctx.save(); ctx.fillStyle = color; ctx.beginPath(); ctx.arc(px, py, width * 1.4, 0, Math.PI * 2); ctx.fill(); ctx.restore();
}
// Curvas de presión de soplado frente al régimen (formas cualitativas, sin cifras inventadas).
const BOOST = {
  turbo: (u) => clamp((u - 0.45) / 0.3) ** 1.6 * 0.92,
  roots: (u) => clamp(u / 0.08) * (0.62 - 0.22 * clamp((u - 0.55) / 0.45) ** 1.4),
  twin: (u) => Math.max(BOOST.roots(u) * (1 - clamp((u - 0.5) / 0.2)), 0) + BOOST.turbo(u) * clamp((u - 0.35) / 0.2) + 0.0,
};

// Plano dividido: el componente en 3D a la izquierda y su comportamiento a la derecha.
const kSplit3 = (o) => (t, s0, s1) => {
  studio(); G.off = null;
  rig(o.state(t, s0, s1));
  o.cam(t, s0, s1);
  draw3D();
  vignette(ctx, 0, 0, W, H, 0.4);
  const gx = 1100, gy = 800, gw = 660, gh = 420;
  axes(t, gx, gy, gw, gh, ease.out(prog(t, s0 + 0.4, s0 + 1.1)), 'RÉGIMEN', o.yl ?? 'PRESIÓN DE SOPLADO');
  o.chart(t, s0, s1, gx, gy, gw, gh);
  tag(t, o.tag, M, 170, s0 + 0.15);
  lines(t, o.title, M, 270, 92, 84, o.tt ?? s0 + 0.4, { maxW: 860 });
  o.over?.(t, s0, s1);
};
const sLag = kSplit3({
  tag: 'UN TURBOCOMPRESOR GRANDE', title: ['Caudal arriba,', 'retardo abajo'], tt: at(10, 0.2),
  state: (t, s0) => ({ tb: integ(t, s0, (x) => lerp(0.5, 16, prog(x, at(10, 1.5), at(10, 4.5)) ** 2)), heat: lerp(0.2, 1, prog(t, at(10, 1.5), at(10, 4.5))), vis: { eng: false, vx: false, pipes: false, stand: false, cables: false }, floor: false, cut: { tb: lerp(60, TB.x, ease.inOut(prog(t, s0 + 1.2, s0 + 2.4))) } }),
  cam: (t, s0, s1) => orbit([TB.x, TB.y - 1, (TB.zc + TB.zt) / 2], lerp(0.75, 1.35, ease.inOut(span(t, s0, s1))), 0.2, 82, 28, -0.23, 0.13),
  chart: (t, s0, s1, x, y, w, h) => {
    curve(x, y, w, h, BOOST.turbo, ease.inOut(prog(t, s0 + 1.0, at(10, 3.5))), COLOR.fire);
    const p = ease.out(prog(t, at(10, 1.2), at(10, 1.8)));
    if (p > 0) { ctx.save(); ctx.globalAlpha = p * 0.14; ctx.fillStyle = COLOR.red; ctx.fillRect(x, y - h, w * 0.45, h); ctx.restore(); }
    label(ctx, 'RETARDO', x + 30, y - h + 40, COLOR.red, p, { size: 26, spacing: 6, weight: 800 });
  },
});
const sRootsLag = kSplit3({
  tag: 'UN COMPRESOR VOLUMÉTRICO', title: ['Responde desde', 'el ralentí'], tt: at(11, 0.3),
  state: (t, s0) => ({ crank: integ(t, s0, () => 3.4), clutch: 1, cut: { vxr: lerp(4, VX.x1 - 2.5, ease.inOut(prog(t, s0 + 0.8, s0 + 1.8))) }, floor: false, flows: { rotor: [t * 0.5, prog(t, s0 + 1.6, s0 + 2.2)], rotor2: [t * 0.5 + 0.1, prog(t, s0 + 1.6, s0 + 2.2)] },
    vis: { eng: false, tb: false, pipes: false, stand: false, cables: false } }),
  cam: (t, s0, s1) => orbit([-16, VX.cy, VX.cz], lerp(0.8, 1.35, ease.inOut(span(t, s0, s1))), 0.18, 78, 28, -0.23, 0.13),
  chart: (t, s0, s1, x, y, w, h) => {
    curve(x, y, w, h, BOOST.turbo, 1, 'rgba(238,122,30,0.3)', 4, [10, 10]);
    curve(x, y, w, h, BOOST.roots, ease.inOut(prog(t, s0 + 0.9, at(12, 2.6))), COLOR.yellow);
    const p = ease.out(prog(t, at(12, 0.8), at(12, 1.4)));
    if (p > 0) { ctx.save(); ctx.globalAlpha = p * 0.14; ctx.fillStyle = COLOR.red; ctx.fillRect(x + w * 0.6, y - h, w * 0.4, h); ctx.restore(); }
    label(ctx, 'LASTRE TÉRMICO', x + w - 20, y - h + 40, COLOR.red, p, { size: 24, spacing: 5, weight: 800, align: 'right' });
    label(ctx, 'Y MECÁNICO', x + w - 20, y - h + 74, COLOR.red, p, { size: 24, spacing: 5, weight: 800, align: 'right' });
  },
});

// Dos nombres propios: tarjetas tipográficas sobre el taller.
function sNames(t, s0, s1) {
  bg();
  const u = span(t, s0, s1);
  photo('chasisTaller', 0, 0, W, H, { zoom: lerp(1.12, 1.04, ease.out(u)), fx: 0.5, fy: 0.5 }, { dark: 0.78, vig: 0.6, gray: true });
  tag(t, 'DETRÁS DE AQUELLA LOCURA', M, 230, s0 + 0.2);
  lines(t, ['Dos nombres propios'], M, 330, 0, 92, s0 + 0.5, { exit: [at(17, -0.5), at(17, -0.1)] });
  const card = (x, name, role, t0, t1) => {
    const p = ease.outExpo(prog(t, t0, t0 + 0.7));
    if (p <= 0) return;
    ctx.save(); ctx.globalAlpha = p;
    ctx.fillStyle = COLOR.yellow; ctx.fillRect(x, 520, 8, 300 * p);
    ctx.restore();
    lines(t, name, x + 50, 620, 104, 96, t0 + 0.1, { maxW: 700 });
    label(ctx, role[0], x + 52, 790, DIM, prog(t, t1, t1 + 0.5), { size: 34, spacing: 0, weight: 600 });
    label(ctx, role[1], x + 52, 836, DIM, prog(t, t1 + 0.15, t1 + 0.65), { size: 34, spacing: 0, weight: 600 });
  };
  card(M, ['Cesare', 'Fiorio'], ['Director del', 'equipo Lancia'], at(17, -0.1), at(18, 1.4));
  card(1000, ['Claudio', 'Lombardi'], ['Director técnico', 'de Abarth'], at(19, 0.1), at(20, 0.2));
}

// 1984–1985: el 037 de tracción trasera frente al 205 T16 de tracción integral (vista en planta).
function sRivals(t, s0, s1) {
  bg();
  const tv = at(21, 5.8);
  tag(t, 'FIORIO HABÍA SUFRIDO EN 1984 Y 1985', M, 170, s0 + 0.2);
  const d1 = ease.inOut(prog(t, s0 + 0.5, s0 + 2.2)), d2 = ease.inOut(prog(t, at(21, 4.6), at(21, 6.4)));
  drawPlan(t, { cx: 520, cy: 600, scale: 0.52, rot: -Math.PI / 2, draw: d1, layout: 'lancia', drive: 'rwd', power: prog(t, at(21, 9), at(21, 10)), flow: COLOR.yellow, wing: true, dim: 0 });
  drawPlan(t, { cx: 1400, cy: 600, scale: 0.52, rot: -Math.PI / 2, draw: d2, layout: '205', drive: 'awd', power: prog(t, tv, tv + 1), flow: COLOR.red, wing: false });
  label(ctx, 'LANCIA 037', 520, 960, COLOR.paper, prog(t, s0 + 1.2, s0 + 1.7), { size: 34, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'TRACCIÓN TRASERA', 520, 1006, DIM, prog(t, at(21, 10.4), at(21, 11)), { size: 24, spacing: 5, weight: 700, align: 'center' });
  label(ctx, 'PEUGEOT 205 T16', 1400, 960, COLOR.paper, prog(t, at(21, 5.0), at(21, 5.5)), { size: 34, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'TRACCIÓN INTEGRAL', 1400, 1006, COLOR.red, prog(t, at(22, 0.4), at(22, 1.0)), { size: 24, spacing: 5, weight: 700, align: 'center' });
  lines(t, ['Cuestión de supervivencia'], M, 300, 0, 84, at(23, 0.0), { maxW: 1300 });
}

// La orden de Fiorio.
const sOrder = kPhoto3({ img: 's4Salto', tag: 'CARTA BLANCA A LOMBARDI · UNA ÚNICA ORDEN', title: ['Recuperar el trono', 'para Italia'], tt: at(25, 0.6), size: 108, fy: 0.45, dark: 0.45,
  label: 'A cualquier precio', labelT: at(25, 3.2) });
const sLombardi = kPhoto3({ img: 'culata', tag: 'CLAUDIO LOMBARDI', title: ['Un genio de', 'la termodinámica'], tt: at(27, 0.0), size: 104, fy: 0.5, dark: 0.55,
  label: 'Más tarde, motores de Fórmula 1 para Ferrari', labelT: at(27, 3.0) });

// Un paso más allá: el aire y el par.
function sBeyond(t, s0, s1) {
  bg();
  const u = span(t, s0, s1);
  ctx.save(); zoomAbout(lerp(1.0, 1.03, ease.inOut(u)));
  tag(t, 'EL ESQUEMA DE PEUGEOT O AUDI', M, 300, s0 + 0.2);
  lines(t, ['No bastaba con copiar'], M, 410, 0, 104, at(28, 0.5), { exit: [at(29, -0.4), at(29, -0.05)] });
  lines(t, ['Un paso más allá'], M, 410, 0, 104, at(29, 0.0));
  const col = (x, a, b, t0) => {
    const p = ease.outExpo(prog(t, t0, t0 + 0.7));
    ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = COLOR.yellow; ctx.fillRect(x, 560, 300 * p, 6); ctx.restore();
    label(ctx, a, x, 650, DIM, prog(t, t0 + 0.1, t0 + 0.6), { size: 28, spacing: 6, weight: 700 });
    lines(t, [b], x, 760, 0, 96, t0 + 0.2, { maxW: 700 });
  };
  col(M, 'LA GESTIÓN DEL', 'Aire', at(29, 1.5));
  col(900, 'LA ENTREGA DE', 'Par', at(29, 2.9));
  ctx.restore();
}
// ---------------------------------------------------------------------------
// Secuencias 3D del twincharger. Cada plano fija régimen, válvulas, flujos y cámara en función de t.

const RPS = 2 * Math.PI;
// Flujos del circuito según el modo: 'vx' (Volumex en servicio) o 'byp' (derivación abierta).
function circuit(t, { mode = 'vx', amt = 1, speed = 0.5, exh = 1, hot = false, onlyIntake = false } = {}) {
  const ph = t * speed;
  const f = {};
  const vxOn = mode === 'vx' ? 1 : mode === 'mix' ? 0.6 : 0;
  const byOn = mode === 'byp' ? 1 : mode === 'mix' ? 0.6 : 0;
  f.filt = [ph, amt];
  if (vxOn) { f.vin = [ph * 1.1, amt * vxOn]; f.rotor = [ph * 1.4, amt * vxOn]; f.rotor2 = [ph * 1.4 + 0.12, amt * vxOn]; f.vout = [ph * 0.9, amt * vxOn, hot ? HEX.fire : null]; }
  if (byOn) f.byp = [ph * 0.8, amt * byOn];
  f.tin = [ph * 0.95, amt, mode === 'byp' ? 0xbfd9ee : null];
  f.cout = [ph, amt];
  for (let j = 0; j < 3; j++) { f['ic' + j] = [ph * 0.8 + j * 0.05, amt, null, 1, [0xff6a10, 0xe0b090, 0.1, 0.9]]; f['id' + j] = [ph * 0.8 + j * 0.05, amt, null, 1, [0xe0b090, HEX.ice, 0.1, 0.9]]; }
  f.iclink = [ph, amt];
  f.cpspin = [ph * 1.6, amt];
  f.icout = [ph, amt];
  for (let i = 0; i < 4; i++) f['run' + i] = [ph * 1.6 + i * 0.25, amt];
  if (!onlyIntake) {
    for (let i = 0; i < 4; i++) f['ex' + i] = [ph * 1.2 + i * 0.17, exh];
    f.tbin = [ph * 1.1, exh]; f.tbspin = [ph * 2.2, exh]; f.down = [ph, exh];
  }
  return f;
}

// --- El bloque: cuatro cilindros, 16 válvulas, doble árbol, cigüeñal. -------------------------------
const sBlock = k3D({
  off: [0.05, 0.115],
  state: (t, s0) => {
    const c = prog(t, at(31, 0.2), at(31, 1.4));
    return { crank: integ(t, s0, () => 1.1 * RPS), flash: c, cut: { eng: lerp(17, 0, ease.inOut(c)) }, vis: { vx: false, tb: false, pipes: false, covers: c < 0.02 }, ap: 5, heat: 0 };
  },
  cam: (t, s0) => camKeys(t, [
    ok(s0, [0, 2, 0], 0.62, 0.3, 175, 30), ok(at(31, 0.0), [0, 2, 0], 0.42, 0.26, 150, 30),
    ok(at(31, 1.6), [0, 12, 0], 0.22, 0.42, 108, 30), ok(at(32, 0.2), [0, 10, 0], 0.12, 0.36, 104, 30),
    ok(at(32, 2.4), [0, 1, 0], -0.1, 0.14, 132, 30), ok(at(32, 6.6), [0, 1, 0], -0.22, 0.1, 138, 30),
  ]),
  over: (t, s0) => {
    tag(t, 'EL CORAZÓN DEL CONJUNTO', M, 150, s0 + 0.15, COLOR.yellow, { exit: null });
    lines(t, ['Cuatro cilindros en línea'], M, 240, 0, 76, s0 + 0.5, { maxW: 1100, exit: [at(31, -0.3), at(31, 0.1)] });
    lines(t, ['Culata multiválvula'], M, 240, 0, 76, at(31, 0.2), { maxW: 1100, exit: [at(32, -0.3), at(32, 0.1)] });
    lines(t, ['Presiones de soplado brutales'], M, 240, 0, 76, at(32, 0.2), { maxW: 1300 });
    tag3(t, [19.5 + 2.3, 10.6, 3.6], 230, -190, '16 VÁLVULAS', at(31, 1.6), COLOR.yellow, at(32, 0));
    tag3(t, [2, CAMY + 1, CAMZ], 90, -190, 'DOBLE ÁRBOL DE LEVAS', at(31, 2.6), COLOR.yellow, at(32, 0));
    tag3(t, [-27, 9.1, 0], -110, 150, 'SIN LEVANTAR CULATA', at(32, 2.4), COLOR.yellow);
    tag3(t, [13, CRANK_Y, 2], 250, 170, 'RIGIDEZ DEL CIGÜEÑAL', at(32, 4.0), COLOR.yellow);
  },
});

// --- El circuito se monta: piezas que llegan y tubos que crecen en el orden del aire. -----------------
const GROW_ORDER = ['filt', 'vin', 'byp', 'vout', 'tin', 'cout', 'iclink', 'icout', 'run0', 'run1', 'run2', 'run3', 'ex0', 'ex1', 'ex2', 'ex3', 'tbin', 'wgin', 'wg', 'down'];
const sCircuit = k3D({
  state: (t, s0) => {
    const e = 1 - ease.inOut(prog(t, s0 + 0.2, s0 + 2.6));
    const g = prog(t, s0 + 1.6, at(34, 1.2));
    const grow = Object.fromEntries(GROW_ORDER.map((id, i) => [id, prog(g, i / GROW_ORDER.length * 0.75, i / GROW_ORDER.length * 0.75 + 0.25)]));
    const f = prog(t, at(34, 1.0), at(34, 2.2));
    return { crank: integ(t, s0, () => 1.0 * RPS), tb: integ(t, s0, () => 2 * RPS),
      explode: e * 1.6, grow, vis: { stand: true }, xray: f, flows: f > 0 ? circuit(t, { amt: f, speed: 0.45, exh: 0.7 }) : {}, heat: 0.5 };
  },
  cam: (t, s0, s1) => orbit([6, 6, 8], lerp(1.05, 0.62, ease.inOut(span(t, s0, s1))), lerp(0.55, 0.42, ease.inOut(span(t, s0, s1))), lerp(260, 215, ease.inOut(span(t, s0, s1))), 30),
  over: (t, s0) => {
    tag(t, 'SOBRE ESE BLOQUE', M, 150, s0 + 0.15);
    lines(t, ['Una cadena de admisión'], M, 240, 0, 76, s0 + 0.4, { maxW: 1100, exit: [at(34, -0.3), at(34, 0.1)] });
    lines(t, ['Un circuito de', 'transición controlada'], M, 240, 82, 76, at(34, 0.15), { maxW: 1100 });
  },
});

// --- Entrada: filtro → Volumex. Rotores en sección, correa y régimen proporcional. -------------------
const sVolumex = k3D({
  state: (t, s0) => {
    const cutv = ease.inOut(prog(t, at(36, -0.4), at(36, 0.8)));
    const ramp = (x) => lerp(1, 2.4, ease.inOut(prog(x, at(38, 0.4), at(38, 3.2))));
    const x = 1 - prog(t, at(36, -0.6), at(36, 0.6));
    return { crank: integ(t, s0, (q) => 0.62 * RPS * ramp(q)), tb: integ(t, s0, () => 1.2 * RPS), clutch: 1, coil: 0.3, heat: 0.3, ap: 5,
      xray: { all: 0, tube: x, tubeByp: x, hose: x, filter: 0, vxBody: 0 }, cut: { vxr: lerp(4, VX.x1 - 2.5, cutv) },
      flows: { filt: [t * 0.45, x], vin: [t * 0.5, x], rotor: [t * 0.6, cutv * (1 - prog(t, at(37, 0.4), at(37, 1)))], rotor2: [t * 0.6 + 0.1, cutv * (1 - prog(t, at(37, 0.4), at(37, 1)))] },
      hl: { belt: ease.inOut(prog(t, at(37, 0.8), at(37, 1.4))) * (1 - prog(t, at(38, 2.5), at(38, 3.5))) } };
  },
  cam: (t, s0) => camKeys(t, [
    ok(s0, [-48, -6, 44], -0.35, 0.28, 62, 30), ok(at(35, 1.8), [-38, -6, 42], -0.2, 0.36, 66, 30),
    ok(at(35, 4.0), [-20, -4, 33], -0.3, 0.34, 68, 30), ok(at(36, 0.6), [-14, -3.4, 27], 1.0, 0.2, 58, 30, 0.02), ok(at(36, 2.5), [-14, -3.4, 27], 1.2, 0.16, 52, 30, 0.02),
    ok(at(37, 1.1), [-33, -7, 13], -1.5, 0.08, 92, 30, 0.1), ok(at(38, 4.0), [-33, -7, 13], -1.28, 0.16, 96, 30, 0.12),
  ]),
  over: (t, s0) => {
    tag(t, 'EL AIRE ENTRA POR EL FILTRO', M, 150, s0 + 0.15, COLOR.yellow);
    lines(t, ['Primero, el compresor', 'volumétrico'], M, 240, 82, 76, at(35, 2.4), { maxW: 1000, exit: [at(37, -0.3), at(37, 0.1)] });
    tag3(t, [-48, -1, 49], 230, -170, 'FILTRO', s0 + 0.5, COLOR.yellow, at(35, 3.0));
    tag3(t, [VX.x1 - 2.5, VX.cy + 2.9, VX.cz - 1], 200, -150, 'VOLUMEX · TIPO ROOTS', at(36, 0.6), COLOR.yellow, at(37, 0));
    lines(t, ['Acoplado al cigüeñal', 'por correa'], M, 240, 82, 76, at(37, 0.3), { maxW: 1000, exit: [at(38, -0.3), at(38, 0.1)] });
    lines(t, ['Gira con el régimen'], M, 240, 0, 76, at(38, 0.2), { maxW: 1000 });
    tag3(t, [-34, CRANK_Y, 0], -130, 170, 'CIGÜEÑAL', at(37, 1.2), COLOR.yellow);
    tag3(t, [-34, VX.cy + VX.R0 + 2, VX.cz], 120, -190, 'POLEA DEL VOLUMEX', at(37, 1.8), COLOR.yellow);
    // Dos medidores que suben juntos: el giro del rotor sigue al cigüeñal.
    const ap = ease.out(prog(t, at(38, 0.3), at(38, 0.9)));
    if (ap > 0) {
      const v = ease.inOut(prog(t, at(38, 0.4), at(38, 3.2)));
      meter(t, M, 900, 520, lerp(0.3, 0.85, v), ap, 'RÉGIMEN DEL MOTOR', COLOR.paper);
      meter(t, M, 990, 520, lerp(0.3, 0.85, v), ap, 'GIRO DEL ROTOR', COLOR.yellow);
    }
  },
});

// --- Desde las primeras vueltas: el Volumex llena sin esperar al escape. ------------------------------
const sIdle = k3D({
  state: (t, s0) => ({ crank: integ(t, s0, () => 0.8 * RPS), tb: integ(t, s0, () => 0.25 * RPS),
    clutch: 1, xray: 1, flows: circuit(t, { amt: 1, speed: 0.4, exh: 0.18 }), heat: 0.12, flash: 0 }),
  cam: (t, s0, s1) => orbit([6, 4, 10], lerp(0.32, 0.5, ease.inOut(span(t, s0, s1))), 0.46, 205, 30),
  over: (t, s0) => {
    tag(t, 'DESDE LAS PRIMERAS VUELTAS', M, 150, s0 + 0.15);
    lines(t, ['Empuja aire', 'hacia la admisión'], M, 240, 82, 76, s0 + 0.5, { maxW: 1000 });
    tag3(t, [TB.x, TB.y - 6, TB.zt], 160, 160, 'SIN ESPERAR AL ESCAPE', at(40, 2.0), COLOR.fire);
  },
});

// --- En serie: el turbo KKK detrás del Volumex; presión por etapas. -----------------------------------
function chain(t, t0, x, y, items, active = -1) {
  const n = items.length, gap = 26, w = (W - 2 * M - gap * (n - 1)) / n;
  items.forEach((s, i) => {
    const p = ease.outExpo(prog(t, t0 + i * 0.12, t0 + i * 0.12 + 0.6));
    if (p <= 0) return;
    const xx = x + i * (w + gap);
    ctx.save(); ctx.globalAlpha = p;
    rr(ctx, xx, y, w, 64, 32);
    ctx.fillStyle = i === active ? COLOR.yellow : 'rgba(23,25,29,0.85)'; ctx.fill();
    ctx.strokeStyle = i === active ? COLOR.yellow : 'rgba(232,233,230,0.35)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.restore();
    label(ctx, s, xx + w / 2, y + 41, i === active ? COLOR.ink : COLOR.paper, p, { size: 22, spacing: 4, weight: 800, align: 'center' });
    if (i < n - 1) { ctx.save(); ctx.globalAlpha = p * 0.6; ctx.fillStyle = COLOR.paper; ctx.beginPath(); const ax = xx + w + gap / 2; ctx.moveTo(ax - 6, y + 24); ctx.lineTo(ax + 6, y + 32); ctx.lineTo(ax - 6, y + 40); ctx.fill(); ctx.restore(); }
  });
}
function stepBars(t, x, y, items, t0, color = COLOR.yellow) {
  items.forEach(([name, v, col], i) => {
    const p = ease.outExpo(prog(t, t0[i], t0[i] + 0.9));
    if (p <= 0) return;
    const bx = x + i * 185, h = 300 * v * p;
    ctx.save(); ctx.fillStyle = col ?? color; ctx.globalAlpha = 0.92; ctx.fillRect(bx, y - h, 96, h); ctx.restore();
    label(ctx, name[0], bx + 48, y + 40, DIM, p, { size: 18, spacing: 2, weight: 800, align: 'center' });
    if (name[1]) label(ctx, name[1], bx + 48, y + 68, DIM, p, { size: 18, spacing: 2, weight: 800, align: 'center' });
  });
}
const sSeries = k3D({
  state: (t, s0) => {
    const spool = (x) => lerp(1.2, 5.5, ease.inOut(prog(x, at(46, 0.5), at(47, 3.5))));
    return { crank: integ(t, s0, () => 1.2 * RPS), tb: integ(t, s0, (x) => spool(x) * RPS),
      clutch: 1, xray: 1, flows: circuit(t, { amt: 1, speed: 0.5, exh: lerp(0.35, 0.9, prog(t, at(46, 0.5), at(47, 3))) }), heat: lerp(0.3, 0.75, prog(t, at(46, 0.5), at(47, 3))),
      hl: { tubeVx: 0.0 } };
  },
  cam: (t, s0) => camKeys(t, [
    ok(s0, [-12, -7, 22], -0.1, 0.3, 78, 30), ok(at(42, 0.4), [16, -9, 20], 0.35, 0.34, 88, 30),
    ok(at(43, 0.7), [TB.x, TB.y, -3], 0.85, 0.3, 78, 30), ok(at(44, 0.0), [TB.x, TB.y, -3], 1.05, 0.28, 74, 30), ok(at(45, 0.2), [18, 2, 8], 0.72, 0.4, 215, 30, -0.17),
    ok(at(47, 4.2), [18, 2, 8], 0.5, 0.42, 205, 30, -0.17),
  ]),
  over: (t, s0) => {
    tag(t, 'JUSTO DETRÁS DEL COMPRESOR VOLUMÉTRICO', M, 150, s0 + 0.15);
    lines(t, ['En serie,', 'no en paralelo'], M, 240, 82, 76, at(42, 0.0), { maxW: 900, exit: [at(44, -0.3), at(44, 0.1)] });
    tag3(t, [TB.x, TB.y + 7, TB.zc], 150, -150, 'TURBOCOMPRESOR KKK', at(43, 0.6), COLOR.yellow, at(44, 0.2));
    const ca = 1 - ease.inOut(prog(t, at(44, -0.2), at(44, 0.3)));
    if (ca > 0) { ctx.save(); ctx.globalAlpha = ca; chain(t, at(42, 0.2), M, 950, ['FILTRO', 'VOLUMEX', 'TURBO KKK', 'INTERCOOLER', 'MOTOR'], t > at(43, 0.0) ? 2 : 1); ctx.restore(); }
    lines(t, ['Un detalle crítico'], M, 240, 0, 76, at(44, 0.0), { maxW: 900, exit: [at(46, -0.3), at(46, 0.1)] });
    lines(t, ['Precomprime el aire', 'que alimenta al turbo'], M, 240, 82, 76, at(46, 0.0), { maxW: 1000, exit: [at(47, -0.2), at(47, 0.2)] });
    lines(t, ['La turbina', 'arranca antes'], M, 240, 82, 76, at(47, 0.2), { maxW: 1000 });
    const bx = 1180, by = 880;
    const ap = ease.out(prog(t, at(45, 0.0), at(45, 0.6)));
    if (ap > 0) {
      ctx.save(); ctx.globalAlpha = ap * (1 - prog(t, s0 + 999, s0 + 1000));
      panel(bx - 60, by - 420, 600, 520, ap); label(ctx, 'PRESIÓN', bx, by - 360, DIM, ap, { size: 22, spacing: 5, weight: 700 });
      ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - 20, by); ctx.lineTo(bx + 490, by); ctx.stroke();
      ctx.restore();
      stepBars(t, bx, by, [[['ATMÓSFERA'], 0.25, 'rgba(191,217,238,0.9)'], [['TRAS EL', 'VOLUMEX'], 0.5, COLOR.yellow], [['TRAS EL', 'TURBO'], 0.95, COLOR.fire]], [at(45, 0.2), at(46, 0.3), at(47, 2.4)]);
    }
  },
});

// --- Compresión doble y el intercooler. -----------------------------------------------------------------
const sIntercooler = k3D({
  state: (t, s0) => {
    const cutc = ease.inOut(prog(t, at(50, 0.2), at(50, 1.4)));
    return { crank: integ(t, s0, () => 1.3 * RPS), tb: integ(t, s0, () => 5 * RPS),
      clutch: 1, ap: lerp(3, 5, cutc), expo: lerp(0.95, 0.68, cutc), xray: { all: 1 - 0.0 * cutc, icTank: 1 - cutc, icCore: 1 - cutc, icFin: 1 - cutc, stand: 1, tube: 1, hose: lerp(1, 0.5, cutc) }, cut: { ic: lerp(60, 34.1, cutc) }, vis: { covers: true }, flows: circuit(t, { amt: 1, speed: 0.5, exh: 0.85, onlyIntake: false }), heat: 0.75 };
  },
  cam: (t, s0) => camKeys(t, [
    ok(s0, [TB.x + 4, 4, 0], 1.15, 0.22, 88, 30, 0.05), ok(at(48, 4.0), [TB.x + 6, 22, 0], 1.2, 0.32, 104, 30, 0.08),
    ok(at(50, 0.6), [46, 33, 0], 1.5, 0.92, 88, 30, 0.02), ok(at(53, 0.5), [47, 33, 0], 1.5, 1.08, 84, 30, 0.13), ok(at(53, 7.5), [45, 31, 2], 1.25, 0.98, 90, 30, 0.13),
  ]),
  over: (t, s0) => {
    tag(t, 'EL COMPRESOR DEL TURBO', M, 150, s0 + 0.15);
    lines(t, ['Comprime aún más', 'ese flujo'], M, 240, 82, 76, s0 + 0.4, { maxW: 900, exit: [at(49, -0.3), at(49, 0.1)] });
    lines(t, ['Sin detonación'], M, 240, 0, 76, at(49, 0.3), { maxW: 900, exit: [at(51, -0.3), at(51, 0.1)] });
    tag3(t, [44, 35, -12], 130, -170, 'INTERCOOLERS', at(50, 0.3), COLOR.ice, at(51, 0));
    lines(t, ['La temperatura', 'se dispara'], M, 240, 82, 76, at(51, 0.0), { maxW: 900, exit: [at(53, -0.3), at(53, 0.1)], colors: [COLOR.paper, COLOR.fire] });
    lines(t, ['Más densidad,', 'más margen térmico'], M, 240, 82, 76, at(53, 0.2), { maxW: 900, colors: [COLOR.paper, COLOR.ice] });
    // Temperatura del aire por etapas (cualitativa).
    const ap = ease.out(prog(t, at(51, 0.0), at(51, 0.6)));
    if (ap > 0) {
      const bx = M, by = 930;
      panel(bx - 50, by - 400, 800, 500, ap); label(ctx, 'TEMPERATURA DEL AIRE', bx, by - 340, DIM, ap, { size: 22, spacing: 5, weight: 700 });
      ctx.save(); ctx.globalAlpha = ap; ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(bx - 20, by); ctx.lineTo(bx + 690, by); ctx.stroke(); ctx.restore();
      stepBars(t, bx, by, [[['AIRE'], 0.2, 'rgba(191,217,238,0.9)'], [['UNA', 'COMPRESIÓN'], 0.55, COLOR.yellow], [['DOS', 'COMPRESIONES'], 0.95, COLOR.fire], [['TRAS EL', 'INTERCOOLER'], 0.3, COLOR.ice]], [at(51, 0.2), at(51, 0.6), at(52, 0.3), at(53, 1.2)]);
    }
  },
});

// --- Escape: colectores ajustados, caracola de turbina, zona alta del cuentavueltas. -----------------------
const sExhaust = k3D({
  state: (t, s0) => ({ crank: integ(t, s0, () => 1.6 * RPS), tb: integ(t, s0, (x) => lerp(4, 8, prog(x, at(55, 4), at(55, 9))) * RPS),
    clutch: 1, ap: 6, xray: { all: 0, tubeEx: 1 - 0.0 * t }, cut: { tb: lerp(60, TB.x, ease.inOut(prog(t, at(55, 2.8), at(55, 4.0)))) }, vis: { standTop: false, hide: t > at(55, 2.2) ? ['cout', 'tin', 'icout'] : [] }, flows: { ...Object.fromEntries([0, 1, 2, 3].map((i) => ['ex' + i, [t * 0.7 + i * 0.17, 1]])), tbin: [t * 0.66, 1], tbspin: [t * 1.1, 1], down: [t * 0.6, 1] }, heat: lerp(0.7, 1, prog(t, at(55, 4), at(55, 9))), flash: 0 }),
  cam: (t, s0) => camKeys(t, [
    ok(s0, [6, 4, -18], 2.75, 0.3, 125, 30), ok(at(55, 2.4), [26, 3, -20], 2.3, 0.36, 100, 30),
    ok(at(55, 4.6), [TB.x, TB.y, -7], 1.62, 0.16, 66, 30, 0.12), ok(at(55, 7.0), [TB.x, TB.y, -7], 1.52, 0.14, 74, 30, 0.2), ok(at(55, 10.8), [TB.x, TB.y, -7], 1.4, 0.12, 72, 30, 0.24),
  ]),
  over: (t, s0) => {
    tag(t, 'A SU VEZ', M, 150, s0 + 0.15, COLOR.fire);
    lines(t, ['El circuito de escape'], M, 240, 0, 76, s0 + 0.4, { maxW: 1000, exit: [at(55, 4.2), at(55, 4.6)] });
    tag3(t, [0, 5, -25], 130, 200, 'COLECTORES DE ESCAPE', at(55, 0.8), COLOR.fire, at(55, 4.0));
    tag3(t, [TB.x, TB.y + 7, TB.zt], 190, -170, 'CARACOLA DE TURBINA', at(55, 4.6), COLOR.fire);
    lines(t, ['Soplado en la zona alta', 'del cuentavueltas'], M, 240, 82, 76, at(55, 7.0), { maxW: 1000 });
    const ap = ease.out(prog(t, at(55, 7.2), at(55, 7.8)));
    if (ap > 0) arcGauge(t, 290, 850, 150, lerp(5, 8.6, ease.inOut(prog(t, at(55, 7.4), at(55, 10)))), 9, ap, 9, COLOR.fire);
  },
});

// --- La doble sobrealimentación presentada entera. --------------------------------------------------------
const sTwin = k3D({
  state: (t, s0) => ({ crank: integ(t, s0, () => 1.2 * RPS), tb: integ(t, s0, () => 4 * RPS),
    clutch: 1, ap: 3, xray: ease.inOut(prog(t, at(15, 1.0), at(15, 2.4))), flows: circuit(t, { amt: prog(t, at(15, 1.6), at(15, 2.6)), speed: 0.5, exh: 0.8 }), heat: 0.6,
  }),
  cam: (t, s0, s1) => orbit([8, 3, 6], lerp(0.15, 0.85, ease.inOut(span(t, s0, s1))), lerp(0.22, 0.4, ease.inOut(span(t, s0, s1))), lerp(175, 225, ease.inOut(span(t, s0, s1))), 30, 0.07, 0.05),
  over: (t, s0) => {
    tag(t, 'ARQUITECTURA TWINCHARGER', M, 150, s0 + 0.15);
    lines(t, ['Doble', 'sobrealimentación'], M, 246, 88, 84, s0 + 0.4, { maxW: 1000 });
    if (0) label(ctx, '', M, 340, DIM, prog(t, at(15, 0.6), at(15, 1.2)), { size: 40, spacing: 0, weight: 600 });
    tag3(t, [-20, VX.cy - 3, VX.cz + 4], -90, 230, 'COMPRESOR VOLUMÉTRICO', at(15, 3.0), COLOR.yellow);
    tag3(t, [TB.x, TB.y - 5, TB.zc + 3], 130, 190, 'TURBOCOMPRESOR', at(15, 4.6), COLOR.fire);
    label(ctx, 'EN SERIE SOBRE EL MISMO MOTOR', M, 402, COLOR.paper, prog(t, at(15, 5.6), at(15, 6.2)), { size: 28, spacing: 6, weight: 800 });
  },
});
// ---------------------------------------------------------------------------
// Pilotos, transición y bypass, control de presión, el tramo y el final del Grupo B.

// Ficha de piloto: retrato a un lado y nombre al otro.
const kPilot = (o) => (t, s0, s1) => {
  bg();
  const u = ease.inOut(span(t, s0, s1)), w = o.w ?? 900, x0 = W - w, p = ease.inOutExpo(prog(t, s0 - 0.1, s0 + 0.9));
  ctx.save(); ctx.beginPath(); ctx.rect(lerp(W, x0, p), 0, w + 10, H); ctx.clip();
  photo(o.img, x0, 0, w, H, { zoom: lerp(1.12, 1.03, u), fx: o.fx ?? 0.5, fy: o.fy ?? 0.3 }, { dark: 0.08, vig: 0.35 });
  const g = ctx.createLinearGradient(x0, 0, x0 + 300, 0); g.addColorStop(0, 'rgba(11,12,14,1)'); g.addColorStop(1, 'rgba(11,12,14,0)'); ctx.fillStyle = g; ctx.fillRect(x0 - 1, 0, 302, H);
  ctx.restore();
  tag(t, o.tag, M, 380, s0 + 0.3);
  lines(t, o.title, M, 500, 116, 112, o.tt, { maxW: x0 - M + 120 });
  stripesH(ctx, 500 + (o.title.length - 1) * 116 + 44, 10, prog(t, o.tt + 0.4, o.tt + 1.2), 0, { x0: M, x1: M + 420 });
  (o.notes ?? []).forEach(([s, tn], i) => label(ctx, s, M, 500 + (o.title.length - 1) * 116 + 130 + i * 52, DIM, prog(t, tn, tn + 0.5), { size: 36, spacing: 0, weight: 600 }));
};
const sProto = kPhoto3({ img: 'chasisTaller', tag: 'EN LOS TRAMOS DE PRUEBA', title: ['Los primeros prototipos'], tt: at(56, 0.5), size: 108, dark: 0.45, label: 'Hasta los pilotos más curtidos se quedaron sin palabras', labelT: at(57, 0.6) });
const sAlen = kPilot({ img: 'alen', tag: 'EL VETERANO FINLANDÉS', title: ['Markku', 'Alén'], tt: at(58, 0.0), fx: 0.5, fy: 0.12, w: 860, notes: [['Años defendiendo los colores de Lancia', at(59, 1.6)], ['De los primeros en probar aquella bestia', at(60, 0.2)]] });
const sToivonen = kPilot({ img: 'toivonen', tag: 'QUIEN LO LLEVÓ AL LÍMITE', title: ['Henri', 'Toivonen'], tt: at(65, 0.2), fx: 0.66, fy: 0.4, w: 1120, notes: [['Joven, agresivo', at(66, 0.1)], ['y con una sensibilidad mecánica extraordinaria', at(67, 1.0)]] });
const sCresto = kPhoto3({ img: 's4Asfalto', tag: 'EL ARMA DEFINITIVA DE CESARE FIORIO', title: ['Toivonen y Cresto'], tt: at(68, 0.8), size: 112, fy: 0.55, dark: 0.3 });

// Salida de curva lenta: el Grupo B espera al turbo; el S4 ya se ha ido.
function sCannon(t, s0, s1) {
  bg();
  const P = poly([[640, 1180], [640, 900], ...Array.from({ length: 17 }, (_, i) => { const a = Math.PI + (i / 16) * Math.PI / 2; return [900 + 260 * Math.cos(a), 900 + 260 * Math.sin(a)]; }), [1000, 640], [1990, 640]]);
  const d = ease.inOut(prog(t, s0 + 0.1, s0 + 1.2));
  ctx.save(); ctx.lineJoin = 'round'; ctx.lineCap = 'butt'; ctx.strokeStyle = 'rgba(232,233,230,0.11)'; ctx.lineWidth = 230; trace(ctx, P, d); ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([20, 18]); trace(ctx, P, d); ctx.restore();
  const go = at(62, 3.4), other = (x) => 0.03 + 0.26 * ease.inOut(prog(x, s0 + 0.8, go)) + 0.55 * clamp((x - go - 1.9) / 4.2) ** 2.1, me = (x) => 0.19 + 0.26 * ease.inOut(prog(x, s0 + 0.8, go)) + 0.72 * clamp((x - go) / 4.4) ** 1.7;
  const place = (q, off) => { const [x, y, a] = pointAt(P, q); return [x - Math.sin(a) * off, y + Math.cos(a) * off, a]; };
  const ap = ease.out(prog(t, s0 + 0.6, s0 + 1.2));
  // Otros Grupo B: silueta neutra (no es un modelo concreto).
  { const [x, y, a] = place(other(t), 58); ctx.save(); ctx.globalAlpha = ap; ctx.translate(x, y); ctx.rotate(a); ctx.fillStyle = '#5B5F66'; rr(ctx, -120, -50, 240, 100, 26); ctx.fill(); ctx.fillStyle = '#22252A'; rr(ctx, -52, -42, 104, 84, 18); ctx.fill(); ctx.fillStyle = '#5B5F66'; rr(ctx, -28, -38, 56, 76, 12); ctx.fill(); ctx.restore(); }
  const q = me(t), v = (me(t) - me(t - 0.1)) * 10, [x, y, a] = place(Math.min(q, 1.04), -56);
  ctx.save(); for (let k = 1; k <= 14; k++) { const [tx, ty] = place(Math.max(0, q - k * v * 0.022), -56); ctx.globalAlpha = ap * 0.4 * (1 - k / 15) * clamp(v * 9); ctx.fillStyle = COLOR.yellow; ctx.beginPath(); ctx.arc(tx, ty, 22 * (1 - k / 16), 0, 7); ctx.fill(); } ctx.restore();
  if (q < 1.02) topCar(x, y, a, 0.44, ap, t);
  tag(t, 'A LA SALIDA DE UNA CURVA LENTA', M, 150, s0 + 0.2);
  lines(t, ['Anticipar el golpe del turbo'], M, 246, 0, 76, at(62, 1.4), { maxW: 1200, exit: [at(63, -0.4), at(63, 0)] });
  const w = ease.out(prog(t, go + 0.2, go + 0.7)) * (1 - prog(t, go + 2.4, go + 2.8)), [ox, oy] = place(other(t), 58);
  if (w > 0) { ctx.save(); ctx.globalAlpha = w; label(ctx, 'ESPERANDO AL TURBO', ox + 170, oy + 60, DIM, 1, { size: 26, spacing: 5, weight: 800 }); ctx.restore(); }
}

// Debut mundialista: doblete en Gran Bretaña.
function sRAC(t, s0, s1) {
  photo3D('s4Bosque', t, s0, s1, { yaw: [-0.05, 0.03], zoom: [1.12, 1.04], dark: 0.55, fy: 0.5 });
  scrimTL(0.8);
  tag(t, 'RALLY DE GRAN BRETAÑA · 1985', M, 200, at(70, 0.1));
  lines(t, ['Debut mundialista'], M, 310, 0, 104, s0 + 0.4, { maxW: 1200 });
  [['1', 'Toivonen', at(71, 0.0)], ['2', 'Alén', at(71, 0.9)]].forEach(([n, name, t0], i) => {
    const p = ease.outExpo(prog(t, t0, t0 + 0.8)); if (p <= 0) return;
    const y = 560 + i * 170;
    ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = i ? 'rgba(232,233,230,0.92)' : COLOR.yellow; ctx.fillRect(M, y - 96, 120, 128); ctx.fillStyle = COLOR.ink; ctx.font = FONT.display(900, 104); ctx.textAlign = 'center'; ctx.fillText(n, M + 60, y + 6); ctx.restore();
    lines(t, [name], M + 160, y + 4, 0, 104, t0 + 0.1, { maxW: 900 });
  });
  label(ctx, 'UN DOBLETE HISTÓRICO', M, 890, COLOR.paper, prog(t, at(71, 2.2), at(71, 2.8)), { size: 34, spacing: 8, weight: 800 });
}

// --- La pieza clave: vista general con la derivación. ----------------------------------------------------
const sBypass = k3D({
  state: (t, s0) => ({ crank: integ(t, s0, () => 0.9 * RPS), tb: integ(t, s0, () => 2.5 * RPS), clutch: 1, heat: 0.4, ap: 4, flapGlow: 0.3,
    xray: { all: 0, tubeByp: 1, tubeVx: 1, tube: 1, valveBody: 1, hose: 0.6 }, hl: { tubeByp: ease.inOut(prog(t, at(72, 4.0), at(72, 4.8))) * 1.4 } }),
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [4, 2, 10], 0.75, 0.3, 215, 30), ok(at(72, 4.2), [-4, -8, 26], 0.2, 0.42, 110, 30, 0.08), ok(s1 + 0.4, [-4, -10, 30], -0.05, 0.5, 92, 30, 0.08)]),
  over: (t, s0) => { tag(t, 'UNA OBRA MAESTRA DE INGENIERÍA', M, 150, s0 + 0.2); lines(t, ['El sistema de', 'transición y bypass'], M, 246, 82, 76, at(72, 3.6), { maxW: 1100 }); },
});

// Banda de régimen: una aguja recorre el cuentavueltas con el umbral marcado (sin cifras inventadas).
function revBand(t, v, ap, { th = null, label: lab = 'RÉGIMEN' } = {}) {
  if (ap <= 0) return;
  const x = M, y = 950, w = 760, h = 26;
  ctx.save(); ctx.globalAlpha *= ap;
  ctx.fillStyle = 'rgba(11,12,14,0.7)'; ctx.fillRect(x - 24, y - 66, w + 48, 122);
  label(ctx, lab, x, y - 26, DIM, 1, { size: 22, spacing: 5, weight: 800 });
  for (let i = 0; i < 40; i++) { const u = i / 40, on = u <= v; ctx.fillStyle = on ? (th != null && u > th ? COLOR.fire : COLOR.yellow) : 'rgba(232,233,230,0.16)'; ctx.fillRect(x + u * w, y, w / 40 - 5, h); }
  if (th != null) { ctx.fillStyle = COLOR.paper; ctx.fillRect(x + th * w - 4, y - 14, 3, h + 28); label(ctx, 'UMBRAL', x + th * w, y - 26, COLOR.paper, 1, { size: 22, spacing: 5, weight: 800, align: 'center' }); }
  ctx.restore();
}

// --- Bajas y medias: derivación cerrada, embrague puesto, clapeta abierta. ---------------------------------
const sLow = k3D({
  state: (t, s0) => { const wide = ease.inOut(prog(t, at(74, 5.0), at(74, 6.2)));
    return { crank: integ(t, s0, () => 0.9 * RPS), tb: integ(t, s0, (x) => lerp(1.5, 4, prog(x, at(74, 7), at(74, 11))) * RPS), clutch: ease.inOut(prog(t, at(74, 1.5), at(74, 1.9))), vx: integ(t, s0, (x) => 0.9 * RPS * RATIO * ease.inOut(prog(x, at(74, 1.7), at(74, 2.4)))), coil: 1.1, bypass: 0, check: 0, heat: lerp(0.2, 0.5, wide), ap: lerp(6, 3, wide), flapGlow: 0.5,
      xray: { all: wide, tubeByp: 1, tubeVx: 1, tube: 1, valveBody: 1, hose: 1 }, flows: t > at(74, 2.0) ? circuit(t, { amt: prog(t, at(74, 2.2), at(74, 3.2)), speed: 0.45, exh: 0.4 * wide }) : { filt: [t * 0.3, 0.5] } }; },
  cam: (t, s0) => camKeys(t, [ok(s0, [-3, -14, 37], 0.35, 0.4, 62, 30), ok(at(74, 0.9), [-3, -14.6, 38], 0.15, 0.3, 46, 30), ok(at(74, 1.9), [-32, -2, 27], -1.0, 0.25, 48, 30), ok(at(74, 3.1), [-32, -1.5, 27], -1.2, 0.2, 44, 30), ok(at(74, 4.1), [4, -10, 20], 0.25, 0.45, 50, 30), ok(at(74, 5.0), [4, -10, 20], 0.3, 0.42, 48, 30), ok(at(74, 7.0), [8, 2, 8], 0.55, 0.4, 212, 30, -0.02), ok(at(74, 11.5), [8, 2, 8], 0.72, 0.42, 205, 30, -0.02)]),
  over: (t, s0) => {
    tag(t, 'A BAJAS Y MEDIAS REVOLUCIONES', M, 150, s0 + 0.15);
    lines(t, ['Manda el Volumex,', 'el turbo ayuda'], M, 246, 82, 76, at(74, 7.0), { maxW: 1000 });
    tag3(t, G.in.byp.position, 190, -190, 'VÁLVULA DE DERIVACIÓN, CERRADA', at(74, 0.1), COLOR.yellow, at(74, 1.4));
    tag3(t, [-35, VX.cy + VX.R0 + 1, VX.cz], 170, -190, 'EMBRAGUE ELECTROMAGNÉTICO', at(74, 1.7), COLOR.yellow, at(74, 3.2));
    tag3(t, G.in.chk.position, 180, -200, 'TRAMPILLA DE CONTROL DE FLUJO', at(74, 3.6), COLOR.yellow, at(74, 5.2));
    tag3(t, [-18, VX.cy - 4, VX.cz + 4], -60, 200, 'PROTAGONISTA', at(74, 7.6), COLOR.yellow);
    tag3(t, [TB.x, TB.y - 5, TB.zc + 3], 110, 190, 'APOYO PROGRESIVO', at(74, 9.6), COLOR.fire);
  },
});

// --- El cambio: el escape llega al umbral, se abre el paso directo y el Volumex se detiene. -------------------
const swT = () => at(76, 0.1);
const sSwitch = k3D({
  state: (t, s0) => {
    const rpm = (x) => lerp(0.35, 1, ease.inOut(prog(x, s0 + 0.4, at(76, 1.5)))), b = ease.inOut(prog(t, swT(), swT() + 0.9)), cl = 1 - ease.inOut(prog(t, at(76, 2.2), at(76, 2.7)));
    const rot = (x) => rpm(x) * (1 - ease.out(prog(x, at(76, 2.3), at(76, 4.2))));
    const wide = 1;
    return { crank: integ(t, s0, (x) => 1.7 * RPS * rpm(x)), vx: integ(t, s0, (x) => 1.7 * RPS * RATIO * rot(x)), tb: integ(t, s0, (x) => 7 * RPS * rpm(x) ** 2), clutch: cl, coil: 1.1, bypass: b, check: ease.inOut(prog(t, at(76, 0.7), at(76, 1.3))), heat: lerp(0.3, 1, rpm(t) ** 2), ap: 4, flapGlow: 0.6,
      xray: wide, flows: { ...circuit(t, { mode: 'vx', amt: 1, speed: 0.55, exh: lerp(0.4, 1, rpm(t)) }), ...Object.fromEntries(['vin', 'rotor', 'rotor2', 'vout'].map((k) => [k, [t * 0.5, 1 - b]])), byp: [t * 0.5, b], tin: [t * 0.52, 1, b > 0.5 ? 0x9fc4e4 : null] } };
  },
  cam: (t, s0) => camKeys(t, [ok(s0, [10, 2, 6], 0.75, 0.4, 210, 30), ok(at(75, 4.6), [20, 0, 6], 0.95, 0.34, 170, 30), ok(at(76, 0.0), [-2, -13, 34], 0.25, 0.42, 82, 30, 0.06), ok(at(76, 1.6), [-2, -13, 34], 0.1, 0.4, 76, 30, 0.06), ok(at(76, 2.7), [-28, -3, 27], -0.85, 0.28, 66, 30, 0.06), ok(at(76, 5.2), [-28, -3, 27], -1.05, 0.24, 62, 30, 0.06)]),
  over: (t, s0) => {
    tag(t, 'A MEDIDA QUE SUBEN LAS REVOLUCIONES', M, 150, s0 + 0.15);
    lines(t, ['El turbo se basta solo'], M, 246, 0, 76, at(75, 3.6), { maxW: 1100, exit: [at(76, -0.3), at(76, 0.05)] });
    lines(t, ['Paso directo'], M, 246, 0, 76, at(76, 0.1), { maxW: 1100, exit: [at(76, 2.0), at(76, 2.3)] });
    lines(t, ['Volumex desacoplado'], M, 246, 0, 76, at(76, 2.4), { maxW: 1100 });
    tag3(t, G.in.byp.position, 210, -210, 'DERIVACIÓN ABIERTA', at(76, 0.4), COLOR.ice, at(76, 2.1));
    tag3(t, [-35.5, VX.cy + VX.R0, VX.cz], -80, -210, 'EMBRAGUE SUELTO', at(76, 2.7), COLOR.yellow);
    tag3(t, [-14, VX.cy, VX.cz + 5], 170, 170, 'ROTORES PARADOS', at(76, 3.7), COLOR.paper);
    revBand(t, lerp(0.3, 0.86, ease.inOut(prog(t, s0 + 0.4, at(76, 1.5)))), ease.out(prog(t, s0 + 0.4, s0 + 1)), { th: 0.68 });
  },
});

// --- Por qué desacoplarlo: potencia absorbida y aire caliente. --------------------------------------------------
const sDrain = kSplit3({
  tag: 'DESACOPLARLO NO ES UN CAPRICHO', title: ['Absorbe potencia', 'del cigüeñal'], tt: at(78, 0.4), yl: 'LO QUE CUESTA MOVERLO',
  state: (t, s0) => ({ crank: integ(t, s0, (x) => lerp(0.8, 2.4, ease.inOut(prog(x, at(78, 1), at(80, 1)))) * RPS), clutch: 1, coil: 0.8, floor: false, vis: { tb: false, pipes: false, stand: false, cables: false }, hl: { belt: 0.8 * ease.out(prog(t, at(78, 1.0), at(78, 1.8))) }, cut: { vx: VX.x0 + 2.2 }, ap: 4 }),
  cam: (t, s0, s1) => orbit([-33, -6, 14], lerp(-1.5, -1.2, ease.inOut(span(t, s0, s1))), 0.14, 172, 28, -0.2, 0.235),
  chart: (t, s0, s1, x, y, w, h) => {
    curve(x, y, w, h, (u) => 0.08 + 0.8 * u ** 2.3, ease.inOut(prog(t, at(78, 0.6), at(79, 0.6))), COLOR.yellow);
    curve(x, y, w, h, (u) => 0.16 + 0.76 * u ** 3.2, ease.inOut(prog(t, at(80, -0.4), at(80, 1.6))), COLOR.red);
    label(ctx, 'POTENCIA ABSORBIDA', x + 24, y - h + 40, COLOR.yellow, prog(t, at(78, 1.4), at(78, 1.9)), { size: 24, spacing: 5, weight: 800 });
    label(ctx, 'TEMPERATURA DEL AIRE', x + 24, y - h + 80, COLOR.red, prog(t, at(80, 0.2), at(80, 0.7)), { size: 24, spacing: 5, weight: 800 });
  },
});

// --- Sin él: par útil recuperado y sin tapón en la admisión. --------------------------------------------------------
const sPlug = k3D({
  state: (t, s0) => { const block = ease.inOut(prog(t, at(82, 2.4), at(82, 3.0)));
    return { crank: integ(t, s0, () => 1.8 * RPS), vx: 0.6, clutch: 0, tb: integ(t, s0, () => 8 * RPS), bypass: 1, check: 1, heat: 0.9, ap: 3, flapGlow: 0.5, xray: 1, flows: { ...circuit(t, { mode: 'byp', speed: 0.6 }), vin: [0.3, 0.55 * block, 0xd7262d] }, hl: {} }; },
  cam: (t, s0) => camKeys(t, [ok(s0, [14, 2, 6], 0.7, 0.38, 200, 30), ok(at(82, 1.6), [10, 0, 10], 0.5, 0.42, 180, 30), ok(at(82, 3.4), [-14, -7, 32], 0.0, 0.5, 92, 30, 0.08), ok(at(82, 5.8), [-14, -7, 32], -0.15, 0.48, 86, 30, 0.08)]),
  over: (t, s0) => {
    tag(t, 'CUANDO EL TURBO TOMA EL MANDO', M, 150, s0 + 0.15);
    lines(t, ['El motor recupera', 'par útil'], M, 246, 82, 76, at(82, 0.0), { maxW: 1000, exit: [at(82, 2.2), at(82, 2.5)] });
    lines(t, ['Sin tapón en', 'la admisión'], M, 246, 82, 76, at(82, 2.6), { maxW: 1000 });
    tag3(t, [-16.5, VX.cy, VX.cz + 6], -40, -230, 'VOLUMEX PARADO', at(82, 2.9), COLOR.red);
    tag3(t, G.in.byp.position, 170, 170, 'EL AIRE PASA POR AQUÍ', at(82, 3.6), COLOR.ice);
  },
});

// --- Antirretorno: la onda de presión choca contra la clapeta. ------------------------------------------------------
const sCheck = k3D({
  state: (t, s0) => {
    const T1 = at(84, 1.8), waves = [T1 + 1.2, T1 + 3.1, T1 + 5.0, T1 + 6.9]; let ring = null, hit = 0;
    for (const w of waves) { if (t >= w && t < w + 0.62) ring = ['vout', lerp(1, 0.70, ease.inOut((t - w) / 0.62)), 1]; hit = Math.max(hit, t > w + 0.55 ? Math.exp(-(t - w - 0.55) * 5) : 0); }
    const shut = ease.inExpo(prog(t, T1 + 0.4, T1 + 0.75)), open = 1 - shut;
    return { crank: integ(t, s0, () => 1.8 * RPS), vx: integ(t, s0, (x) => 2.4 * RPS * (1 - prog(x, s0, T1 + 0.6))), clutch: 0, tb: integ(t, s0, () => 7 * RPS), bypass: 1, check: shut - 0.02 * hit, heat: 0.8, ap: 7, flapGlow: 0.35 + 2.0 * hit, ring, vis: { covers: true },
      xray: { all: 0, tubeVx: 1, valveBody: 1, tubeByp: 1, tube: 1, hose: 1 }, flows: { vout: [t * 0.45, open], byp: [t * 0.5, 0.8], tin: [t * 0.5, 0.8, 0x9fc4e4] } };
  },
  cam: (t, s0) => camKeys(t, [ok(s0, [2, -9, 22], 0.55, 0.42, 88, 30, 0.06), ok(at(84, 1.8), [3.5, -10, 20], 0.18, 0.3, 44, 30, 0.1), ok(at(84, 10.4), [4.5, -10, 20], -0.12, 0.26, 40, 30, 0.1)]),
  over: (t, s0) => {
    tag(t, 'LA TRANSICIÓN EXIGE', M, 150, s0 + 0.15);
    lines(t, ['Válvulas de retención', 'muy rápidas'], M, 246, 82, 76, at(84, 0.4), { maxW: 1000, exit: [at(84, 5.6), at(84, 6.0)] });
    lines(t, ['Sin golpes', 'de ariete'], M, 246, 82, 76, at(84, 6.6), { maxW: 1000 });
    tag3(t, G.in.chk.position, -160, 240, 'ANTIRRETORNO', at(84, 1.9), COLOR.yellow);
    tag3(t, PIPES.vout.curve.getPointAt(0.95), 120, -200, 'PRESIÓN DEL TURBO', at(84, 3.2), COLOR.red);
  },
});

// --- Wastegate y válvula de alivio. ------------------------------------------------------------------------------
const sGate = k3D({
  state: (t, s0) => { const o = 0.5 - 0.5 * Math.cos(clamp((t - at(85, 2.0)) / 1.6, 0, 1.0) * Math.PI);
    return { crank: integ(t, s0, () => 1.8 * RPS), vx: 0, clutch: 0, tb: integ(t, s0, () => 7 * RPS), bypass: 1, check: 1, wg: o, heat: 1, ap: 6, flapGlow: 0.4, xray: { all: 0, wgBody: 1, valveBody: 1, tubeEx: 1 }, flows: { ex0: [t * 0.6, 1], ex1: [t * 0.6 + 0.2, 1], ex2: [t * 0.6 + 0.4, 1], ex3: [t * 0.6 + 0.6, 1], tbin: [t * 0.6, 1], down: [t * 0.6, 1], wg: [t * 0.55, o] } }; },
  cam: (t, s0) => camKeys(t, [ok(s0, [30, 6, -24], 2.55, 0.3, 92, 30, 0.06), ok(at(85, 2.4), [32, 11, -31], 2.85, 0.16, 52, 30, 0.08), ok(at(85, 3.9), [32, 11, -31], 3.0, 0.14, 50, 30, 0.08), ok(at(85, 5.4), [42, 20, 24], 6.75, 0.3, 58, 30, 0.08), ok(at(86, 0.6), [42, 20, 24], 6.85, 0.28, 54, 30, 0.08)]),
  over: (t, s0) => {
    tag(t, 'LA REGULACIÓN FINAL DE LA PRESIÓN', M, 150, s0 + 0.15);
    lines(t, ['Válvula de descarga'], M, 246, 0, 76, at(85, 1.6), { maxW: 1000, exit: [at(85, 4.0), at(85, 4.3)] });
    lines(t, ['Válvula de alivio'], M, 246, 0, 76, at(85, 4.5), { maxW: 1000 });
    tag3(t, [31, 9.4, -32], -150, 190, 'WASTEGATE', at(85, 2.6), COLOR.fire, at(85, 4.0));
    tag3(t, G.in.rel.position.clone().add(V3(0, 5, 2)), 170, -120, 'ALIVIO', at(85, 5.0), COLOR.yellow);
  },
});

// Picos de presión: abrir tarde castiga; abrir pronto pierde empuje.
function sPeaks(t, s0, s1) {
  studio(); G.off = null;
  const late = t < at(91, -0.1);
  const hit = late ? ease.out(prog(t, at(89, 0.0), at(89, 0.5))) : 0;
  rig({ crank: integ(t, s0, () => 1.2 * RPS), cut: { eng: 0 }, flash: 1, floor: false, ap: 3, vis: { covers: false, vx: false, tb: false, pipes: false, stand: false }, hl: { gasket: hit * 3, piston: hit * 0.5 * (1 + Math.sin(t * 7)) * prog(t, at(90, 0), at(90, 0.3)), steel: 0 } });
  orbit([0, 1, 0], lerp(0.5, 0.25, ease.inOut(span(t, s0, s1))), 0.2, 172, 28, -0.24, 0.15);
  draw3D(); vignette(ctx, 0, 0, W, H, 0.4); scrimTL(0.75);
  const x = 1120, y = 800, w = 640, h = 430;
  axes(t, x, y, w, h, ease.out(prog(t, s0 + 0.3, s0 + 0.9)), 'TIEMPO', 'PRESIÓN DE SOPLADO');
  curve(x, y, w, h, () => 0.6, ease.inOut(prog(t, s0 + 0.6, at(87, 1.0))), 'rgba(232,233,230,0.55)', 3, [12, 12]);
  label(ctx, 'OBJETIVO', x + w, y - h * 0.6 - 18, DIM, prog(t, at(87, 0.6), at(87, 1.1)), { size: 22, spacing: 5, weight: 800, align: 'right' });
  const base = (u) => 0.6 * (1 - Math.exp(-u * 9)), fl = (u) => base(u) + 0.36 * Math.exp(-(((u - 0.42) / 0.09) ** 2)), fe = (u) => base(u) - 0.3 * ease.inOut(clamp((u - 0.34) / 0.2)) * (1 - 0.25 * clamp((u - 0.7) / 0.3));
  if (late) curve(x, y, w, h, fl, ease.inOut(prog(t, at(88, 0.0), at(89, 0.6))), COLOR.red); else { curve(x, y, w, h, fl, 1, 'rgba(215,38,45,0.25)', 4); curve(x, y, w, h, fe, ease.inOut(prog(t, at(91, 0.1), at(92, 1.0))), COLOR.ice); }
  tag(t, 'EL CONTROL ES DELICADO', M, 150, s0 + 0.15);
  lines(t, ['Si abre tarde'], M, 246, 0, 84, at(88, 0.0), { maxW: 900, exit: [at(91, -0.3), at(91, 0)] });
  lines(t, ['Si abre pronto'], M, 246, 0, 84, at(91, 0.05), { maxW: 900 });
  if (late) [['Juntas', at(89, 0.7)], ['Pistones', at(90, 0.0)], ['Bielas', at(90, 0.8)]].forEach(([s, t0], i) => label(ctx, s, M + i * 250, 330, COLOR.red, prog(t, t0, t0 + 0.4), { size: 44, spacing: 0, weight: 800 }));
  label(ctx, 'Se pierde empuje', M, 330, COLOR.ice, prog(t, at(92, 0.0), at(92, 0.5)), { size: 44, spacing: 0, weight: 800 });
}

// Lo que vigilaban los mecánicos.
function sMechanics(t, s0, s1) {
  const sw = at(97, -0.15), heat = t >= sw;
  if (!heat) photo3D('asistencia', t, s0, sw, { yaw: [-0.05, 0.03], zoom: [1.12, 1.04], dark: 0.5 }); else photo3D('vanoDetalle', t, sw, s1, { yaw: [0.04, -0.03], zoom: [1.18, 1.06], dark: 0.4, fy: 0.5 });
  scrimB(620, 0.86);
  tag(t, heat ? 'BAJO EL CAPÓ DEL DELTA S4' : 'EN LA PRÁCTICA', M, heat ? 760 : 520, heat ? sw + 0.2 : s0 + 0.2);
  if (!heat) [['Manguitos', at(94, 1.4)], ['Abrazaderas', at(95, 0)], ['Juntas', at(96, 0)], ['Tolerancias térmicas', at(96, 0.6)]].forEach(([s, t0], i) => { lines(t, [s], M, 640 + i * 104, 0, 92, t0, { maxW: 1200, color: i === 3 ? COLOR.yellow : COLOR.paper }); });
  else lines(t, ['El calor ponía a prueba', 'cada componente'], M, 870, 104, 98, at(97, 1.6), { colors: [COLOR.fire, COLOR.paper] });
}

// Tres zonas del cuentavueltas, sobre la cámara de a bordo.
function sZones(t, s0, s1) {
  bg();
  drawSeg('onboard2', ((t - s0) * 1.0) % 10, { zoom: lerp(1.06, 1.14, span(t, s0, s1)), fy: 0.45, dark: 0.62 });
  const cx = 1330, cy = 640, R = 330, A0 = Math.PI * 0.80, A1 = Math.PI * 2.20;
  const v = ease.inOut(prog(t, at(101, 0.0), at(101, 1.2))) * 0.24 + ease.inOut(prog(t, at(102, 0.0), at(103, 1.0))) * 0.3 + ease.inOut(prog(t, at(105, 0.1), at(106, 1.6))) * 0.36 + 0.06 + 0.006 * Math.sin(t * 19) + 0.004 * Math.sin(t * 31);
  const Z = [[0, 0.38, COLOR.yellow, at(100, 0)], [0.38, 0.66, COLOR.paper, at(102, 0)], [0.66, 1, COLOR.fire, at(105, 0)]];
  const cur = t < at(102, -0.1) ? 0 : t < at(105, -0.1) ? 1 : 2, ap = ease.out(prog(t, s0 + 0.4, s0 + 1.1));
  ctx.save(); ctx.globalAlpha = ap; ctx.lineCap = 'butt';
  Z.forEach(([a, b, col, t0], i) => { const on = i === cur && t > t0 ? 1 : 0; ctx.strokeStyle = col; ctx.globalAlpha = ap * (on ? 1 : 0.28); ctx.lineWidth = on ? 44 : 26; ctx.beginPath(); ctx.arc(cx, cy, R, lerp(A0, A1, a) + 0.012, lerp(A0, A1, b) - 0.012); ctx.stroke(); });
  ctx.globalAlpha = ap; ctx.strokeStyle = 'rgba(232,233,230,0.7)'; ctx.lineWidth = 3;
  for (let i = 0; i <= 18; i++) { const a = lerp(A0, A1, i / 18), l = i % 2 ? 16 : 30; ctx.beginPath(); ctx.moveTo(cx + (R - 40) * Math.cos(a), cy + (R - 40) * Math.sin(a)); ctx.lineTo(cx + (R - 40 - l) * Math.cos(a), cy + (R - 40 - l) * Math.sin(a)); ctx.stroke(); }
  const an = lerp(A0, A1, clamp(v)); ctx.strokeStyle = COLOR.red; ctx.lineWidth = 9; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(cx - 46 * Math.cos(an), cy - 46 * Math.sin(an)); ctx.lineTo(cx + (R - 34) * Math.cos(an), cy + (R - 34) * Math.sin(an)); ctx.stroke(); ctx.fillStyle = COLOR.paper; ctx.beginPath(); ctx.arc(cx, cy, 20, 0, 7); ctx.fill(); ctx.restore();
  label(ctx, ['VOLUMEX', 'TRANSICIÓN', 'TURBO KKK'][cur], cx, cy + 210, Z[cur][2], prog(t, Z[cur][3], Z[cur][3] + 0.5), { size: 40, spacing: 8, weight: 900, align: 'center' });
  tag(t, 'EL COMPORTAMIENTO DEL COCHE', M, 330, s0 + 0.3);
  lines(t, ['Esa dualidad'], M, 440, 0, 100, at(99, 0.6), { maxW: 700, exit: [at(100, -0.3), at(100, 0)] });
  const block = (h, l1, l2, a, b) => { lines(t, [h], M, 440, 0, 104, a, { maxW: 760, exit: b ? [b - 0.35, b - 0.05] : null }); [l1, l2].forEach((s, i) => { ctx.save(); if (b) ctx.globalAlpha = 1 - prog(t, b - 0.35, b - 0.05); label(ctx, s, M, 540 + i * 58, DIM, prog(t, a + 0.7 + i * 0.2, a + 1.2 + i * 0.2), { size: 42, spacing: 0, weight: 600 }); ctx.restore(); }); };
  block('Abajo', 'Empuje inmediato', 'en las curvas lentas', at(100, 0), at(102, 0));
  block('Zona media', 'Manos firmes y sensibilidad', 'en el pedal derecho', at(102, 0), at(105, 0));
  block('Arriba', 'Otra dimensión', 'de aceleración', at(105, 0), null);
}
const sBiasion = kPilot({ img: 'biasion', tag: 'UN JOVEN ITALIANO', title: ['Miki', 'Biasion'], tt: at(110, 0.0), fx: 0.2, fy: 0.4, w: 1080, notes: [['Primero, en la estructura privada Jolly Club', at(111, 1.6)], ['Luego, en el equipo oficial', at(111, 4.4)]] });
const sArgentina = kPhoto3({ img: 's4Tierra', tag: 'ARGENTINA · 1986', title: ['Primera victoria', 'mundialista'], tt: at(112, 0.5), size: 108, fy: 0.5, dark: 0.3 });

// Soltar el acelerador a mitad de la transición: el coche se descoloca.
function sEdge(t, s0, s1) {
  bg();
  const P = poly(catmull([[-120, 900], [300, 860], [700, 700], [1100, 620], [1500, 640], [2060, 800]], false, 14));
  const slip = ease.inOut(prog(t, at(116, 0.6), at(116, 1.3))), q = lerp(0.02, 0.62, ease.out(prog(t, s0 + 0.2, at(116, 0.4)))) + 0.10 * prog(t, at(116, 0.4), at(116, 2.9));
  ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.11)'; ctx.lineWidth = 230; trace(ctx, P, 1); ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.setLineDash([20, 18]); trace(ctx, P, 1); ctx.restore();
  const [x, y, a] = pointAt(P, q), dy = slip * 66, rot = a - slip * 0.62 + Math.sin(t * 9) * 0.02 * slip;
  if (slip > 0) { ctx.save(); ctx.strokeStyle = 'rgba(215,38,45,0.7)'; ctx.lineWidth = 9; for (const o of [-26, 26]) { ctx.beginPath(); for (let i = 0; i <= 24; i++) { const u = lerp(0.60, q, i / 24), [px, py] = pointAt(P, u), k = clamp((u - 0.60) / Math.max(0.001, q - 0.60)); const yy = py + o + dy * k ** 1.6; i ? ctx.lineTo(px, yy) : ctx.moveTo(px, yy); } ctx.stroke(); } ctx.restore(); }
  topCar(x, y + dy, rot, 0.6, 1, t);
  tag(t, 'BIASION Y ALÉN COINCIDÍAN', M, 150, s0 + 0.2);
  lines(t, ['No perdonaba', 'una distracción'], M, 250, 92, 86, at(114, 0.2), { maxW: 1100, exit: [at(115, 2.4), at(115, 2.8)] });
  lines(t, ['Soltar el acelerador', 'en plena transición'], M, 250, 92, 86, at(115, 3.0), { maxW: 1200, exit: [at(116, 0.2), at(116, 0.5)] });
  lines(t, ['Cuestión de milésimas'], M, 250, 0, 86, at(116, 1.4), { maxW: 1200, color: COLOR.red });
}
const sLimit = kPhoto3({ img: 's4Salto', tag: 'MÁS RÁPIDO QUE EL OJO HUMANO', title: ['El detonante del final', 'del Grupo B'], tt: at(117, 4.4), size: 104, dark: 0.5, gray: true, zoom: [1.05, 1.14] });

// Córcega: solo los nombres.
function sCorsica(t, s0, s1) {
  ctx.fillStyle = '#060708'; ctx.fillRect(-10, -10, W + 20, H + 20);
  const o = 1 - ease.inOut(prog(t, s1 - 0.7, s1));
  ctx.save(); ctx.globalAlpha = o;
  label(ctx, 'RALLY DE CÓRCEGA · MAYO DE 1986', W / 2, 390, DIM, prog(t, at(118, 0.3), at(118, 1.5)), { size: 28, spacing: 9, weight: 600, align: 'center' });
  for (const [s, y, t0] of [['Henri Toivonen', 540, at(120, 0.0)], ['Sergio Cresto', 660, at(120, 1.0)]]) { ctx.save(); ctx.globalAlpha = o * ease.inOut(prog(t, t0, t0 + 1.2)); ctx.fillStyle = COLOR.paper; ctx.font = FONT.display(500, 92); ctx.textAlign = 'center'; ctx.fillText(s, W / 2, y); ctx.restore(); }
  ctx.restore();
}
const sBan = kType({ tag: 'HORAS DESPUÉS, LA FIA ANUNCIÓ', tagT: at(121, 0.2), title: ['La prohibición definitiva', 'del Grupo B'], tt: at(122, 1.0), size: 128, label: 'Al término de aquella temporada', labelT: at(122, 3.2), stripes: true });
function sDuel(t, s0, s1) {
  photo3D('s4Gravilla', t, s0, s1, { yaw: [-0.05, 0.04], zoom: [1.14, 1.04], dark: 0.12 }); scrimB(620, 0.9);
  tag(t, 'HASTA EL ÚLTIMO RALLY', M, 700, s0 + 0.2);
  const ex = [at(125, -0.4), at(125, 0)];
  lines(t, ['Alén contra Kankkunen'], M, 820, 0, 104, at(124, 0.4), { maxW: 1500, exit: ex });
  ctx.save(); ctx.globalAlpha = 1 - prog(t, ...ex); label(ctx, 'Con un giro de guion en los despachos', M, 900, DIM, prog(t, at(124, 5.0), at(124, 5.5)), { size: 42, spacing: 0, weight: 600 }); ctx.restore();
  lines(t, ['Capaz de ganar', 'en cualquier superficie'], M, 820, 108, 104, at(127, 0.0), { maxW: 1500 });
}

// --- Talón de Aquiles: el conjunto se despieza. -------------------------------------------------------------------
const sExplode = k3D({
  state: (t, s0) => { const e = ease.inOut(prog(t, at(128, 1.0), at(129, 1.6))) * (1 - ease.inOut(prog(t, at(132, 3.4), at(133, 0.2)))), leak = ease.inOut(prog(t, at(131, 0.9), at(131, 1.5)));
    return { crank: integ(t, s0, () => 0.5 * RPS), tb: integ(t, s0, () => 1.2 * RPS), explode: e * 1.15, clutch: 1, heat: 0.25, ap: 2, vis: { stand: false }, hl: { hose: leak * (1.4 + 0.8 * Math.sin(t * 5)) * (1 - prog(t, at(132, 0), at(132, 0.6))) } }; },
  cam: (t, s0, s1) => orbit([8, 6, 4], lerp(0.95, 0.25, ease.inOut(span(t, s0, s1))), lerp(0.3, 0.42, ease.inOut(span(t, s0, s1))), lerp(225, 330, ease.inOut(prog(t, at(128, 1), at(129, 1.6)))) - 70 * ease.inOut(prog(t, at(132, 3.2), at(133, 0.4))), 30),
  over: (t, s0) => {
    tag(t, 'SU TALÓN DE AQUILES', M, 150, s0 + 0.2);
    lines(t, ['La complejidad'], M, 246, 0, 84, s0 + 0.5, { maxW: 900 });
    panel(M - 34, 676, 500, 292, prog(t, at(129, 0), at(129, 0.5)));
    [['Más piezas móviles', at(129, 0.1)], ['Más acoplamientos', at(130, 0.0)], ['Más tuberías', at(131, 0.0)], ['Más puntos de fuga', at(131, 1.0)]].forEach(([s, t0], i) => { const p = prog(t, t0, t0 + 0.4); label(ctx, s, M + 28, 740 + i * 62, i === 3 ? COLOR.yellow : COLOR.paper, p, { size: 42, spacing: 0, weight: 700 }); ctx.save(); ctx.globalAlpha = p; ctx.fillStyle = COLOR.yellow; ctx.fillRect(M, 712 + i * 62, 6, 36); ctx.restore(); });
    label(ctx, 'MAYOR MASA Y VOLUMEN', W - M, 960, COLOR.paper, prog(t, at(131, 2.6), at(131, 3.1)), { size: 30, spacing: 7, weight: 800, align: 'right' });
  },
});
// --- Cierre técnico: todo en marcha. -----------------------------------------------------------------------------
const sFinal = k3D({
  state: (t, s0) => ({ crank: integ(t, s0, () => 1.5 * RPS), tb: integ(t, s0, () => 6 * RPS), clutch: 1, heat: 0.85, ap: 3, xray: ease.inOut(prog(t, at(134, 0.2), at(134, 1.8))), flows: circuit(t, { amt: prog(t, at(134, 0.8), at(134, 2.0)), speed: 0.55 }) }),
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [8, 4, 4], 0.25, 0.42, 260, 30), ok(at(135, 0), [-6, 0, 16], -0.1, 0.36, 165, 30), ok(at(136, 2.6), [30, 0, 0], 0.9, 0.36, 165, 30), ok(s1 + 0.4, [8, 4, 4], 1.15, 0.34, 235, 30)]),
  over: (t, s0) => {
    tag(t, 'EL TWINCHARGER DEMOSTRÓ', M, 150, at(134, 0.2));
    lines(t, ['La ingeniería puede', 'resolver el retardo'], M, 246, 82, 76, at(136, 0.0), { maxW: 1000 });
    tag3(t, [-18, VX.cy - 4, VX.cz + 4], -60, 200, 'MECÁNICA DIRECTA', at(136, 3.0), COLOR.yellow);
    tag3(t, [TB.x, TB.y - 5, TB.zt], 110, 190, 'ENERGÍA DE ESCAPE', at(136, 4.3), COLOR.fire);
  },
});

function sChannel(t, s0, s1) {
  bg();
  const lg = A.logo, a = ease.out(prog(t, at(139, -0.6), at(139, 0.1))), w = 520, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a; zoomAbout(lerp(1.04, 1.0, ease.outExpo(prog(t, at(139, -0.6), at(139, 2))))); ctx.drawImage(lg, W / 2 - w / 2, 330 - h / 2, w, h); ctx.restore();
  pill(t, 'Suscríbete', W / 2, 600, at(139, 0.0), { press: at(139, 0.55), size: 38 });
  revealText(ctx, '¿Qué otro sistema de competición quieres ver', W / 2, 760, FONT.display(700, 52), COLOR.paper, prog(t, at(140, 1.4), at(140, 2.1)), { align: 'center', stagger: 0.01 });
  revealText(ctx, 'desmontado pieza a pieza?', W / 2, 830, FONT.display(700, 52), COLOR.paper, prog(t, at(140, 3.4), at(140, 4.1)), { align: 'center', stagger: 0.01 });
  label(ctx, 'Nos vemos en el próximo tramo', W / 2, 930, DIM, prog(t, at(141, 0), at(141, 0.6)), { size: 30, spacing: 2, weight: 600, align: 'center' });
}
// ---------------------------------------------------------------------------
// Montaje: [inicio, escena, transición de entrada]. Cada plano entra con la frase que lo motiva.
const SHOTS = [
  [0, sIdent],
  [brk(2), kClip({ seg: 'horquilla' }), 'dissolve'],
  [brk(2) + 5.3, kClip({ seg: 'pueblo' })],
  [cut(2), sCar, 'dissolve'],
  [cut(4), kPhoto3({ img: 'montecarlo', tag: 'PARA SOBREVIVIR EN EL GRUPO B', title: ['La era más salvaje', 'del automovilismo'], tt: at(5, 0.4), size: 108, fy: 0.5, dark: 0.3 }), 'whip'],
  [cut(6), sDisplacement, 'wipe'],
  [at(6, 7.3), sHairpin, 'slices'],
  [cut(9), sLag, 'cube'],
  [cut(11), sRootsLag, 'cube'],
  [cut(13), kPhoto3({ img: 'turin', tag: 'LA SOLUCIÓN DE TURÍN', title: ['No renunciar', 'a ninguno'], tt: at(13, 1.1), size: 116, fy: 0.3, dark: 0.35 }), 'whip'],
  [cut(14), sXray, 'dissolve'],
  [cut(15), sTwin, 'fly'],
  [cut(16), sNames, 'wipe'],
  [cut(21), sRivals, 'cube'],
  [cut(24), sOrder, 'whip'],
  [cut(26), sLombardi, 'slices'],
  [cut(28), sBeyond, 'wipe'],
  [brk(30), kClip({ seg: 'aldea' }), 'dissolve'],
  [cut(30), sBlock, 'dissolve'],
  [cut(33), sCircuit, 'dissolve'],
  [cut(35), sVolumex, 'dissolve'],
  [cut(39), sIdle, 'dissolve'],
  [cut(41), sSeries, 'dissolve'],
  [cut(48), sIntercooler, 'dissolve'],
  [cut(54), sExhaust, 'dissolve'],
  [brk(56), kClip({ seg: 'campo' }), 'dissolve'],
  [cut(56), sProto, 'dissolve'],
  [cut(58), sAlen, 'wipe'],
  [cut(61), sCannon, 'slices'],
  [cut(63), kClip({ seg: 'pasada', from: 1.3 }), 'whip'],
  [cut(63) + 2.05, kClip({ seg: 'pradera', tag: 'EL DELTA S4 SALÍA', title: ['Como disparado', 'desde un cañón'], tt: at(63, 2.3), size: 108 })],
  [cut(64), sToivonen, 'wipe'],
  [cut(68), sCresto, 'whip'],
  [cut(69), sRAC, 'cube'],
  [cut(72), sBypass, 'dissolve'],
  [cut(73), sLow, 'dissolve'],
  [cut(75), sSwitch, 'dissolve'],
  [cut(77), sDrain, 'cube'],
  [cut(81), sPlug, 'dissolve'],
  [cut(83), sCheck, 'dissolve'],
  [cut(85), sGate, 'dissolve'],
  [cut(86), sPeaks, 'cube'],
  [cut(93), sMechanics, 'whip'],
  [brk(98), kClip({ seg: 'onboard' }), 'dissolve'],
  [cut(98), sZones, 'dissolve'],
  [cut(109), sBiasion, 'wipe'],
  [cut(112), sArgentina, 'whip'],
  [cut(113), sEdge, 'slices'],
  [cut(117), sLimit, 'dissolve'],
  [cut(118), sCorsica, 'dissolve'],
  [cut(121), sBan, 'dissolve'],
  [cut(123), sDuel, 'whip'],
  [cut(128), sExplode, 'dissolve'],
  [cut(133), sFinal, 'dissolve'],
  [brk(137), kClip({ seg: 'paisaje' }), 'dissolve'],
  [cut(137), kClip({ seg: 'aereo', tag: 'LANCIA DELTA S4', title: ['Sus ingenieros', 'y sus pilotos'], tt: at(138, 0.1), size: 104 }), 'dissolve'],
  [at(139, -0.7), sChannel, 'dissolve'],
];
export const CLIP_USE = SHOTS.map(([s0, fn], i) => fn.seg ? [s0 - 0.4, (SHOTS[i + 1]?.[0] ?? DURATION) + 0.4, fn.seg, s0, SHOTS[i + 1]?.[0] ?? DURATION, fn.from, fn.speed] : null).filter(Boolean);
CLIP_USE.push([cut(98) - 0.4, cut(109) + 0.4, 'onboard2', cut(98), cut(98) + 10, 0, 1]);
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
export const HITS = [];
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
// Para scripts/check-mech.mjs.
export { rootsShape, camLift, CAM, VX, CRANK_Y, CRANK_R, ROD_L, FIRE, PHASE, IN_MAX, EX_MAX, RATIO };
