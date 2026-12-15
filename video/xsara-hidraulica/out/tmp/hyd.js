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
