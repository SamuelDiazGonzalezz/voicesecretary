// ---------------------------------------------------------------------------
// Tráiler: los mismos modelos y planos 3D del documental, encuadrados en vertical a pantalla completa.
const RPS = 2 * Math.PI;
const T_ = CUTS;

const word = (t, str, y, t0, t1, size = 150, color = COLOR.paper) => lines(t, [str], W / 2, y, 0, size, t0, { align: 'center', maxW: W - 120, weight: 900, color, exit: [t1 - 0.3, t1] });
const small = (t, str, y, t0, color = COLOR.yellow) => label(ctx, str, W / 2, y, color, prog(t, t0, t0 + 0.35), { size: 46, spacing: 9, weight: 800, align: 'center' });
// Degradados arriba y abajo para que el texto se lea sobre el metal.
function shade(top = 0.7, bot = 0.8) {
  for (const [y0, y1, a] of [[0, 620, top], [H, H - 820, bot]]) {
    const g = ctx.createLinearGradient(0, y0, 0, y1); g.addColorStop(0, `rgba(11,12,14,${a})`); g.addColorStop(1, 'rgba(11,12,14,0)');
    ctx.fillStyle = g; ctx.fillRect(0, Math.min(y0, y1), W, Math.abs(y1 - y0));
  }
}
const v3D = (o) => (t, s0, s1) => {
  studio(); G.off = o.off ?? [0, 0];
  if (o.car) rigCar(o.car(t, s0, s1)); else rig(o.state(t, s0, s1));
  o.cam(t, s0, s1);
  draw3D({ bloom: o.bloom ?? 0.3 });
  vignette(ctx, 0, 0, W, H, 0.35);
  shade(o.top, o.bot);
  o.over?.(t, s0, s1);
};

// Faros encendidos: destello cálido sobre cada óptica, solo si mira a cámara.
const _lp = new THREE.Vector3();
function headlights(k) {
  if (k <= 0) return;
  ctx.save(); ctx.globalCompositeOperation = 'screen';
  for (const l of G.car.lamps) {
    l.getWorldPosition(_lp); const dx = _lp.x - G.cam.position.x, dist = _lp.distanceTo(G.cam.position), face = clamp((dx / dist - 0.25) / 0.4); if (face <= 0) continue;
    const [x, y] = proj(_lp), r = clamp(9000 / dist, 26, 230), a = k * face;
    for (const [m, c] of [[3.4, `rgba(255,214,150,${0.30 * a})`], [1.25, `rgba(255,238,208,${0.85 * a})`], [0.55, `rgba(255,255,250,${a})`]]) {
      const g = ctx.createRadialGradient(x, y, 0, x, y, r * m); g.addColorStop(0, c); g.addColorStop(1, 'rgba(255,220,170,0)'); ctx.fillStyle = g; ctx.fillRect(x - r * m, y - r * m, 2 * r * m, 2 * r * m);
    }
  }
  ctx.restore();
}

// 1. El motor abierto en marcha: pistones, válvulas y cigüeñal.
const tBlock = v3D({
  top: 0.5,
  state: (t, s0) => ({ crank: integ(t, s0, (x) => lerp(1.0, 2.6, prog(x, 0, 2.5)) * RPS), flash: 1, cut: { eng: 0 }, vis: { vx: false, tb: false, pipes: false, covers: false }, ap: 5, heat: 0 }),
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [15, 6, 0], 0.5, 0.2, 74, 34), ok(s0 + 1.1, [8, 4, 0], 0.32, 0.24, 98, 34), ok(s1 + 0.3, [0, 2, 0], 0.62, 0.3, 172, 34)]),
});
// 2. El coche: se encienden los faros.
const tCar = v3D({
  bloom: 0.2, top: 0.35,
  car: (t, s0) => ({ lights: ease.inOut(prog(t, s0 + 0.15, s0 + 0.5)), expo: lerp(0.2, 0.58, ease.inOut(prog(t, s0 + 0.1, s0 + 0.9))), ap: 3 }),
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [-46, -14, 10], -1.36, 0.05, 165, 34), ok(s1 + 0.3, [0, -12, 0], -1.16, 0.14, 420, 34)]),
  over: (t, s0) => headlights(ease.out(prog(t, s0 + 0.25, s0 + 0.4)) * (0.75 + 0.25 * ease.out(prog(t, s0 + 0.55, s0 + 0.7)))),
});
// 3. La carrocería se vuelve transparente y la cámara entra hasta el motor.
const tXray = v3D({
  top: 0.35,
  car: (t, s0) => { const x = ease.inOut(prog(t, s0 + 0.2, s0 + 1.2)); return { xray: x, expo: lerp(0.55, 0.95, x), ap: 3, engine: { crank: t * 7, tb: t * 9, heat: 0.7, vis: { cables: false } } }; },
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [12, -8, 0], 1.12, 0.2, 420, 34), ok(s0 + 1.3, [32, -10, 0], 1.1, 0.3, 270, 34), ok(s1 + 0.3, [56, -14, 0], 0.8, 0.4, 122, 34)]),
});
// 4. Compresor volumétrico: los rotores.
const tRoots = v3D({
  state: (t, s0) => ({ crank: integ(t, s0, () => 6), clutch: 1, cut: { vxr: VX.x1 - 2.5 }, floor: false, flows: { rotor: [t * 0.7, 1], rotor2: [t * 0.7 + 0.1, 1] }, vis: { eng: false, tb: false, pipes: false, stand: false, cables: false }, ap: 4 }),
  cam: (t, s0, s1) => orbit([-14, VX.cy, VX.cz], lerp(0.95, 1.4, ease.out(span(t, s0, s1 + 0.3))), 0.18, lerp(92, 80, ease.out(span(t, s0, s1 + 0.3))), 34),
  over: (t, s0, s1) => { small(t, 'COMPRESOR', 322, s0 + 0.12); word(t, 'VOLUMEX', 470, s0 + 0.15, s1 + 0.4); },
});
// 5. Turbo: la turbina se pone al rojo.
const tTurbo = v3D({
  state: (t, s0) => ({ tb: integ(t, s0, (x) => lerp(3, 15, prog(x, s0, s0 + 1.2))), heat: lerp(0.35, 1, prog(t, s0, s0 + 1.1)), vis: { eng: false, vx: false, pipes: false, stand: false, cables: false }, floor: false, cut: { tb: TB.x }, ap: 4 }),
  cam: (t, s0, s1) => orbit([TB.x, TB.y - 1, (TB.zc + TB.zt) / 2], lerp(0.95, 1.4, ease.out(span(t, s0, s1 + 0.3))), 0.2, lerp(112, 98, ease.out(span(t, s0, s1 + 0.3))), 34),
  over: (t, s0, s1) => { small(t, 'TURBO', 322, s0 + 0.12, COLOR.fire); word(t, 'KKK', 470, s0 + 0.15, s1 + 0.4); },
});
// 6. El conjunto en rayos X, con el aire y el escape en marcha.
const tFlow = v3D({
  top: 0.4,
  state: (t, s0) => ({ crank: integ(t, s0, () => 1.4 * RPS), tb: integ(t, s0, () => 6 * RPS), clutch: 1, ap: 3, xray: ease.inOut(prog(t, s0 - 0.1, s0 + 0.5)), flows: circuit(t, { amt: prog(t, s0, s0 + 0.5), speed: 0.8, exh: 1 }), heat: 0.8 }),
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [-16, -2, 16], 0.25, 0.26, 130, 34), ok(s1 + 0.3, [16, 2, 4], 1.05, 0.36, 210, 34)]),
});
// 7. El escape alimenta la turbina.
const tFire = v3D({
  top: 0.4,
  state: (t, s0) => ({ crank: integ(t, s0, () => 2.0 * RPS), tb: integ(t, s0, () => 9 * RPS), clutch: 1, ap: 5, xray: { all: 0, tubeEx: 1 }, cut: { tb: TB.x }, vis: { standTop: false, hide: ['cout', 'tin', 'icout'] },
    flows: { ...Object.fromEntries([0, 1, 2, 3].map((i) => ['ex' + i, [t * 1.0 + i * 0.17, 1]])), tbin: [t * 1.0, 1], tbspin: [t * 1.6, 1], down: [t * 0.9, 1] }, heat: 1, flash: 0 }),
  cam: (t, s0, s1) => camKeys(t, [ok(s0, [22, 4, -20], 2.2, 0.32, 112, 34), ok(s1 + 0.3, [TB.x, TB.y, TB.zt], 1.75, 0.16, 62, 34)]),
});
// 8. Sale disparado: la cámara a ras de suelo y el coche que se le echa encima y pasa.
// Se mueve la cámara, no el coche, para que las sombras y los reflejos del estudio no cambien.
const launchX = (t, s0, s1) => lerp(300, -215, prog(t, s0, s1 - 0.05) ** 2.6);
const tLaunch = v3D({
  bloom: 0.22, top: 0.3,
  car: (t, s0, s1) => { const x = launchX(t, s0, s1); return { lights: 1, expo: 0.62, ap: 2, roll: -(x - 300) / 11 }; },
  cam: (t, s0, s1) => { const x = launchX(t, s0, s1); setCam([-175 - x, -26, 74], [Math.max(x - 70, -190) - x, -12, 0], 46); },
  over: () => headlights(1),
});
// 9. La imagen del cliente, a pantalla completa.
function tEnd(t, s0) {
  const z = lerp(1.1, 1, ease.outExpo(prog(t, s0, s0 + 0.55)));
  ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, W, H);
  if (A.fin) ctx.drawImage(A.fin, W / 2 - W * z / 2, H / 2 - H * z / 2, W * z, H * z);
}

const SHOTS = [
  [T_.block, tBlock], [T_.car, tCar, 'whip'], [T_.xray, tXray, 'dissolve'], [T_.roots, tRoots, 'whip'], [T_.turbo, tTurbo, 'whip'],
  [T_.flow, tFlow, 'dissolve'], [T_.fire, tFire, 'dissolve'], [T_.launch, tLaunch, 'whip'], [END, tEnd],
];
export const CLIP_USE = [];

// --- Subtítulos del canal: una o dos palabras, blancas, en mayúsculas y con resplandor. --------------------------------
// El reparto es a mano para no partir nombres («Grupo B», «Delta S4»); los tiempos salen de las sílabas de cada frase.
const SPLIT = {
  0: 'El motor|más loco|del Grupo B', 3: 'Pocos coches|nacieron de|una contradicción|física|tan violenta|como el|Lancia Delta S4',
  13: 'La solución|de Turín|fue no|renunciar|a ninguno', 63: 'El Delta S4|salía de las|curvas lentas|como si le|hubieran|disparado|desde|un cañón',
};
// Arranques medidos en la onda de la voz donde el reparto por sílabas se adelantaba (índice de grupo: segundos).
const ONSET = { 3: { 3: 2.05, 4: 2.52, 5: 3.3, 6: 3.65 }, 63: { 1: 1.25, 2: 1.93, 3: 2.75, 4: 3.15, 5: 3.5 } };
const syl = (w) => Math.max(1, (w.toLowerCase().replace('s4', 'esecuatro').match(/[aeiouáéíóúü]+/g) ?? []).length) + 0.4 * w.split(' ').length;
const SUBS = VO.flatMap((c) => {
  const g = SPLIT[c.i].split('|'), k = g.map(syl), tot = k.reduce((a, b) => a + b, 0);
  let t = c.start;
  const st = g.map((w, i) => { const r = c.start + (ONSET[c.i]?.[i] ?? t - c.start); t += (c.end - c.start) * k[i] / tot; return r; });
  return g.map((w, i) => [st[i], st[i + 1] ?? c.end, w]);
});
function subtitles(t) {
  const s = SUBS.find(([a, b]) => t >= a && t < b); if (!s || t >= END) return;
  const str = s[2].toUpperCase().replace(/[.,;:]+$/, '');
  const p = ease.outExpo(prog(t, s[0], s[0] + 0.14)), z = lerp(0.86, 1, p);
  ctx.save(); ctx.translate(W / 2, 1500); ctx.scale(z, z); ctx.globalAlpha = clamp(p * 1.6);
  const size = Math.min(124, fitSize(ctx, str, (px) => FONT.display(900, px), W - 130, 124));
  ctx.font = FONT.display(900, size); ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.letterSpacing = '2px';
  ctx.fillStyle = '#fff'; ctx.shadowColor = 'rgba(255,255,255,0.85)'; ctx.shadowBlur = 38; ctx.fillText(str, 0, 0);
  ctx.shadowColor = 'rgba(0,0,0,0.75)'; ctx.shadowBlur = 8; ctx.shadowOffsetY = 4; ctx.fillText(str, 0, 0);
  ctx.restore();
}
