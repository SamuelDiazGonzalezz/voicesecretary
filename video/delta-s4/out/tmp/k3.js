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
