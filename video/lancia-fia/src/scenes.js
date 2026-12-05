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
export const CLIP_N = { salida: 210, garaje: 186, volumex: 222, bastidor: 174, totip: 210, siete: 118, humo: 246, publico: 148, tierra: 205, final: 373 };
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
// Lancia Rally 037 dibujado en código. Medidas en mm (x hacia delante desde el eje trasero, y desde el suelo),
// calcadas de la foto de perfil del cliente (batalla 2.440 mm, voladizo delantero largo, cola corta con alerón de pato,
// aleta trasera ancha, parabrisas muy tumbado que llega casi al eje delantero).
const WB = 2440, TR = 305;
const MARTINI = { red: '#D52B1E', navy: '#13305F', blue: '#4AA3DC', white: '#EEEDE8' };
// o = { cx, gy, s }: x = 0 (eje trasero) en cx, suelo en gy, s px por mm.
const camAt = (x, y, sx, sy, s) => ({ cx: sx - x * s, gy: sy + y * s, s });
const tX = (o, x) => o.cx + x * o.s, tY = (o, y) => o.gy - y * o.s;
function mmPath(o, pts, close = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => (i ? ctx.lineTo(tX(o, x), tY(o, y)) : ctx.moveTo(tX(o, x), tY(o, y))));
  if (close) ctx.closePath();
}
const smooth = (pts, steps = 6) => catmull(pts, false, steps);
function arcPts(cx, cy, r, a0, a1, n = 18) { const out = []; for (let i = 0; i <= n; i++) { const a = lerp(a0, a1, i / n); out.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r]); } return out; }

const ARCH_F = { x: WB, y: 315, r: 352 }, ARCH_R = { x: 0, y: 315, r: 358 };
const archSpan = (A, yb) => { const d = Math.sqrt(A.r * A.r - (A.y - yb) ** 2); return [A.x - d, A.x + d]; };
// Contorno lateral (de la cola por arriba hasta el morro y vuelta por abajo con los pasos de rueda).
const L_TOP = smooth([[-446, 725], [-452, 520], [-445, 320], [-418, 190], [-280, 132]].reverse().concat([]), 4);
const L_UPPER = [
  [-280, 132], [-418, 190], [-445, 320], [-452, 520], [-446, 725],
  [-500, 1000], [-486, 1014], [-200, 968], [100, 912], [150, 898],
  ...smooth([[150, 898], [330, 930], [567, 1022], [700, 1104], [820, 1152], [1000, 1172], [1400, 1166], [1543, 1140]], 5),
  ...smooth([[1543, 1140], [1700, 1080], [2000, 975], [2406, 812]], 4),
  ...smooth([[2406, 812], [2700, 770], [2928, 728], [3200, 688], [3370, 646], [3440, 604], [3466, 520]], 5),
  [3470, 330], [3478, 232], [3502, 142], [3484, 124], [3050, 122],
];
const L037 = (() => {
  const [f0, f1] = archSpan(ARCH_F, 122), [r0, r1] = archSpan(ARCH_R, 120);
  const af = arcPts(ARCH_F.x, ARCH_F.y, ARCH_F.r, Math.atan2(122 - ARCH_F.y, f1 - ARCH_F.x), Math.PI - Math.atan2(122 - ARCH_F.y, ARCH_F.x - f0) + 0 , 24);
  // Arco: de delante (ángulo ~ -33°) por arriba (90°) hasta detrás (~213°).
  const fa = arcPts(ARCH_F.x, ARCH_F.y, ARCH_F.r, Math.atan2(122 - ARCH_F.y, f1 - ARCH_F.x), Math.PI - Math.atan2(122 - ARCH_F.y, f1 - ARCH_F.x), 26);
  const ra = arcPts(ARCH_R.x, ARCH_R.y, ARCH_R.r, Math.atan2(120 - ARCH_R.y, r1 - ARCH_R.x), Math.PI - Math.atan2(120 - ARCH_R.y, r1 - ARCH_R.x), 26);
  void af;
  return [...L_UPPER, [f1, 122], ...fa, [f0, 120], [r1, 120], ...ra, [r0, 120], [-280, 132]];
})();
const L_GLASS_Q = [[-30, 790], [560, 992], [690, 1070], [700, 780]];
const L_GLASS_D = [[712, 782], [785, 1072], [940, 1114], [1400, 1100], [1470, 1074], [1800, 790]];
// Parabrisas envolvente visto de perfil (cristal oscuro entre el pilar A y la línea del techo).
const L_WS = [[1560, 1124], [2380, 816], [2310, 800], [1850, 800], [1530, 1092]];
const L_SPOILER = [[-446, 725], [-500, 1000], [-486, 1014], [-200, 968], [100, 912], [150, 898], [-160, 870], [-400, 760]];

// Bandas Martini (de arriba abajo), con caída hacia el morro.
const STRIPE_M = [[MARTINI.red, 708, 748], [MARTINI.navy, 684, 702], [MARTINI.blue, 656, 680], [MARTINI.navy, 638, 650]];
function stripeY(x, y) { return y - Math.max(0, x - 2250) * 0.13 + Math.max(0, -x - 200) * 0.0; }

function drawRim(cx, cy, r, rot, a = 1, col = '#C5C9CE', spokes = 0) {
  ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.rotate(rot);
  ctx.fillStyle = '#16181B'; ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2A2D31'; ctx.beginPath(); ctx.arc(0, 0, r * 0.93, 0, Math.PI * 2); ctx.fill();
  const rr0 = r * 0.66;
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, rr0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8E9399'; ctx.beginPath(); ctx.arc(0, 0, rr0 * 0.94, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = col; ctx.beginPath(); ctx.arc(0, 0, rr0 * 0.88, 0, Math.PI * 2); ctx.fill();
  if (spokes) { ctx.fillStyle = '#1C1E22'; for (let i = 0; i < spokes; i++) { ctx.save(); ctx.rotate((i / spokes) * Math.PI * 2); ctx.beginPath(); ctx.moveTo(rr0 * 0.36, -rr0 * 0.07); ctx.lineTo(rr0 * 0.8, -rr0 * 0.17); ctx.lineTo(rr0 * 0.8, rr0 * 0.17); ctx.lineTo(rr0 * 0.36, rr0 * 0.07); ctx.closePath(); ctx.fill(); ctx.restore(); } }
  // Llanta de agujeros (doce perforaciones en corona, como las del 037).
  ctx.fillStyle = '#1C1E22';
  if (!spokes) for (let i = 0; i < 12; i++) { const a2 = (i / 12) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a2) * rr0 * 0.62, Math.sin(a2) * rr0 * 0.62, rr0 * 0.12, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#6E7379'; ctx.beginPath(); ctx.arc(0, 0, rr0 * 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#2A2D31'; for (let i = 0; i < 5; i++) { const a2 = (i / 5) * Math.PI * 2; ctx.beginPath(); ctx.arc(Math.cos(a2) * rr0 * 0.18, Math.sin(a2) * rr0 * 0.18, rr0 * 0.035, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

// Ruedas en el lado: devuelve posiciones de pantalla.
function wheelsMM(o, { rot = 0, travelF = 0, travelR = 0, a = 1, wire = false, R = TR } = {}) {
  const out = [];
  for (const [x, tr] of [[0, travelR], [WB, travelF]]) {
    const X = tX(o, x), Y = tY(o, R + tr), r = R * o.s;
    if (wire) {
      ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 2.2;
      ctx.beginPath(); ctx.arc(X, Y, r, 0, Math.PI * 2); ctx.stroke();
      ctx.globalAlpha *= 0.5; ctx.beginPath(); ctx.arc(X, Y, r * 0.66, 0, Math.PI * 2); ctx.stroke();
      ctx.restore();
    } else drawRim(X, Y, r, rot, a);
    out.push([X, Y, r]);
  }
  return out;
}

// Coche completo. mode: 'solid' | 'xray' | 'wire' | 'ghost'. livery: 'martini' | 'red' | 'white'.
function drawL037(t, o, opt = {}) {
  const { mode = 'solid', livery = 'martini', draw = 1, rot = 0, internals = null, travelF = 0, travelR = 0, shadow = 1, wheelsA = 1, vents = 1, lift = 0, explode = null } = opt;
  const c = ctx;
  const s = o.s;
  // Sombra de contacto.
  if (shadow > 0 && mode !== 'wire') {
    c.save(); c.globalAlpha *= 0.55 * shadow;
    const g = c.createLinearGradient(0, o.gy - 6, 0, o.gy + 26);
    g.addColorStop(0, 'rgba(0,0,0,0.85)'); g.addColorStop(1, 'rgba(0,0,0,0)');
    c.fillStyle = g; c.fillRect(tX(o, -520), o.gy - 6, (4100) * s, 32); c.restore();
  }
  if (mode === 'wire') {
    c.save(); c.strokeStyle = opt.color ?? COLOR.paper; c.lineWidth = opt.lw ?? 2.6; c.lineJoin = 'round'; c.lineCap = 'round';
    const P = poly(L037.map(([x, y]) => [tX(o, x), tY(o, y)]));
    trace(c, P, draw);
    c.globalAlpha *= 0.55 * clamp(draw * 2 - 1);
    c.lineWidth = 1.8;
    mmPath(o, L_GLASS_D); c.stroke(); mmPath(o, L_GLASS_Q); c.stroke();
    mmPath(o, [[935, 1114], [935, 140]], false); c.stroke();
    mmPath(o, [[1805, 788], [1830, 150]], false); c.stroke(); mmPath(o, L_WS); c.stroke();
    c.restore();
    if (internals) internals();
    wheelsMM(o, { rot, travelF, travelR, a: clamp(draw * 2 - 1) * wheelsA, wire: true });
    return;
  }
  const bodyA = mode === 'xray' ? (opt.bodyA ?? 0.18) : mode === 'ghost' ? 0.08 : 1;
  // Ruedas detrás de la carrocería (los pasos de rueda las recortan).
  if (mode === 'solid') wheelsMM(o, { rot, travelF, travelR, a: wheelsA });
  if (internals && mode !== 'solid') internals();
  c.save();
  c.translate(0, -lift * s);
  const paint = livery === 'red' ? '#B8231C' : MARTINI.white;
  c.globalAlpha *= bodyA;
  mmPath(o, L037); c.fillStyle = paint; c.fill();
  if (mode === 'solid') {
    // Volumen: luz cenital y sombra en el bajo.
    c.save(); mmPath(o, L037); c.clip();
    const g = c.createLinearGradient(0, tY(o, 1170), 0, tY(o, 120));
    g.addColorStop(0, 'rgba(255,255,255,0.10)'); g.addColorStop(0.45, 'rgba(255,255,255,0)'); g.addColorStop(0.62, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(0,0,0,0.32)');
    c.fillStyle = g; c.fillRect(tX(o, -600), tY(o, 1200), 4300 * s, 1200 * s);
    if (livery === 'martini') {
      for (const [col, y0, y1] of STRIPE_M) {
        c.beginPath();
        for (let x = -520; x <= 3520; x += 40) c.lineTo(tX(o, x), tY(o, stripeY(x, y1)));
        for (let x = 3520; x >= -520; x -= 40) c.lineTo(tX(o, x), tY(o, stripeY(x, y0)));
        c.closePath(); c.fillStyle = col; c.fill();
      }
      // Bandas en el alerón.
      mmPath(o, [[-488, 968], [-120, 930], [-120, 906], [-482, 940]]); c.fillStyle = MARTINI.red; c.fill();
      mmPath(o, [[-478, 928], [-120, 896], [-120, 884], [-475, 914]]); c.fillStyle = MARTINI.navy; c.fill();
      mmPath(o, [[-474, 908], [-120, 878], [-120, 866], [-471, 894]]); c.fillStyle = MARTINI.blue; c.fill();
    }
    // Línea del capó trasero y juntas.
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = Math.max(1, 2.4 * s / 0.4);
    mmPath(o, [[935, 1114], [930, 560], [900, 150]], false); c.stroke();
    mmPath(o, [[1805, 792], [1830, 560], [1880, 140]], false); c.stroke();
    mmPath(o, [[2406, 812], [2380, 560], [2300, 140]], false); c.globalAlpha *= 0.6; c.stroke(); c.globalAlpha /= 0.6;
    mmPath(o, [[640, 1020], [610, 560], [560, 150]], false); c.globalAlpha *= 0.6; c.stroke(); c.globalAlpha /= 0.6;
    c.restore();
  }
  // Cristales.
  c.fillStyle = mode === 'solid' ? '#121417' : 'rgba(18,20,23,0.6)';
  mmPath(o, L_GLASS_Q); c.fill(); mmPath(o, L_GLASS_D); c.fill(); mmPath(o, L_WS); c.fill();
  if (mode === 'solid') {
    c.save(); mmPath(o, L_GLASS_D); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.07)';
    mmPath(o, [[1000, 1120], [1300, 1120], [1000, 780], [700, 780]]); c.fill();
    c.restore();
    c.fillStyle = paint; mmPath(o, [[925, 1116], [948, 1116], [948, 782], [925, 782]]); c.fill();
    // Retrovisor, faro, rejilla, pilotos, rejillas del capó.
    c.fillStyle = '#16181B';
    mmPath(o, smooth([[1600, 870], [1640, 905], [1760, 905], [1770, 860], [1700, 845], [1600, 870]], 3)); c.fill();
    mmPath(o, [[3440, 560], [3466, 520], [3470, 340], [3440, 330]]); c.fill();
    c.fillStyle = '#C0392B'; mmPath(o, [[-450, 560], [-436, 650], [-440, 690], [-452, 600]]); c.fill();
    c.fillStyle = '#E8B23A'; mmPath(o, [[3320, 520], [3420, 520], [3425, 548], [3320, 548]]); c.fill();
    if (vents > 0) { c.fillStyle = 'rgba(18,20,23,0.85)'; for (let i = 0; i < 4; i++) { const x = 2600 + i * 70; mmPath(o, [[x, 776 - i * 10], [x + 46, 770 - i * 10], [x + 46, 762 - i * 10], [x, 768 - i * 10]]); c.fill(); } }
    // Escapes y difusor.
    c.fillStyle = '#2B2E33'; mmPath(o, [[-430, 165], [-470, 165], [-470, 200], [-430, 200]]); c.fill();
    // Contorno fino para separar del fondo.
    c.strokeStyle = 'rgba(0,0,0,0.5)'; c.lineWidth = 1.5; mmPath(o, L037); c.stroke();
  } else {
    c.globalAlpha = 1;
    c.strokeStyle = 'rgba(232,233,230,0.85)'; c.lineWidth = 2.2; mmPath(o, L037); c.stroke();
    c.globalAlpha = 0.45; mmPath(o, L_GLASS_D); c.stroke(); mmPath(o, L_GLASS_Q); c.stroke();
  }
  c.restore();
  if (mode !== 'solid') wheelsMM(o, { rot, travelF, travelR, a: wheelsA * 0.8, wire: true });
}

// ---------------------------------------------------------------------------
// Lancia Beta Montecarlo de calle (perfil calcado de la foto del cliente; batalla 2.300 mm). Mismo origen y escala.
const MC_WB = 2300, MC_R = 268;
const MC_ARF = { x: MC_WB, y: 270, r: 322 }, MC_ARR = { x: 0, y: 270, r: 312 };
const MC_BODY = (() => {
  const top = [
    [-460, 250], [-572, 380], [-586, 488], [-572, 767],
    ...smooth([[-572, 767], [-300, 865], [100, 990], [460, 1080], [700, 1110], [907, 1116], [1214, 1096]], 5),
    ...smooth([[1214, 1096], [1500, 940], [1744, 795], [2302, 767], [2700, 715], [2943, 672], [3050, 640]], 5),
    [3058, 520], [3055, 300], [2980, 240],
  ];
  const f = archSpan(MC_ARF, 230), r = archSpan(MC_ARR, 222);
  const fa = arcPts(MC_ARF.x, MC_ARF.y, MC_ARF.r, Math.atan2(230 - MC_ARF.y, f[1] - MC_ARF.x), Math.PI - Math.atan2(230 - MC_ARF.y, f[1] - MC_ARF.x), 24);
  const ra = arcPts(MC_ARR.x, MC_ARR.y, MC_ARR.r, Math.atan2(222 - MC_ARR.y, r[1] - MC_ARR.x), Math.PI - Math.atan2(222 - MC_ARR.y, r[1] - MC_ARR.x), 24);
  return [...top, [f[1], 230], ...fa, [f[0], 226], [r[1], 222], ...ra, [r[0], 222], [-460, 250]];
})();
const MC_GLASS = [[470, 800], [560, 1072], [700, 1100], [907, 1104], [1200, 1086], [1700, 805]];
// Célula central: lo que Lancia conservó (entre el mamparo trasero y el delantero).
const CELL_X0 = 470, CELL_X1 = 1760;
function drawMontecarlo(t, o, { cut = 0, sep = 0, fall = 0, a = 1, rot = 0, cellHi = 0 } = {}) {
  const c = ctx, s = o.s;
  c.save(); c.globalAlpha *= a;
  const pieces = [
    { x0: -900, x1: CELL_X0, dx: -sep, dy: -fall, rot: -0.12 * fall / 600 },
    { x0: CELL_X0, x1: CELL_X1, dx: 0, dy: 0, rot: 0 },
    { x0: CELL_X1, x1: 3300, dx: sep, dy: -fall, rot: 0.12 * fall / 600 },
  ];
  // Ruedas: solo mientras la carrocería está entera.
  const wa = 1 - clamp(sep / 200);
  if (wa > 0) for (const x of [0, MC_WB]) drawRim(tX(o, x), tY(o, MC_R), MC_R * s, rot, wa, '#C5C9CE', 8);
  for (const P of pieces) {
    const pa = P.x0 === CELL_X0 ? 1 : 1 - clamp(fall / 700);
    if (pa <= 0) continue;
    c.save(); c.globalAlpha *= pa;
    const pivX = tX(o, (P.x0 + P.x1) / 2), pivY = tY(o, 500);
    c.translate(P.dx * s, -P.dy * s); c.translate(pivX, pivY); c.rotate(P.rot); c.translate(-pivX, -pivY);
    c.beginPath(); c.rect(tX(o, P.x0), 0, (P.x1 - P.x0) * s, H * 2); c.clip();
    mmPath(o, MC_BODY);
    c.fillStyle = '#B8231C'; c.fill();
    const g = c.createLinearGradient(0, tY(o, 1120), 0, tY(o, 220));
    g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(0.5, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(0,0,0,0.3)');
    c.fillStyle = g; c.fill();
    if (P.x0 === CELL_X0 && cellHi > 0) { c.fillStyle = `rgba(233,168,37,${0.35 * cellHi})`; c.fill(); }
    c.fillStyle = '#121417'; mmPath(o, MC_GLASS); c.fill();
    c.fillStyle = '#B8231C'; mmPath(o, [[770, 1104], [792, 1104], [792, 800], [770, 800]]); c.fill();
    // Banda negra inferior y paragolpes negros, como en la foto.
    c.fillStyle = '#17191C';
    mmPath(o, [[-586, 488], [-560, 300], [-460, 250], [-300, 250], [-300, 330], [-586, 380]]); c.fill();
    mmPath(o, [[3058, 520], [3055, 300], [2980, 240], [2800, 240], [2800, 330], [3056, 420]]); c.fill();
    mmPath(o, [[340, 445], [1960, 445], [1960, 390], [340, 390]]); c.fill();
    c.strokeStyle = 'rgba(0,0,0,0.45)'; c.lineWidth = 1.5; mmPath(o, MC_BODY); c.stroke();
    mmPath(o, [[1720, 800], [1700, 300]], false); c.stroke(); mmPath(o, [[470, 1070], [450, 300]], false); c.stroke();
    c.restore();
  }
  // Líneas de corte.
  if (cut > 0) {
    for (const x of [CELL_X0, CELL_X1]) {
      c.save(); c.strokeStyle = COLOR.yellow; c.lineWidth = 3; c.setLineDash([14, 10]);
      c.lineDashOffset = -t * 40;
      const y0 = tY(o, 1250), y1 = tY(o, 80);
      c.beginPath(); c.moveTo(tX(o, x), y0); c.lineTo(tX(o, x), lerp(y0, y1, ease.inOut(cut))); c.stroke(); c.restore();
    }
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Subchasis tubulares (vista lateral, mm). Cada tubo: [x0, y0, x1, y1]. Orden = orden de soldadura.
const FRAME_R = [
  [640, 170, 640, 720], [640, 720, 220, 770], [220, 770, -220, 720], [-220, 720, -430, 640], [-430, 640, -430, 210],
  [-430, 210, -150, 170], [-150, 170, 250, 160], [250, 160, 640, 170],
  [640, 170, 220, 770], [250, 160, 220, 770], [250, 160, -220, 720], [-150, 170, -220, 720], [-150, 170, -430, 640],
  [60, 770, 60, 330], [-60, 760, -60, 330], [640, 450, -430, 430],
];
const FRAME_F = [
  [2110, 170, 2110, 720], [2110, 720, 2600, 700], [2600, 700, 3000, 620], [3000, 620, 3330, 540], [3330, 540, 3330, 200],
  [3330, 200, 3000, 170], [3000, 170, 2600, 160], [2600, 160, 2110, 170],
  [2110, 170, 2600, 700], [2600, 160, 2600, 700], [2600, 160, 3000, 620], [3000, 170, 3000, 620], [3000, 170, 3330, 540],
  [2440, 700, 2440, 330], [2110, 450, 3330, 400],
];
const CAGE = [[700, 150, 760, 1060], [760, 1060, 1500, 1090], [1500, 1090, 2080, 760], [700, 150, 1500, 1090], [960, 150, 960, 1090], [2080, 760, 2080, 150]];
function drawTubes(o, list, p, { color = COLOR.paper, lw = 4, weld = 0, t = 0, a = 1, steel = false } = {}) {
  const c = ctx, n = list.length;
  c.save(); c.globalAlpha *= a; c.lineCap = 'round';
  list.forEach(([x0, y0, x1, y1], i) => {
    const k = ease.inOut(clamp(p * n - i * 0.85));
    if (k <= 0) return;
    const X0 = tX(o, x0), Y0 = tY(o, y0), X1 = lerp(X0, tX(o, x1), k), Y1 = lerp(Y0, tY(o, y1), k);
    if (steel) {
      c.strokeStyle = '#2A2D31'; c.lineWidth = lw + 3; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke();
      c.strokeStyle = '#A9AEB4'; c.lineWidth = lw; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,0.55)'; c.lineWidth = lw * 0.3; c.beginPath(); c.moveTo(X0, Y0 - lw * 0.2); c.lineTo(X1, Y1 - lw * 0.2); c.stroke();
    } else { c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); c.moveTo(X0, Y0); c.lineTo(X1, Y1); c.stroke(); }
    // Punto de soldadura: destello amarillo al cerrar el tubo, que se enfría a rojo.
    if (weld > 0 && k >= 1) {
      const born = (i + 1) / (n) ;
      const age = clamp((p - born) * n * 0.9);
      if (age < 1) {
        c.save(); c.globalAlpha *= (1 - age) * weld;
        c.fillStyle = age < 0.35 ? '#F6E6B0' : COLOR.fire;
        c.beginPath(); c.arc(tX(o, x1), tY(o, y1), (6 + 10 * (1 - age)) , 0, Math.PI * 2); c.fill();
        c.restore();
      }
    }
  });
  c.restore();
}
// Nudos (uniones) de un bastidor.
function drawNodes(o, list, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = COLOR.paper;
  const seen = new Set();
  for (const [x0, y0, x1, y1] of list) for (const [x, y] of [[x0, y0], [x1, y1]]) {
    const k = `${x},${y}`; if (seen.has(k)) continue; seen.add(k);
    ctx.beginPath(); ctx.arc(tX(o, x), tY(o, y), 4.5, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

// Motor longitudinal en el centro (vista lateral, mm), caja ZF detrás del eje y compresor Volumex.
function drawEngineSide(t, o, { a = 1, hot = 0, volumex = 1, gearbox = 1, empty = 0, hl = null, belt = 0 } = {}) {
  const c = ctx;
  c.save(); c.globalAlpha *= a; c.lineJoin = 'round';
  const box = (pts, fill, stroke = COLOR.paper, lw = 2) => { mmPath(o, pts); if (fill) { c.fillStyle = fill; c.fill(); } if (stroke) { c.strokeStyle = stroke; c.lineWidth = lw; c.stroke(); } };
  const sel = (k) => (hl && hl !== k ? 0.35 : 1);
  // Bloque (o bloque vacío: solo contorno discontinuo).
  c.save(); c.globalAlpha *= sel('engine');
  if (empty > 0) {
    c.save(); c.setLineDash([10, 8]); box([[80, 200], [600, 200], [600, 520], [80, 520]], null, COLOR.paper, 2); c.restore();
    c.globalAlpha *= 1 - empty;
  }
  box([[80, 200], [600, 200], [600, 520], [80, 520]], hot > 0 ? heatCol(hot * 0.8, 0.85) : '#3A3D42');
  box([[60, 520], [620, 520], [620, 640], [60, 640]], '#4A4E54');
  for (let i = 0; i < 4; i++) { const x = 140 + i * 120; box([[x, 548], [x + 70, 548], [x + 70, 612], [x, 612]], '#2A2D31', 'rgba(232,233,230,0.4)', 1.5); }
  box([[110, 150], [570, 150], [560, 200], [120, 200]], '#2A2D31');
  c.restore();
  // Compresor Volumex al costado, con su correa desde el cigüeñal.
  if (volumex > 0) {
    c.save(); c.globalAlpha *= volumex * sel('volumex');
    box([[160, 650], [470, 650], [470, 760], [160, 760]], '#6A6E74');
    for (let i = 0; i < 6; i++) { mmPath(o, [[180 + i * 48, 660], [180 + i * 48, 750]], false); c.strokeStyle = 'rgba(11,12,14,0.5)'; c.lineWidth = 2; c.stroke(); }
    // Polea y correa.
    const pr = 60 * o.s, cr = 70 * o.s;
    c.strokeStyle = COLOR.paper; c.lineWidth = 2;
    c.beginPath(); c.arc(tX(o, 620), tY(o, 705), pr, 0, Math.PI * 2); c.stroke();
    c.beginPath(); c.arc(tX(o, 650), tY(o, 260), cr, 0, Math.PI * 2); c.stroke();
    if (belt > 0) {
      c.save(); c.strokeStyle = COLOR.yellow; c.lineWidth = 3; c.setLineDash([10, 8]); c.lineDashOffset = -t * 90 * belt;
      c.beginPath(); c.moveTo(tX(o, 620) + pr, tY(o, 705)); c.lineTo(tX(o, 650) + cr, tY(o, 260)); c.stroke();
      c.beginPath(); c.moveTo(tX(o, 620) - pr, tY(o, 705)); c.lineTo(tX(o, 650) - cr, tY(o, 260)); c.stroke();
      c.restore();
    }
    c.restore();
  }
  // Caja ZF detrás del eje trasero.
  if (gearbox > 0) {
    c.save(); c.globalAlpha *= gearbox * sel('gearbox');
    box([[-20, 200], [80, 230], [80, 470], [-20, 500]], '#4A4E54');
    box([[-430, 230], [-20, 210], [-20, 460], [-430, 420]], '#55595F');
    c.restore();
  }
  c.restore();
}

// Habitáculo (asiento) y radiador delantero para la radiografía.
function drawCabinSide(o, a = 1) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.fillStyle = '#2A2D31'; c.strokeStyle = 'rgba(232,233,230,0.5)'; c.lineWidth = 1.5;
  mmPath(o, smooth([[1000, 170], [1000, 420], [900, 900], [980, 960], [1080, 470], [1480, 430], [1500, 300], [1150, 170]], 4)); c.fill(); c.stroke();
  // Volante.
  c.beginPath(); c.ellipse(tX(o, 1620), tY(o, 760), 30 * o.s, 170 * o.s, -0.25, 0, Math.PI * 2); c.stroke();
  c.restore();
}

// ---------------------------------------------------------------------------
// Suspensión de doble triángulo vista de frente: rueda, mangueta, triángulos y amortiguador. travel en mm.
function drawWishbone(t, { cx, cy, s = 1, travel = 0, a = 1, labels = 0, arcs = 0 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.translate(cx, cy); c.scale(s, s);
  c.lineCap = 'round'; c.lineJoin = 'round';
  const k = 1 / s;
  // Chasis (bastidor) a la izquierda: dos nudos fijos.
  const iU = [-420, -260], iL = [-460, 40];
  const L_U = 360, L_L = 470;
  // Ángulos de los brazos según el recorrido (aprox. paralelogramo: el upright sube).
  const dy = -travel;
  const aU = Math.asin(clamp((dy - 20) / L_U, -0.9, 0.9)), aL = Math.asin(clamp(dy / L_L, -0.9, 0.9));
  const oU = [iU[0] + Math.cos(aU) * L_U, iU[1] + Math.sin(aU) * L_U];
  const oL = [iL[0] + Math.cos(aL) * L_L, iL[1] + Math.sin(aL) * L_L];
  // Bastidor tubular.
  c.strokeStyle = '#A9AEB4'; c.lineWidth = 10 * k * s;
  c.beginPath(); c.moveTo(-520, -420); c.lineTo(-520, 140); c.moveTo(-520, -420); c.lineTo(iU[0], iU[1]); c.moveTo(-520, 140); c.lineTo(iL[0], iL[1]); c.moveTo(-520, -420); c.lineTo(iL[0], iL[1]); c.stroke();
  // Rueda + mangueta.
  const wx = (oU[0] + oL[0]) / 2 + 40, wy = (oU[1] + oL[1]) / 2 + 10;
  c.fillStyle = '#16181B'; rr(c, wx - 10, wy - 320, 230, 640, 60); c.fill();
  c.strokeStyle = 'rgba(232,233,230,0.6)'; c.lineWidth = 2; c.stroke();
  c.fillStyle = '#8E9399'; rr(c, wx + 10, wy - 210, 120, 420, 20); c.fill();
  c.strokeStyle = COLOR.paper; c.lineWidth = 8;
  c.beginPath(); c.moveTo(oU[0], oU[1]); c.lineTo(oL[0], oL[1]); c.stroke();
  // Triángulos.
  c.strokeStyle = COLOR.yellow; c.lineWidth = 9;
  c.beginPath(); c.moveTo(iU[0], iU[1]); c.lineTo(oU[0], oU[1]); c.moveTo(iL[0], iL[1]); c.lineTo(oL[0], oL[1]); c.stroke();
  for (const p of [iU, iL, oU, oL]) { c.fillStyle = COLOR.ink; c.beginPath(); c.arc(p[0], p[1], 12, 0, Math.PI * 2); c.fill(); c.strokeStyle = COLOR.paper; c.lineWidth = 3; c.stroke(); }
  // Amortiguador del triángulo inferior al bastidor alto.
  const sb = [lerp(iL[0], oL[0], 0.72), lerp(iL[1], oL[1], 0.72)], st = [-360, -470];
  c.strokeStyle = COLOR.paper; c.lineWidth = 3; spring(st[0], st[1], sb[0], sb[1], 8, 22);
  c.strokeStyle = '#E9A825'; c.lineWidth = 14; c.beginPath(); c.moveTo(st[0], st[1]); c.lineTo(lerp(st[0], sb[0], 0.55), lerp(st[1], sb[1], 0.55)); c.stroke();
  // Arcos del recorrido (rastro de la mangueta).
  if (arcs > 0) {
    c.save(); c.globalAlpha *= arcs; c.strokeStyle = 'rgba(233,168,37,0.6)'; c.lineWidth = 2; c.setLineDash([8, 8]);
    c.beginPath(); c.arc(iL[0], iL[1], L_L, -0.55, 0.55); c.stroke(); c.restore();
  }
  c.restore();
  return { wheel: [cx + wx * s, cy + wy * s] };
}

// ---------------------------------------------------------------------------
// Plantas (vista superior). Unidades mm, x hacia delante desde el eje trasero, y lateral.
const P037 = (() => {
  const half = smooth([[3484, 0], [3478, 300], [3440, 560], [3360, 720], [3200, 820], [2900, 880], [2600, 915], [2440, 925], [2250, 915], [2080, 868], [1800, 845], [1200, 840], [720, 852], [450, 900], [200, 925], [0, 930], [-250, 920], [-400, 870], [-452, 700], [-458, 0]], 4);
  return [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])];
})();
const P037_GL = [[2380, 600], [2380, -600], [1530, -640], [760, -620], [140, -520], [140, 520], [760, 620], [1530, 640]];
const PQ = (() => {
  const half = smooth([[3530, 0], [3526, 500], [3490, 740], [3400, 820], [3000, 860], [2524, 870], [1800, 862], [800, 862], [0, 870], [-500, 860], [-820, 820], [-872, 640], [-880, 0]], 4);
  return [...half, ...half.slice(1, -1).reverse().map(([x, y]) => [x, -y])];
})();
const PQ_GL = [[2120, 640], [2120, -640], [1500, -680], [480, -680], [-300, -620], [-300, 620], [480, 680], [1500, 680]];
function planT(cx, cy, s, rot = 0) { return { cx, cy, s, rot }; }
function planPath(P, pts, close = true) {
  ctx.beginPath();
  pts.forEach(([x, y], i) => { const X = P.cx + (x * Math.cos(P.rot) - y * Math.sin(P.rot)) * P.s, Y = P.cy - (x * Math.sin(P.rot) + y * Math.cos(P.rot)) * P.s; i ? ctx.lineTo(X, Y) : ctx.moveTo(X, Y); });
  if (close) ctx.closePath();
}
const planPt = (P, x, y) => [P.cx + (x * Math.cos(P.rot) - y * Math.sin(P.rot)) * P.s, P.cy - (x * Math.sin(P.rot) + y * Math.cos(P.rot)) * P.s];
// Planta de un coche: 'lancia' (motor central longitudinal, propulsión) o 'audi' (cinco cilindros delante, tracción total).
function drawPlanCar(t, P, { kind = 'lancia', a = 1, power = 0, engineRot = 0, livery = true, draw = 1, cg = 0, slip = 0, hl = 0, engineA = 1 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.lineJoin = 'round'; c.lineCap = 'round';
  const audi = kind === 'audi';
  const wb = audi ? 2524 : WB, tw = audi ? 730 : 760;
  const out = audi ? PQ : P037, gl = audi ? PQ_GL : P037_GL;
  // Ruedas.
  const wheels = [[0, tw], [0, -tw], [wb, tw], [wb, -tw]];
  const driven = (i) => audi || i < 2;
  wheels.forEach(([x, y], i) => {
    planPath(P, [[x - 300, y - 115], [x + 300, y - 115], [x + 300, y + 115], [x - 300, y + 115]]);
    c.fillStyle = '#16181B'; c.fill();
    const on = driven(i) ? ease.outExpo(clamp(power * 2.5 - i * 0.15)) : 0;
    if (on > 0) { c.save(); c.globalAlpha *= on; c.fillStyle = audi ? COLOR.blue : COLOR.red; c.fill(); c.restore(); }
    c.strokeStyle = 'rgba(232,233,230,0.7)'; c.lineWidth = 2; c.stroke();
  });
  // Carrocería.
  planPath(P, out);
  c.fillStyle = livery ? (audi ? '#D9D8D2' : MARTINI.white) : 'rgba(232,233,230,0.06)'; c.globalAlpha *= livery ? 0.96 : 1; c.fill(); c.globalAlpha /= livery ? 0.96 : 1;
  c.strokeStyle = livery ? 'rgba(0,0,0,0.45)' : COLOR.paper; c.lineWidth = 2.2; c.stroke();
  if (livery && !audi) {
    c.save(); planPath(P, out); c.clip();
    // Bandas Martini longitudinales sobre capó y techo.
    for (const [col, y0, y1] of [[MARTINI.red, 150, 230], [MARTINI.navy, 110, 140], [MARTINI.blue, 60, 100], [MARTINI.navy, 30, 50]]) {
      for (const sg of [1, -1]) { planPath(P, [[-500, sg * y0], [3600, sg * y0], [3600, sg * y1], [-500, sg * y1]]); c.fillStyle = col; c.fill(); }
    }
    c.restore();
  }
  if (livery && audi) {
    c.save(); planPath(P, out); c.clip();
    for (const [col, y0, y1] of [[MARTINI.red, 560, 640], [MARTINI.red, -640, -560]]) { planPath(P, [[-900, y0], [3600, y0], [3600, y1], [-900, y1]]); c.fillStyle = col; c.globalAlpha *= 0.8; c.fill(); c.globalAlpha /= 0.8; }
    c.restore();
  }
  planPath(P, gl); c.fillStyle = livery ? 'rgba(18,20,23,0.82)' : 'rgba(18,20,23,0.4)'; c.fill();
  if (!livery) { c.strokeStyle = 'rgba(232,233,230,0.35)'; c.lineWidth = 1.5; c.stroke(); }
  // Mecánica en transparencia.
  c.save(); c.globalAlpha *= engineA;
  const block = (cx2, cy2, L, Wd, r, n, col) => {
    const ca = Math.cos(r), sa = Math.sin(r);
    const pt = (u, v) => [cx2 + u * ca - v * sa, cy2 + u * sa + v * ca];
    planPath(P, [pt(-L / 2, -Wd / 2), pt(L / 2, -Wd / 2), pt(L / 2, Wd / 2), pt(-L / 2, Wd / 2)]);
    c.fillStyle = col; c.fill(); c.strokeStyle = COLOR.paper; c.lineWidth = 2; c.stroke();
    for (let i = 0; i < n; i++) { const [x, y] = pt(-L / 2 + (i + 0.5) * L / n, 0); const [X, Y] = planPt(P, x, y); c.beginPath(); c.arc(X, Y, Math.min(L / n, Wd) * 0.3 * P.s, 0, Math.PI * 2); c.strokeStyle = 'rgba(232,233,230,0.8)'; c.stroke(); }
  };
  if (audi) {
    block(2900, 0, 640, 330, 0, 5, hl ? COLOR.blue : '#3A3D42');
    planPath(P, [[2250, -110], [2580, -110], [2580, 110], [2250, 110]]); c.fillStyle = '#55595F'; c.fill(); c.stroke();
  } else {
    const r = (Math.PI / 2) * ease.inOut(engineRot);
    block(lerp(340, 350, engineRot), 0, 540, 300, r, 4, hl ? COLOR.red : '#3A3D42');
    c.save(); c.globalAlpha *= 1 - engineRot;
    planPath(P, [[-430, -160], [-20, -160], [-20, 160], [-430, 160]]); c.fillStyle = '#55595F'; c.fill(); c.strokeStyle = COLOR.paper; c.stroke();
    c.restore();
  }
  c.restore();
  // Par hacia las ruedas motrices.
  if (power > 0) {
    c.save(); c.globalAlpha *= power; c.strokeStyle = audi ? COLOR.blue : COLOR.red; c.lineWidth = 6; c.setLineDash([18, 14]); c.lineDashOffset = -t * 220;
    const seg = (pts) => { planPath(P, pts, false); c.stroke(); };
    if (audi) { seg([[2400, 0], [0, 0]]); seg([[2400, 0], [wb, 0]]); seg([[wb, -tw + 100], [wb, tw - 100]]); seg([[0, -tw + 100], [0, tw - 100]]); }
    else { seg([[60, 0], [0, 0]]); seg([[0, -tw + 100], [0, tw - 100]]); }
    c.restore();
  }
  // Centro de gravedad.
  if (cg > 0) {
    const x = audi ? 1450 : 1170;
    const [X, Y] = planPt(P, x, 0);
    c.save(); c.globalAlpha *= cg; c.translate(X, Y);
    c.fillStyle = COLOR.ink; c.strokeStyle = COLOR.yellow; c.lineWidth = 3;
    c.beginPath(); c.arc(0, 0, 22, 0, Math.PI * 2); c.fill(); c.stroke();
    c.fillStyle = COLOR.yellow; c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 22, -Math.PI / 2, 0); c.closePath(); c.fill(); c.beginPath(); c.moveTo(0, 0); c.arc(0, 0, 22, Math.PI / 2, Math.PI); c.closePath(); c.fill();
    c.restore();
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Compresor volumétrico (tipo Roots) en sección: dos rotores de tres lóbulos que giran en sentidos opuestos
// y desplazan bolsas de aire de la admisión (abajo) a la salida (arriba) sin apenas retraso.
function lobePath(cx, cy, R, ang, lobes = 3) {
  ctx.beginPath();
  const n = 120;
  for (let i = 0; i <= n; i++) {
    const a = (i / n) * Math.PI * 2;
    const r = R * (0.62 + 0.38 * Math.pow(Math.abs(Math.cos(lobes * (a - ang) / 2)), 1.6));
    const x = cx + Math.cos(a) * r, y = cy + Math.sin(a) * r;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function drawRoots(t, { cx, cy, s = 1, a = 1, speed = 1, air = 1, heat = 0, labels = 0, th = 0 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.translate(cx, cy); c.scale(s, s);
  const R = 150, d = R * 1.24;
  // Carcasa.
  c.fillStyle = '#1C1F23'; c.strokeStyle = COLOR.paper; c.lineWidth = 4;
  c.beginPath(); c.arc(-d / 2, 0, R + 22, Math.PI / 2, Math.PI * 1.5); c.lineTo(d / 2, -R - 22); c.arc(d / 2, 0, R + 22, -Math.PI / 2, Math.PI / 2); c.closePath(); c.fill(); c.stroke();
  // Bocas: admisión abajo, salida arriba.
  c.fillStyle = COLOR.ink; c.fillRect(-70, R + 10, 140, 60); c.fillRect(-70, -R - 70, 140, 60);
  c.strokeStyle = COLOR.paper; c.lineWidth = 3;
  c.beginPath(); c.moveTo(-70, R + 70); c.lineTo(-70, R + 14); c.moveTo(70, R + 70); c.lineTo(70, R + 14); c.moveTo(-70, -R - 70); c.lineTo(-70, -R - 14); c.moveTo(70, -R - 70); c.lineTo(70, -R - 14); c.stroke();
  const ang = th;
  for (const [x, dir, ph] of [[-d / 2, 1, 0], [d / 2, -1, Math.PI / 3]]) {
    lobePath(x, 0, R, dir * ang + ph);
    c.fillStyle = heat > 0 ? heatCol(0.25 + 0.5 * heat) : '#8E9399'; c.fill();
    c.strokeStyle = '#2A2D31'; c.lineWidth = 3; c.stroke();
    c.fillStyle = '#2A2D31'; c.beginPath(); c.arc(x, 0, 26, 0, Math.PI * 2); c.fill();
  }
  // Bolsas de aire arrastradas por la periferia (puntos que recorren el contorno de la carcasa).
  if (air > 0) {
    c.save(); c.globalAlpha *= air;
    for (const [x, dir] of [[-d / 2, 1], [d / 2, -1]]) for (let k = 0; k < 9; k++) {
      const u = ((t * speed * 0.55 + k / 9) % 1);
      const aa = dir > 0 ? Math.PI / 2 + u * Math.PI : Math.PI / 2 - u * Math.PI;
      const X = x + Math.cos(aa) * (R + 6), Y = Math.sin(aa) * (R + 6);
      c.fillStyle = heat > 0 ? heatCol(0.3 + 0.6 * heat * u) : COLOR.blue;
      c.beginPath(); c.arc(X, Y, 9, 0, Math.PI * 2); c.fill();
    }
    c.restore();
  }
  c.restore();
}

// ---------------------------------------------------------------------------
// Engranajes de dientes rectos. Dibuja una rueda con `n` dientes; mesh: dos ruedas engranadas.
function gearPath(cx, cy, r, n, ang, depth = 0.14) {
  ctx.beginPath();
  const m = n * 4;
  for (let i = 0; i <= m; i++) {
    const a = ang + (i / m) * Math.PI * 2;
    const ph = i % 4; const rr2 = ph === 1 || ph === 2 ? r : r * (1 - depth);
    const x = cx + Math.cos(a) * rr2, y = cy + Math.sin(a) * rr2;
    i ? ctx.lineTo(x, y) : ctx.moveTo(x, y);
  }
  ctx.closePath();
}
function drawGear(cx, cy, r, n, ang, { fill = '#8E9399', stroke = '#2A2D31', hole = 0.32 } = {}) {
  const c = ctx;
  gearPath(cx, cy, r, n, ang); c.fillStyle = fill; c.fill(); c.strokeStyle = stroke; c.lineWidth = 2; c.stroke();
  c.fillStyle = 'rgba(11,12,14,0.35)'; c.beginPath(); c.arc(cx, cy, r * 0.7, 0, Math.PI * 2); c.fill();
  c.fillStyle = fill; c.beginPath(); c.arc(cx, cy, r * 0.62, 0, Math.PI * 2); c.fill();
  c.fillStyle = COLOR.ink; c.beginPath(); c.arc(cx, cy, r * hole * 0.6, 0, Math.PI * 2); c.fill();
}
// Dientes rectos vistos de canto (paralelos al eje) frente a helicoidales.
function drawToothFace(x, y, w, h, n, { helical = false, phase = 0, a = 1, col = '#9EA3A9' } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.beginPath(); c.rect(x, y, w, h); c.clip();
  c.fillStyle = '#2A2D31'; c.fillRect(x, y, w, h);
  const pitch = w / n;
  for (let i = -2; i < n + 3; i++) {
    const x0 = x + (i + (phase % 1)) * pitch;
    c.fillStyle = col;
    c.beginPath();
    if (helical) { c.moveTo(x0, y + h); c.lineTo(x0 + pitch * 0.5, y + h); c.lineTo(x0 + pitch * 0.5 + h * 0.45, y); c.lineTo(x0 + h * 0.45, y); }
    else { c.rect(x0, y, pitch * 0.5, h); }
    c.fill();
    c.fillStyle = 'rgba(255,255,255,0.25)'; c.fillRect(x0, y, 3, h);
  }
  c.restore();
}
// ---------------------------------------------------------------------------
// Escenas: apertura, la norma de las 200 unidades, la apuesta de Lancia y el chasis.

// Silueta mínima del 037 (para rejillas de unidades). x, y: esquina inferior izquierda; w: ancho en px.
function carIcon(x, y, w, { fill = COLOR.paper, a = 1, stroke = null, ghost = false } = {}) {
  if (a <= 0) return;
  const s = w / 4000;
  const o = { cx: x + 500 * s, gy: y, s };
  ctx.save(); ctx.globalAlpha *= a;
  mmPath(o, L037);
  if (ghost) { ctx.strokeStyle = fill; ctx.lineWidth = 1.4; ctx.setLineDash([4, 3]); ctx.stroke(); }
  else { ctx.fillStyle = fill; ctx.fill(); if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); } }
  if (!ghost) {
    ctx.fillStyle = COLOR.ink;
    for (const xx of [0, WB]) { ctx.beginPath(); ctx.arc(tX(o, xx), tY(o, TR), TR * s * 0.95, 0, Math.PI * 2); ctx.fill(); }
  }
  ctx.restore();
}

// Página de reglamento genérica: cabecera, artículos y líneas de texto abstractas; `hl` resalta una línea real.
function rulePage(t, x, y, w, h, { a = 1, head = 'REGLAMENTO TÉCNICO', art = 'GRUPO B', hl = null, hlT = 0, seed = 5, lines = 18 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a;
  c.fillStyle = '#E8E6DF'; c.fillRect(x, y, w, h);
  c.fillStyle = 'rgba(0,0,0,0.05)'; c.fillRect(x, y + h - 6, w, 6);
  label(ctx, head, x + 48, y + 72, '#1A1C20', 1, { size: 22, spacing: 6, weight: 800 });
  label(ctx, art, x + w - 48, y + 72, COLOR.red, 1, { size: 22, spacing: 6, weight: 800, align: 'right' });
  c.fillStyle = '#1A1C20'; c.fillRect(x + 48, y + 92, w - 96, 3);
  const R = rng(seed);
  let yy = y + 140;
  for (let i = 0; i < lines && yy < y + h - 40; i++) {
    const art2 = i % 6 === 0;
    if (art2) { c.fillStyle = 'rgba(26,28,32,0.85)'; c.fillRect(x + 48, yy - 12, 120 + R() * 60, 12); yy += 30; }
    const lw = (w - 96) * (0.55 + 0.45 * R());
    c.fillStyle = 'rgba(26,28,32,0.28)'; c.fillRect(x + 48, yy - 9, lw, 9);
    yy += 26;
    if (hl && i === hl.line) {
      const p = ease.out(prog(t, hlT, hlT + 0.6));
      c.fillStyle = 'rgba(233,168,37,0.9)'; c.fillRect(x + 40, yy - 34, (w - 80) * p, 46);
      label(ctx, hl.text, x + 56, yy - 1, '#121417', clamp(p * 1.6), { size: 26, spacing: 1, weight: 800 });
      yy += 30;
    }
  }
  c.restore();
}

// Logotipo + título en dos líneas, centrado. La voz lee el título justo después.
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
  revealText(ctx, 'Cómo Lancia engañó', W / 2, 770, FONT.display(800, 104), COLOR.paper, prog(t, at(0) - 0.05, at(0) + 0.7), { align: 'center', stagger: 0.014 });
  revealText(ctx, 'a la FIA en el Grupo B', W / 2, 884, FONT.display(800, 104), COLOR.paper, prog(t, at(0) + 0.9, at(0) + 1.6), { align: 'center', stagger: 0.014 });
  ctx.restore();
  stripesH(ctx, 940, 10, prog(t, at(0) + 1.4, at(0) + 2.1), prog(t, s1 - 0.5, s1 - 0.1), { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// «Su verdadero rival suele estar escrito en las páginas de un reglamento técnico.»
function sRulebook(t, s0, s1) {
  bg(); dots(0.03);
  const u = ease.inOut(span(t, s0, s1));
  // Tres páginas en abanico que se asientan; la de delante subraya la norma.
  const pages = [[-0.07, -60, 40], [0.045, 40, 20], [0, 0, 0]];
  pages.forEach(([r, dx, dy], i) => {
    const p = ease.outExpo(prog(t, s0 + 0.1 + i * 0.18, s0 + 0.9 + i * 0.18));
    ctx.save();
    ctx.translate(1340 + dx, 560 + dy + (1 - p) * 140);
    ctx.rotate(r * (1 - 0.3 * u));
    ctx.scale(lerp(1.02, 0.98, u), lerp(1.02, 0.98, u));
    ctx.shadowColor = 'rgba(0,0,0,0.5)'; ctx.shadowBlur = 40; ctx.shadowOffsetY = 18;
    rulePage(t, -330, -430, 660, 860, { a: p, seed: 11 + i, hl: i === 2 ? { line: 7, text: '200 unidades idénticas' } : null, hlT: at(3, 1.6) });
    ctx.restore();
  });
  side(t, 'EL VERDADERO RIVAL', ['El reglamento', 'técnico'], s0 + 0.35, { y: 520, size: 112, maxW: 760 });
}

// «En 1982, la FIA creó la categoría Grupo B…»
function s1982(t, s0, s1) {
  bg(); dots(0.03);
  const p = ease.outExpo(prog(t, s0 + 0.05, s0 + 1.1));
  const yr = Math.round(lerp(1976, 1982, p));
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.3));
  counter(yr, W / 2, 560, 300, COLOR.paper, 'center', 4);
  ctx.restore();
  stripesH(ctx, 640, 12, prog(t, s0 + 0.9, s0 + 1.6), 0, { x0: W / 2 - 330, x1: W / 2 + 330 });
  const g = at(5, 0.9);
  label(ctx, 'LA FIA CREA EL', W / 2, 760, DIM, prog(t, g - 0.3, g + 0.2), { size: 30, spacing: 10, weight: 700, align: 'center' });
  revealText(ctx, 'Grupo B', W / 2, 880, FONT.display(800, 120), COLOR.paper, prog(t, g, g + 0.6), { align: 'center', stagger: 0.03 });
}

// «…producir al menos 200 unidades idénticas homologadas para circular por la calle.»
function s200(t, s0, s1) {
  bg(); dots(0.03);
  const cols = 20, rows = 10, cw = 82, chh = 24;
  const x0 = M + 4, y0 = 470;
  const fill = prog(t, at(7, 0.2), at(7, 3.6));
  const n = Math.round(200 * ease.inOut(fill));
  for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
    const k = j * cols + i;
    const on = k < n;
    const app = ease.out(prog(t, s0 + 0.2 + k * 0.004, s0 + 0.6 + k * 0.004));
    carIcon(x0 + i * cw, y0 + j * 54 + chh, 70, { fill: on ? COLOR.paper : 'rgba(232,233,230,0.16)', a: app });
  }
  tag(t, 'LA NORMA', M, 170, s0 + 0.2);
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 0.3, s0 + 0.7));
  counter(n, M - 8, 380, 200, COLOR.paper, 'left', 3);
  ctx.restore();
  label(ctx, 'unidades idénticas', M + 420, 300, COLOR.paper, prog(t, at(7, 0.6), at(7, 1.1)), { size: 52, spacing: 0, weight: 700 });
  label(ctx, 'homologadas para circular por la calle', M + 420, 370, DIM, prog(t, at(7, 2.4), at(7, 2.9)), { size: 40, spacing: 0, weight: 600 });
}

// Plantas: Audi Quattro (tracción total) frente al 037 (propulsión trasera).
function sPlanVs(t, s0, s1) {
  bg(); dots(0.03);
  const ap = (d) => ease.outExpo(prog(t, s0 + d, s0 + d + 0.8));
  const pw = clamp((t - at(11, 2.6)) / 1.2);
  ctx.save(); ctx.translate((1 - ap(0.1)) * -200, 0); ctx.globalAlpha = ap(0.1);
  drawPlanCar(t, planT(820, 400, 0.16), { kind: 'audi', power: clamp((t - at(11, 4.4)) / 1.2) });
  ctx.restore();
  ctx.save(); ctx.translate((1 - ap(0.35)) * 200, 0); ctx.globalAlpha = ap(0.35);
  drawPlanCar(t, planT(860, 760, 0.16), { kind: 'lancia', power: pw });
  ctx.restore();
  label(ctx, 'AUDI QUATTRO', 1500, 380, COLOR.paper, ap(0.4), { size: 26, spacing: 7, weight: 800 });
  label(ctx, 'tracción total', 1500, 426, COLOR.blue, prog(t, at(11, 4.4), at(11, 4.9)), { size: 30, spacing: 0, weight: 700 });
  label(ctx, 'LANCIA', 1500, 740, COLOR.paper, ap(0.6), { size: 26, spacing: 7, weight: 800 });
  label(ctx, 'propulsión trasera', 1500, 786, COLOR.red, prog(t, at(11, 2.6), at(11, 3.1)), { size: 30, spacing: 0, weight: 700 });
  side(t, 'PARA LANCIA', ['Presupuesto', 'limitado'], s0 + 0.4, { y: 230, size: 80, maxW: 560 });
}

// «…aquella norma era una sentencia de muerte… a menos que reescribieran las reglas del juego.»
function sSentence(t, s0, s1) {
  bg(); dots(0.03);
  const t2 = at(13, -0.1);
  lines(t, ['Una sentencia', 'de muerte…'], M, 500, 150, 150, s0 + 0.3, { exit: [t2 - 0.35, t2] });
  if (t >= t2 - 0.1) {
    lines(t, ['…a menos que', 'reescribieran', 'las reglas'], M, 400, 150, 150, t2 + 0.05, { colors: [COLOR.paper, COLOR.paper, COLOR.yellow] });
    // Trazo de lápiz que «reescribe»: subraya «las reglas».
    stripesH(ctx, 760, 10, prog(t, t2 + 1.0, t2 + 1.8), 0, { x0: M, x1: M + 700 });
  }
}

// Las entrañas: corte técnico del cliente en 3D.
// El coche de las 200 unidades fantasma: el 037 se dibuja, se rellena y deja copias fantasma detrás.
function sHero(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const sc = lerp(0.3, 0.33, u);
  const o = camAt(1500, 0, lerp(1010, 1050, u), 830, sc);
  const ghosts = ease.out(prog(t, at(15, 0.9), at(15, 2.6)));
  for (let k = 5; k >= 1; k--) {
    const g = clamp(ghosts * 5 - (5 - k));
    if (g <= 0) continue;
    const og = { ...o, cx: o.cx + k * 120 * g, gy: o.gy - k * 46 * g };
    drawL037(t, og, { mode: 'wire', draw: 1, color: `rgba(232,233,230,${0.32 - k * 0.045})`, lw: 2, wheelsA: 0.6 });
  }
  const d = prog(t, s0 + 0.1, s0 + 1.6);
  if (d < 1) drawL037(t, o, { mode: 'wire', draw: ease.inOut(d) });
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 1.3, s0 + 2.0));
  drawL037(t, o, { mode: 'solid', livery: 'martini' });
  ctx.restore();
  tag(t, 'LANCIA RALLY 037', M, 210, s0 + 0.5);
  lines(t, ['El coche de las 200', 'unidades fantasma'], M, 320, 104, 100, at(15, 0.2), { maxW: 1100 });
}

// «A principios de los años 80… Audi había demostrado que la tracción total era el futuro.»
function sAWD(t, s0, s1) {
  bg(); dots(0.03);
  const P = planT(960, 560, 0.2);
  drawPlanCar(t, P, { kind: 'audi', power: clamp((t - s0 - 0.6) / 1.4), a: ease.out(prog(t, s0, s0 + 0.6)) });
  // Agarre disponible: cuatro ruedas frente a dos.
  const y = 900, x0 = 880;
  const g4 = ease.out(prog(t, s0 + 1.2, s0 + 2.4)), g2 = ease.out(prog(t, at(19, 0.2), at(19, 1.4)));
  meter(t, x0, y - 80, 760, g4, ease.out(prog(t, s0 + 1.0, s0 + 1.4)), 'CUATRO RUEDAS MOTRICES', COLOR.blue);
  meter(t, x0, y, 760, g2 * 0.55, ease.out(prog(t, at(19, 0), at(19, 0.4))), 'DOS RUEDAS MOTRICES', 'rgba(232,233,230,0.6)');
  side(t, 'AUDI', ['La tracción total', 'era el futuro'], s0 + 0.3, { y: 300, size: 88, maxW: 640 });
}

// «En Turín, Cesare Fiorio y el brillante ingeniero Sergio Limone…»
// «…desarrollar un sistema de tracción a las cuatro ruedas fiable desde cero llevaría años…»
function sYears(t, s0, s1) {
  bg(); dots(0.03);
  const x0 = M, x1 = W - M, y = 800;
  const ap = ease.out(prog(t, s0 + 0.1, s0 + 0.6));
  ctx.save(); ctx.globalAlpha = ap;
  ctx.fillStyle = 'rgba(232,233,230,0.25)'; ctx.fillRect(x0, y, x1 - x0, 2);
  ctx.restore();
  // Tracción total fiable desde cero: un desarrollo largo (años).
  const pL = ease.inOut(prog(t, s0 + 0.4, s0 + 3.2));
  ctx.fillStyle = COLOR.blue; ctx.fillRect(x0, y - 120, (x1 - x0) * pL, 44);
  label(ctx, 'TRACCIÓN TOTAL FIABLE DESDE CERO', x0, y - 146, DIM, ap, { size: 24, spacing: 6, weight: 700 });
  label(ctx, 'años', x0 + (x1 - x0) * pL - 16, y - 88, COLOR.ink, prog(t, s0 + 2.6, s0 + 3.1), { size: 30, spacing: 0, weight: 800, align: 'right' });
  // Lancia: ganar ya.
  const pS = ease.outExpo(prog(t, at(22, 0), at(22, 0.6)));
  ctx.fillStyle = COLOR.red; ctx.fillRect(x0, y + 76, 60 * pS, 44);
  label(ctx, 'LANCIA', x0, y + 50, DIM, prog(t, at(22, -0.2), at(22, 0.2)), { size: 24, spacing: 6, weight: 700 });
  label(ctx, 'ganar de inmediato', x0 + 84, y + 110, COLOR.paper, prog(t, at(22, 0.2), at(22, 0.7)), { size: 34, spacing: 0, weight: 700 });
  tag(t, 'TURÍN', M, 250, s0 + 0.1);
  lines(t, ['Desarrollar un 4×4', 'llevaría años'], M, 360, 100, 96, s0 + 0.25, { maxW: 1200 });
}

// Motor central, ligero, reparto de pesos y propulsión trasera: radiografía lateral del 037.
function sMidEngine(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1220, 0, 940, 860, 0.4);
  const eng = ease.out(prog(t, s0 + 0.2, s0 + 0.8));
  drawL037(t, o, { mode: 'xray', bodyA: 0.14, internals: () => {
    drawTubes(o, CAGE, 1, { lw: 2, color: 'rgba(232,233,230,0.35)' });
    drawEngineSide(t, o, { a: eng, hot: 0.55 * eng, hl: 'engine', volumex: 0.5, gearbox: 0.6 });
  } });
  pin(t, tX(o, 340), tY(o, 380), tX(o, 340) - 120, 260, 'MOTOR CENTRAL', s0 + 0.5, COLOR.paper, 'right');
  // Reparto de pesos: el centro de gravedad cae entre ejes y una balanza se nivela.
  const bal = at(26, 0.1);
  const bp = ease.out(prog(t, bal, bal + 0.6));
  if (bp > 0) {
    const cgx = tX(o, 1220 - 80), y = 960;
    const tilt = 0.22 * (1 - ease.inOut(prog(t, bal + 0.3, bal + 1.6)));
    ctx.save(); ctx.globalAlpha = bp; ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.moveTo(cgx - 28, y + 40); ctx.lineTo(cgx, y); ctx.lineTo(cgx + 28, y + 40); ctx.closePath(); ctx.stroke();
    ctx.translate(cgx, y); ctx.rotate(tilt);
    ctx.fillStyle = COLOR.yellow; ctx.fillRect(-tX(o, 1220) + tX(o, 0), -5, (tX(o, WB) - tX(o, 0)), 10);
    ctx.restore();
    label(ctx, 'REPARTO DE PESOS', cgx, y + 84, COLOR.yellow, prog(t, bal + 0.4, bal + 0.9), { size: 24, spacing: 7, weight: 800, align: 'center' });
  }
  // Propulsión trasera: la rueda trasera se enciende.
  const rw = ease.out(prog(t, at(26, 1.5), at(26, 2.1)));
  if (rw > 0) {
    ctx.save(); ctx.globalAlpha = rw; ctx.strokeStyle = COLOR.red; ctx.lineWidth = 8;
    ctx.beginPath(); ctx.arc(tX(o, 0), tY(o, TR), TR * o.s + 8, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    label(ctx, 'TRACCIÓN TRASERA', tX(o, 0), tY(o, TR) - TR * o.s - 40, COLOR.red, rw, { size: 24, spacing: 7, weight: 800, align: 'center' });
  }
  label(ctx, 'ligero como una pluma', W - M, 240, DIM, prog(t, at(25, 0), at(25, 0.5)), { size: 40, spacing: 0, weight: 600, align: 'right' });
}

// Ficha de homologación: requisito de las 200 Stradale.
function sFicha(t, s0, s1) {
  bg(); dots(0.03);
  const u = ease.inOut(span(t, s0, s1));
  ctx.save();
  ctx.translate(1350, 560); ctx.rotate(lerp(-0.04, -0.015, u)); ctx.scale(lerp(1.04, 1.0, u), lerp(1.04, 1.0, u));
  ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = 50; ctx.shadowOffsetY = 20;
  const im = A.ficha, h = 900, w = h * im.width / im.height;
  ctx.globalAlpha = ease.out(prog(t, s0, s0 + 0.6));
  ctx.drawImage(im, -w / 2, -h / 2, w, h);
  ctx.restore();
  tag(t, 'FICHA DE HOMOLOGACIÓN · GRUPO B', M, 330, s0 + 0.2);
  lines(t, ['200 unidades', 'Stradale'], M, 450, 120, 120, s0 + 0.4, { maxW: 700 });
  label(ctx, 'ya fabricadas', M, 640, COLOR.paper, prog(t, at(29, 5.4), at(29, 5.9)), { size: 40, spacing: 0, weight: 700 });
  label(ctx, 'e inspeccionadas por la FIA', M, 700, DIM, prog(t, at(29, 6.4), at(29, 6.9)), { size: 40, spacing: 0, weight: 600 });
}

// «El reglamento permitía partir de un coche existente o construir un vehículo desde cero.»
function sTwoPaths(t, s0, s1) {
  bg(); dots(0.03);
  const cx = [560, 1360], y = 560;
  const pa = ease.outExpo(prog(t, s0 + 0.2, s0 + 0.9)), pb = ease.outExpo(prog(t, at(31, 3.0), at(31, 3.7)));
  // Coche existente: perfil de serie sólido.
  ctx.save(); ctx.globalAlpha = pa; ctx.translate(0, (1 - pa) * 60);
  drawMontecarlo(t, camAt(1150, 0, cx[0], y + 120, 0.17), {});
  ctx.restore();
  label(ctx, 'COCHE EXISTENTE', cx[0], y + 230, COLOR.paper, pa, { size: 28, spacing: 8, weight: 800, align: 'center' });
  // Desde cero: plano en blanco con retícula que traza un coche.
  ctx.save(); ctx.globalAlpha = pb; ctx.translate(0, (1 - pb) * 60);
  ctx.strokeStyle = 'rgba(127,180,221,0.25)'; ctx.lineWidth = 1;
  for (let x = cx[1] - 320; x <= cx[1] + 320; x += 40) { ctx.beginPath(); ctx.moveTo(x, y - 140); ctx.lineTo(x, y + 140); ctx.stroke(); }
  for (let yy = y - 140; yy <= y + 140; yy += 40) { ctx.beginPath(); ctx.moveTo(cx[1] - 320, yy); ctx.lineTo(cx[1] + 320, yy); ctx.stroke(); }
  drawL037(t, camAt(1500, 0, cx[1], y + 120, 0.15), { mode: 'wire', draw: ease.inOut(prog(t, at(31, 3.4), at(31, 5.4))), color: COLOR.blue, lw: 2 });
  ctx.restore();
  label(ctx, 'DESDE CERO', cx[1], y + 230, COLOR.paper, pb, { size: 28, spacing: 8, weight: 800, align: 'center' });
  label(ctx, 'o', W / 2, y + 20, DIM, pb, { size: 48, spacing: 0, weight: 600, align: 'center' });
  tag(t, 'EL REGLAMENTO PERMITÍA', W / 2, 250, s0 + 0.1, COLOR.yellow, { align: 'center' });
}

// El Beta Montecarlo: se conserva la célula central y se amputan las secciones delantera y trasera.
function sAmputate(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1150, 0, 980, 860, 0.36);
  const cell = ease.out(prog(t, at(32, 3.2), at(32, 4.0)));
  const cut = prog(t, at(33, -0.4), at(33, 0.6));
  const sep = 700 * ease.inOut(prog(t, at(33, 0.9), at(33, 2.4)));
  const fall = 600 * ease.inExpo(prog(t, at(33, 2.0), at(33, 3.4)));
  drawMontecarlo(t, o, { cut, sep, fall, cellHi: cell * (1 - prog(t, at(33, 0.6), at(33, 1.2))) });
  tag(t, 'LANCIA BETA MONTECARLO · DE SERIE', M, 200, s0 + 0.2);
  if (t < at(33, -0.3)) lines(t, ['Solo la célula central'], M, 300, 96, 88, at(32, 3.4), { exit: [at(33, -0.7), at(33, -0.3)] });
  else lines(t, ['Delante y detrás:', 'amputado'], M, 300, 96, 88, at(33, -0.2), { colors: [COLOR.paper, COLOR.red] });
}

// Dos subchasis tubulares de acero soldados a la célula.
function sFrames(t, s0, s1) {
  bg(); dots(0.025);
  const u = ease.inOut(span(t, s0, s1));
  const o = camAt(1300, 0, 1000, 900, lerp(0.4, 0.43, u));
  // Célula central conservada (silueta del habitáculo del Montecarlo).
  ctx.save(); ctx.beginPath(); ctx.rect(tX(o, CELL_X0 + 170), 0, (CELL_X1 - CELL_X0 + 300) * o.s, H); ctx.clip();
  drawL037(t, o, { mode: 'xray', bodyA: 0.12, wheelsA: 0 });
  ctx.restore();
  const pr = prog(t, s0 + 0.5, at(35, 4.0)), pf = prog(t, s0 + 1.0, at(35, 4.6));
  drawTubes(o, FRAME_R, pr, { steel: true, lw: 6, weld: 1 });
  drawTubes(o, FRAME_F, pf, { steel: true, lw: 6, weld: 1 });
  drawNodes(o, FRAME_R, ease.out(prog(t, at(35, 4.0), at(35, 4.6))));
  drawNodes(o, FRAME_F, ease.out(prog(t, at(35, 4.6), at(35, 5.2))));
  tag(t, 'EN SU LUGAR', M, 200, s0 + 0.2);
  lines(t, ['Dos subchasis tubulares', 'de acero'], M, 300, 96, 88, s0 + 0.4, { maxW: 1300 });
}

// Doble triángulo con recorridos gigantescos (vista frontal).
function sWishbone(t, s0, s1) {
  bg(); dots(0.03);
  const ap = ease.out(prog(t, s0, s0 + 0.5));
  const ph = Math.max(0, t - s0 - 0.6);
  const travel = 120 * Math.sin(ph * 2.2) * ease.inOut(clamp(ph / 1.2));
  drawWishbone(t, { cx: 1180, cy: 600, s: 0.85, travel, a: ap, arcs: ease.out(prog(t, s0 + 0.8, s0 + 1.6)) });
  dimV(1560, 600 - 160 * 0.85, 600 + 160 * 0.85, ease.out(prog(t, s0 + 1.2, s0 + 1.8)), 'RECORRIDO');
  tag(t, 'SUSPENSIÓN', M, 400, s0 + 0.15);
  lines(t, ['Doble', 'triángulo'], M, 520, 120, 120, s0 + 0.3, { maxW: 600 });
  label(ctx, 'recorridos gigantescos', M, 700, DIM, prog(t, s0 + 1.0, s0 + 1.5), { size: 40, spacing: 0, weight: 600 });
}

// Motor: de transversal (Montecarlo) a longitudinal (037), en planta.
function sEngineRot(t, s0, s1) {
  bg(); dots(0.03);
  const P = planT(1080, 560, 0.24);
  const rot = 1 - ease.inOut(prog(t, s0 + 0.5, s0 + 2.0));
  drawPlanCar(t, P, { kind: 'lancia', livery: false, engineRot: rot, hl: 1, a: ease.out(prog(t, s0, s0 + 0.5)) });
  const lon = t > s0 + 1.4;
  tag(t, 'MOTOR', M, 260, s0 + 0.1);
  label(ctx, lon ? 'longitudinal' : 'transversal', M, 360, lon ? COLOR.paper : DIM, 1, { size: 64, spacing: 0, weight: 800 });
  label(ctx, 'no transversal como en el original', M, 430, DIM, prog(t, at(36, 0.1), at(36, 0.6)), { size: 34, spacing: 0, weight: 600 });
}

// Pininfarina: fibra de vidrio reforzada con Kevlar.
function sKevlar(t, s0, s1) {
  bg();
  drawWeave(t, { x: 980, y: 0, w: 940, h: H, p: prog(t, s0 + 0.1, s0 + 2.6), cell: 46 });
  const g = ctx.createLinearGradient(980, 0, 1260, 0);
  g.addColorStop(0, 'rgba(11,12,14,1)'); g.addColorStop(1, 'rgba(11,12,14,0)');
  ctx.fillStyle = g; ctx.fillRect(980, 0, 280, H);
  tag(t, 'CARROCERÍA DE PININFARINA', M, 430, s0 + 0.1);
  lines(t, ['Fibra de vidrio', 'y Kevlar'], M, 550, 120, 116, s0 + 0.3, { maxW: 800 });
  label(ctx, 'reforzada con Kevlar', M, 740, DIM, prog(t, at(38, 1.6), at(38, 2.1)), { size: 40, spacing: 0, weight: 600 });
}

// La cáscara en tres piezas: delantera, central y trasera se levantan y descubren el prototipo.
function sExplode(t, s0, s1) {
  bg(); dots(0.025);
  const o = camAt(1220, 0, 1000, 960, 0.36);
  const ex = ease.inOut(prog(t, s0 + 1.0, s0 + 2.8));
  // Debajo: el prototipo de carreras (bastidor, motor, caja).
  ctx.save(); ctx.globalAlpha = ease.out(prog(t, s0 + 1.2, s0 + 2.2));
  drawTubes(o, FRAME_R, 1, { steel: true, lw: 5 });
  drawTubes(o, FRAME_F, 1, { steel: true, lw: 5 });
  drawTubes(o, CAGE, 1, { lw: 3, color: 'rgba(232,233,230,0.55)' });
  drawEngineSide(t, o, { volumex: 1, gearbox: 1 });
  drawCabinSide(o, 0.8);
  ctx.restore();
  wheelsMM(o, {});
  // Tres piezas de carrocería: cortes en x = 560 y x = 2110.
  const parts = [[-700, 560, -260, 260], [560, 2110, 0, 360], [2110, 3700, 260, 260]];
  parts.forEach(([x0, x1, dx, dy], i) => {
    const k = clamp(ex * 1.25 - i * 0.12);
    ctx.save();
    ctx.translate(dx * k * o.s, -dy * k * o.s);
    ctx.beginPath(); ctx.rect(tX(o, x0), 0, (x1 - x0) * o.s, H); ctx.clip();
    ctx.globalAlpha = lerp(1, 0.9, k);
    drawL037(t, o, { mode: 'solid', livery: 'martini', shadow: 1 - k, wheelsA: 0 });
    ctx.restore();
  });
  // Etiquetas de las piezas.
  const lp = prog(t, s0 + 2.6, s0 + 3.2);
  label(ctx, 'TRASERA', tX(o, -70 - 260), tY(o, 1014 + 260 + 110), COLOR.yellow, lp, { size: 22, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'CENTRAL', tX(o, 1335), tY(o, 1172 + 360 + 110), COLOR.yellow, lp, { size: 22, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'DELANTERA', tX(o, 2950 + 260), tY(o, 812 + 260 + 110), COLOR.yellow, lp, { size: 22, spacing: 6, weight: 800, align: 'center' });
  tag(t, 'UNA CÁSCARA DESMONTABLE', M, 170, s0 + 0.2);
  lines(t, ['En tres piezas'], M, 270, 96, 88, s0 + 0.4);
}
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
// ---------------------------------------------------------------------------
// Montaje: [inicio, plano, transición de entrada]. Los cortes caen una décima antes de la frase que ilustran.
const SHOTS = [
  [0, sIdent],
  [cut(1), kClip({ seg: 'salida', from: 0.0, z: [1.02, 1.08], fy: 0.5 }), 'dissolve'],
  [cut(3), sRulebook, 'wipe'],
  [cut(4), s1982, 'slices'],
  [cut(6), s200, 'cube'],
  [cut(8), kPhoto3({ img: 'quattro', tag: 'AUDI · PEUGEOT', title: ['Fabricar 200 coches:', 'un trámite industrial'], tt: at(9, -0.2), size: 100, pos: 'top', y0: 250, fx: 0.5, fy: 0.45, yaw: [0.05, -0.03] }), 'whip'],
  [cut(10), sPlanVs, 'cubeV'],
  [cut(12), sSentence, 'slices'],
  [cut(14), kPhoto3({ img: 'cutaway', tag: 'LAS ENTRAÑAS MECÁNICAS', title: ['Y los secretos', 'de despacho'], tt: at(14, 2.0), size: 100, fx: 0.55, fy: 0.5, dark: 0.45, yaw: [-0.06, 0.03] }), 'wipe'],
  [cut(15), sHero, 'dissolve'],
  // La apuesta.
  [cut(16), kClip({ seg: 'tierra', from: 0.2, tag: 'PRINCIPIOS DE LOS AÑOS 80', title: ['Un terremoto', 'tecnológico'], tt: at(17, -0.2), size: 110 }), 'wipe'],
  [cut(18), sAWD, 'cube'],
  [cut(20), kPhoto3({ img: 'fabrica', tag: 'TURÍN', title: ['Cesare Fiorio', 'Sergio Limone'], tt: at(21, -0.6), size: 104, fx: 0.5, fy: 0.55, dark: 0.45, yaw: [0.05, -0.02], label: 'y el brillante ingeniero', labelT: at(21, 1.4) }), 'whip'],
  [at(21, 3.9), sYears, 'slices'],
  [cut(23), kType({ title: ['Su apuesta', 'fue radical'], size: 150, tt: at(23, -0.1) }), 'cubeV'],
  [cut(24), sMidEngine, 'fly'],
  [cut(27), kClip({ seg: 'siete', from: 0.0, speed: 0.85, tag: 'EN ASFALTO', title: ['Agilidad quirúrgica'], tt: at(27, 1.6), size: 110, z: [1.04, 1.1] }), 'whip'],
  [at(27, 4.3), kClip({ seg: 'publico', from: 0.0, title: ['Potencia instantánea'], tt: at(27, 5.6), size: 110 }), 'dissolve'],
  [cut(28), kType({ title: ['Un obstáculo', 'monumental'], size: 150, tt: at(28, 0.1), colors: [COLOR.paper, COLOR.red] }), 'slices'],
  [cut(29), sFicha, 'cube'],
  [at(29, 7.6), kPhoto3({ img: 'stradaleRoja', tag: 'STRADALE · DE CALLE', title: ['Antes de inscribir', 'el coche'], tt: at(29, 7.9), size: 100, fx: 0.5, fy: 0.4, dark: 0.35, yaw: [-0.05, 0.03] }), 'whip'],
  // El chasis.
  [cut(30), kPhoto3({ img: 'cascaron', tag: 'EL PRIMER TRUCO', title: ['La propia', 'estructura'], tt: at(30, 0.4), size: 120, fx: 0.55, fy: 0.5, dark: 0.45, yaw: [0.05, -0.03] }), 'wipe'],
  [cut(31), sTwoPaths, 'cube'],
  [cut(32), sAmputate, 'dissolve'],
  [cut(34), sFrames, 'fly'],
  [at(35, 5.3), kClip({ seg: 'bastidor', from: 0.0, tag: 'EL 037 AL DESNUDO', title: ['Acero tubular'], tt: at(35, 5.6), size: 100 }), 'whip'],
  [at(35, 8.4), sWishbone, 'slices'],
  [cut(36, 0.9), sEngineRot, 'cubeV'],
  [cut(37), sKevlar, 'wipe'],
  [cut(39), sExplode, 'dissolve'],
  [at(39, 5.0), kPhoto3({ img: 'capotasAbiertas', tag: 'BAJO LA APARIENCIA DE UN DEPORTIVO MATRICULABLE', title: ['Un prototipo de', 'carreras puro'], tt: at(39, 5.3), size: 104, fx: 0.5, fy: 0.5, dark: 0.4, yaw: [-0.05, 0.03] }), 'whip'],
  // El motor.
  [cut(40), kClip({ seg: 'volumex', from: 0.0, tag: 'BAJO LA TAPA DEL MOTOR', title: ['La verdadera', 'obra maestra'], tt: at(40, 0.4), size: 110 }), 'wipe'],
  [cut(41), kClip({ seg: 'humo', from: 0.0, speed: 0.9, tag: 'CONTROLAR EL SOBREVIRAJE', title: ['Más de 300 CV', 'atrás'], tt: at(41, 3.0), size: 110, colors: [COLOR.paper, COLOR.red] }), 'cube'],
  [cut(42), sLag, 'slices'],
  [at(42, 4.6), sRoots, 'fly'],
  // Los números.
  [cut(44), kType({ title: ['Los números', 'del reglamento'], size: 150, tt: at(44, 0.0) }), 'wipe'],
  [at(45, 1.0), sFactor, 'cube'],
  [cut(46), sWeight, 'slices'],
  [cut(48), kClip({ seg: 'totip', from: 0.3, tag: 'FRENTE AL AUDI QUATTRO', title: ['Toda la ventaja', 'de agilidad, arruinada'], tt: at(48, 0.6), size: 100 }), 'whip'],
  [cut(49), kStat({ tag: 'CATEGORÍA DE PESO PLUMA', value: (t) => 960 * ease.outExpo(prog(t, at(49, 1.6), at(49, 2.8))), unit: 'kilos', unitT: at(49, 2.4), digits: 3, label: 'el peso que había que conservar', labelT: at(49, 2.9) }), 'cubeV'],
  [cut(50), (t, s0, s1) => sMath(t, s0, s1, { t1: at(50, 2.6), t2: at(51, 0.3) }), 'slices'],
  [cut(52), (t, s0, s1) => sRuler(t, s0, s1, { value: 2793, appearT: at(52, 0.2), title: ['Encajado', 'milimétricamente'] }), 'cube'],
  [cut(53), sBore, 'wipe'],
  [cut(56), (t, s0, s1) => sRuler(t, s0, s1, { value: 2955, appearT: at(56, 0.2), title: ['2.111 cc × 1,4', 'superaban el umbral'], over: true }), 'slices'],
  [cut(58), sPiston, 'cubeV'],
  [at(59, 6.4), sEvoluzione, 'whip'],
  [at(59, 10.6), sPower, 'cube'],
  // El recuento.
  [cut(62), kClip({ seg: 'garaje', from: 0.0, speed: 0.62, tag: 'LA VISITA DE LOS COMISARIOS', title: ['Contar físicamente', 'los 200 coches'], tt: at(63, 3.6), size: 104 }), 'wipe'],
  [cut(64), sHalf, 'dissolve'],
  [cut(65), kPhoto3({ img: 'stradaleRoja', tag: 'LA LEYENDA DEL AUTOMOVILISMO ITALIANO', title: ['Su punto álgido'], tt: at(65, 1.6), size: 120, fx: 0.62, fy: 0.42, dark: 0.5, yaw: [0.05, -0.03], gray: true }), 'whip'],
  [cut(66), sChoreo, 'fly'],
  [cut(68), sHangar1, 'cube'],
  [cut(69), sLunch, 'dissolve'],
  [cut(71), sConvoy, 'dissolve'],
  [cut(73), sPlates, 'slices'],
  [cut(74), sHangar2, 'cubeV'],
  [cut(77), sEmpty, 'wipe'],
  // La zona gris.
  [cut(79), kType({ title: ['La zona gris', 'del reglamento'], size: 150, tt: at(79, 0.2), colors: [COLOR.steel, COLOR.paper] }), 'slices'],
  [cut(81), sHeat, 'cube'],
  [cut(82), kPhoto3({ img: 'motorRojo', tag: 'EL VANO MOTOR CENTRAL', title: ['Sin espacio para', 'un intercooler enorme'], tt: at(82, 0.6), size: 96, fx: 0.5, fy: 0.5, dark: 0.45, yaw: [-0.05, 0.03] }), 'whip'],
  [cut(83), sKnock, 'slices'],
  [cut(84), kType({ title: ['¿La solución?'], size: 170, tt: at(84, 0.0), stripes: true }), 'cubeV'],
  [cut(85), sOptional, 'wipe'],
  [cut(86), sWater, 'dissolve'],
  [cut(89), sAdvance, 'cube'],
  [cut(91), sZF, 'slices'],
  // 1983.
  [cut(93), sRecap, 'wipe'],
  [cut(96), kPhoto3({ img: 'sanremo', tag: 'DESAFIANDO A LA TRACCIÓN TOTAL', title: ['Contra todo pronóstico'], tt: at(96, 0.6), size: 110, fx: 0.5, fy: 0.55, dark: 0.35, yaw: [0.05, -0.02] }), 'whip'],
  [cut(97), kPhoto3({ img: 'campeones', tag: '1983', title: ['Campeón del Mundo', 'de Constructores'], tt: at(97, 0.6), size: 110, fx: 0.5, fy: 0.35, dark: 0.45, yaw: [-0.05, 0.03] }), 'cube'],
  [cut(98), sLastRWD, 'slices'],
  [cut(99), sTriad, 'cubeV'],
  // Cierre.
  [cut(101), kPhoto3({ img: 'acropolis', tag: 'LANCIA RALLY 037', title: ['En el automovilismo', 'de élite'], tt: at(101, 2.4), size: 104, fx: 0.5, fy: 0.5, dark: 0.35, yaw: [-0.05, 0.03] }), 'wipe'],
  [cut(102), sWallPlan, 'dissolve'],
  [cut(104), kClip({ seg: 'final', from: 0.0, speed: 0.93, title: ['Uno de los coches', 'más puros'], tt: at(106, 0.4), size: 110, z: [1.02, 1.06] }), 'dissolve'],
  [cut(107), sChannel, 'dissolve'],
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
export const HITS = [cut(16), cut(30), cut(40), cut(44), cut(62), cut(79), cut(93), cut(101)];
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
