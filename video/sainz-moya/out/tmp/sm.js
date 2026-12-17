// ---------------------------------------------------------------------------
// Piezas de este documental: la tele antigua con el onboard dentro, el mapa del mundo con los rallies, los contadores
// y la jaula vista desde arriba.

// --- La tele antigua (PNG del cliente, 1240×1270, pantalla 4:3 transparente en x 117-1103, y 133-884) -------------
const TV = { w: 1240, h: 1270, sx: 117, sy: 133, sw: 986, sh: 751 };
// crt: encendido del tubo (0 apagado → 1 imagen completa); press: el interruptor pulsado; led: el piloto rojo.
function drawTV(seg, local, cx, cy, hpx, { a = 1, power = 1, crt = 1, press = 0, led = 0 } = {}) {
  const s = hpx / TV.h, x0 = cx - (TV.w * s) / 2, y0 = cy - hpx / 2;
  const scr = { x: x0 + TV.sx * s, y: y0 + TV.sy * s, w: TV.sw * s, h: TV.sh * s };
  ctx.save(); ctx.globalAlpha *= a;
  // Sombra en el suelo y un halo muy tenue detrás, como una tele encendida en una habitación a oscuras.
  ctx.save(); ctx.globalAlpha *= 0.55; ctx.filter = 'blur(30px)'; ctx.fillStyle = '#000'; ctx.beginPath(); ctx.ellipse(cx, y0 + hpx * 0.985, TV.w * s * 0.48, 22 * s * 3, 0, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  ctx.save(); ctx.globalAlpha *= 0.16 * power; const gl = ctx.createRadialGradient(scr.x + scr.w / 2, scr.y + scr.h / 2, 10, scr.x + scr.w / 2, scr.y + scr.h / 2, scr.w * 1.1);
  gl.addColorStop(0, 'rgba(190,205,220,1)'); gl.addColorStop(1, 'rgba(190,205,220,0)'); ctx.fillStyle = gl; ctx.fillRect(scr.x - scr.w, scr.y - scr.h, scr.w * 3, scr.h * 3); ctx.restore();
  // La imagen: el onboard a 4:3, con un poco de tubo (bordes más oscuros, líneas muy finas y un reflejo de cristal).
  ctx.fillStyle = '#050506'; ctx.fillRect(scr.x, scr.y, scr.w, scr.h);
  const fr = A.clips?.[seg];
  // Encendido de tubo: primero una línea horizontal que se abre a lo ancho, luego la imagen se abre en vertical desde
  // esa línea, con un destello blanco que se apaga.
  const lineP = clamp(crt / 0.3), openP = ease.outExpo(clamp((crt - 0.3) / 0.7));
  ctx.save();
  if (crt < 1) { const bh = Math.max(2, scr.h * openP); ctx.beginPath(); ctx.rect(scr.x, scr.y + (scr.h - bh) / 2, scr.w, bh); ctx.clip(); }
  if (fr && power > 0 && crt > 0.3) {
    const f = clamp(local * CLIP_FPS, 0, CLIP_N[seg] - 1), k = Math.floor(f);
    ctx.save(); ctx.globalAlpha *= power;
    if (fr[k]) drawCover(ctx, fr[k], scr.x, scr.y, scr.w, scr.h, { zoom: 1.02 });
    ctx.restore();
    ctx.save(); ctx.globalAlpha *= 0.07 * power; ctx.fillStyle = '#000';
    for (let y = scr.y; y < scr.y + scr.h; y += 3) ctx.fillRect(scr.x, y, scr.w, 1);
    ctx.restore();
  }
  if (crt > 0.3 && crt < 1) { ctx.fillStyle = `rgba(235,242,250,${0.85 * (1 - openP)})`; ctx.fillRect(scr.x, scr.y, scr.w, scr.h); }
  ctx.restore();
  if (crt > 0 && crt <= 0.32) {
    const lw = scr.w * ease.outExpo(lineP), ly = scr.y + scr.h / 2;
    ctx.save(); ctx.shadowColor = 'rgba(220,235,255,0.9)'; ctx.shadowBlur = 18; ctx.fillStyle = '#F4F8FF'; ctx.fillRect(scr.x + (scr.w - lw) / 2, ly - 2, lw, 4); ctx.restore();
  }
  vignette(ctx, scr.x, scr.y, scr.w, scr.h, 0.7);
  ctx.save(); const gg = ctx.createLinearGradient(scr.x, scr.y, scr.x + scr.w * 0.6, scr.y + scr.h * 0.6);
  gg.addColorStop(0, 'rgba(255,255,255,0.10)'); gg.addColorStop(0.45, 'rgba(255,255,255,0.02)'); gg.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = gg; ctx.fillRect(scr.x, scr.y, scr.w, scr.h); ctx.restore();
  ctx.drawImage(A.tv, x0, y0, TV.w * s, hpx);
  // Interruptor (x 1097-1212, y 1079-1122 en el PNG) y piloto rojo (x 977-1000, y 1118-1126).
  if (press > 0) { ctx.save(); ctx.fillStyle = `rgba(0,0,0,${0.35 * press})`; ctx.fillRect(x0 + 1099 * s, y0 + 1081 * s, 111 * s, 40 * s); ctx.fillStyle = `rgba(255,255,255,${0.12 * (1 - press)})`; ctx.fillRect(x0 + 1099 * s, y0 + (1081 + 3 * press) * s, 111 * s, 3 * s); ctx.restore(); }
  if (led > 0) { ctx.save(); ctx.globalAlpha *= led; ctx.shadowColor = 'rgba(255,60,40,1)'; ctx.shadowBlur = 14; ctx.fillStyle = '#FF4A36'; ctx.fillRect(x0 + 979 * s, y0 + 1118 * s, 20 * s, 7 * s); ctx.restore(); }
  ctx.restore();
}
// Centro de la pantalla de la tele dibujada en (cx, cy) con altura hpx, para acercar la cámara a su interior.
const tvScreenCenter = (cx, cy, hpx) => { const s = hpx / TV.h; return [cx - (TV.w * s) / 2 + (TV.sx + TV.sw / 2) * s, cy - hpx / 2 + (TV.sy + TV.sh / 2) * s, TV.sw * s, TV.sh * s]; };
// Plano de entrada: la tele apagada, se pulsa el interruptor, el tubo se enciende y la cámara se va metiendo en la
// pantalla hasta llenar el cuadro con el onboard.
const kTVIntro = (o) => { const ON = o.on ?? 0.6, f = (t, s0, s1) => {
  bg('#08090B');
  const press = ease.out(prog(t, s0 + ON - 0.08, s0 + ON + 0.06)) * (1 - ease.out(prog(t, s0 + ON + 0.25, s0 + ON + 0.45)));
  const led = ease.out(prog(t, s0 + ON + 0.05, s0 + ON + 0.2));
  const crt = prog(t, s0 + ON + 0.15, s0 + ON + 1.0);
  const cx = W / 2, cy = H / 2 - 22, h = o.h ?? 920;
  const [scx, scy, sw] = tvScreenCenter(cx, cy, h);
  const zEnd = W / sw * 1.02;
  const k = ease.inOut(prog(t, s0 + ON + 1.1, s1 - 0.15));
  const z = lerp(1, zEnd, k);
  ctx.save();
  ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-lerp(W / 2, scx, Math.min(1, k * 1.6)), -lerp(H / 2, scy, Math.min(1, k * 1.6)));
  drawTV(o.seg, Math.max(0, (o.from ?? 0) + (t - s0 - f.delay) * (o.speed ?? 1)), cx, cy, h, { crt, press, led });
  ctx.restore();
  if (o.tag) { ctx.save(); ctx.globalAlpha = 1 - ease.out(prog(t, s0 + ON + 2.0, s0 + ON + 2.8)); tag(t, o.tag, M, H - 36, s0 + ON + 1.0, COLOR.yellow); ctx.restore(); }
}; f.seg = o.seg; f.from = o.from ?? 0; f.speed = o.speed ?? 1; f.delay = ON + 0.5; return f; };
// Plano de tele: la tele grande en el centro, con un empuje lento de cámara; el sonido del onboard entra por CLIP_USE.
const kTV = (o) => { const f = (t, s0, s1) => {
  bg('#08090B');
  const u = span(t, s0, s1);
  const on = ease.out(prog(t, s0, s0 + 0.5));
  ctx.save(); zoomAbout(lerp(o.z0 ?? 1.0, o.z1 ?? 1.06, ease.inOut(u)), W / 2, H / 2 - 20);
  drawTV(o.seg, (o.from ?? 0) + (t - s0) * (o.speed ?? 1), W / 2, H / 2 - 22, o.h ?? 920, { power: on });
  ctx.restore();
  if (o.tag) tag(t, o.tag, M, H - 36, s0 + 0.8, COLOR.yellow);
}; f.seg = o.seg; f.from = o.from ?? 0; f.speed = o.speed ?? 1; return f; };

// --- Mapa del mundo ----------------------------------------------------------------------------------------------
// view: { lon, lat, span } centro y anchura en grados; rect: zona de pantalla. Proyección equirectangular con la
// escala horizontal corregida por la latitud media, para que Europa no salga achatada.
function mapProj(view, rect) {
  const k = Math.cos(view.lat * Math.PI / 180);
  const sx = rect.w / view.span, sy = sx / k;
  return (lon, lat) => [rect.x + rect.w / 2 + (lon - view.lon) * sx, rect.y + rect.h / 2 - (lat - view.lat) * sy];
}
function drawMap(view, rect, a = 1) {
  const P = mapProj(view, rect);
  ctx.save(); ctx.globalAlpha *= a;
  ctx.beginPath(); ctx.rect(rect.x, rect.y, rect.w, rect.h); ctx.clip();
  // Retícula de meridianos y paralelos cada 10°.
  ctx.strokeStyle = 'rgba(232,233,230,0.05)'; ctx.lineWidth = 1;
  for (let lon = -180; lon <= 180; lon += 10) { const [x1, y1] = P(lon, 85), [x2, y2] = P(lon, -85); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  for (let lat = -80; lat <= 80; lat += 10) { const [x1, y1] = P(-180, lat), [x2, y2] = P(180, lat); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x2, y2); ctx.stroke(); }
  ctx.fillStyle = '#23272D'; ctx.strokeStyle = 'rgba(232,233,230,0.38)'; ctx.lineWidth = 1.2; ctx.lineJoin = 'round';
  for (const poly of LAND) {
    ctx.beginPath();
    poly.forEach(([lon, lat], i) => { const [x, y] = P(lon, lat); i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); });
    ctx.closePath(); ctx.fill(); ctx.stroke();
  }
  ctx.restore();
  return P;
}
// Chincheta con onda y rótulo (año arriba, lugar debajo).
function mapPin(t, P, lon, lat, t0, place, year, { color = COLOR.yellow, align = 'left', dy = 0 } = {}) {
  const p = ease.outExpo(prog(t, t0, t0 + 0.6));
  if (p <= 0) return;
  const [x, y] = P(lon, lat);
  ctx.save(); ctx.globalAlpha *= p;
  const r = 10 + 34 * ((t - t0) % 2.2) / 2.2;
  ctx.strokeStyle = color; ctx.lineWidth = 2; ctx.globalAlpha *= 1 - ((t - t0) % 2.2) / 2.2; ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  ctx.restore();
  ctx.save(); ctx.globalAlpha *= p; ctx.fillStyle = color; ctx.beginPath(); ctx.arc(x, y, 8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  const lx = align === 'left' ? x + 26 : x - 26;
  if (year) label(ctx, year, lx, y - 8 + dy, color, prog(t, t0 + 0.2, t0 + 0.6), { size: 22, spacing: 5, weight: 800, align });
  label(ctx, place, lx, y + 26 + dy, COLOR.paper, prog(t, t0 + 0.3, t0 + 0.7), { size: 30, spacing: 1, weight: 700, align });
}

// --- Contador grande con su rótulo -------------------------------------------------------------------------------
function bigStat(t, value, x, y, t0, name, { size = 220, color = COLOR.paper, sub = null, dur = 1.4, prefix = '' } = {}) {
  const p = ease.outExpo(prog(t, t0, t0 + dur));
  if (p <= 0) return;
  ctx.save(); ctx.globalAlpha *= ease.out(prog(t, t0, t0 + 0.3));
  ctx.font = FONT.display(800, size); ctx.fillStyle = color; ctx.textBaseline = 'alphabetic';
  ctx.fillText(prefix + String(Math.round(value * p)), x, y);
  ctx.restore();
  label(ctx, name, x + 6, y + 56, COLOR.yellow, prog(t, t0 + 0.3, t0 + 0.8), { size: 24, spacing: 6, weight: 800 });
  if (sub) label(ctx, sub, x + 6, y + 96, DIM, prog(t, t0 + 0.5, t0 + 1.0), { size: 22, spacing: 2, weight: 600 });
}

// --- Habitáculo visto desde arriba: dos baquets, la jaula y la línea de intercomunicador -------------------------
function drawCockpit(t, cx, cy, s, { cage = 1, seats = 1, intercom = 0, a = 1, labels = 0, t0 = 0 } = {}) {
  const c = ctx; c.save(); c.globalAlpha *= a; c.translate(cx, cy); c.scale(s, s);
  c.lineJoin = 'round'; c.lineCap = 'round';
  // Contorno del habitáculo (planta), parabrisas arriba.
  c.strokeStyle = 'rgba(232,233,230,0.35)'; c.lineWidth = 2 / s;
  rr(c, -420, -520, 840, 1040, 120); c.stroke();
  // Jaula: arco principal, arco delantero, diagonales y barras de puerta, trazadas con «cage» (0-1).
  const bars = [
    [[-380, -330], [380, -330]], [[-380, 260], [380, 260]],
    [[-380, -330], [-380, 260]], [[380, -330], [380, 260]],
    [[-380, 260], [380, -330]], [[-380, -60], [-380, 120]],
    [[-380, -330], [-300, -470]], [[380, -330], [300, -470]], [[-380, 260], [-300, 470]], [[380, 260], [300, 470]],
  ];
  bars.forEach(([p0, p1], i) => {
    const p = clamp(cage * bars.length - i);
    if (p <= 0) return;
    c.strokeStyle = '#C9CDD2'; c.lineWidth = 16; c.beginPath(); c.moveTo(p0[0], p0[1]); c.lineTo(lerp(p0[0], p1[0], p), lerp(p0[1], p1[1], p)); c.stroke();
    c.strokeStyle = 'rgba(0,0,0,0.35)'; c.lineWidth = 4; c.stroke();
  });
  // Dos baquets: izquierda el piloto, derecha el copiloto.
  for (const [sx, col] of [[-190, COLOR.paper], [190, COLOR.yellow]]) {
    c.save(); c.globalAlpha *= seats; c.fillStyle = '#1F2227'; c.strokeStyle = col; c.lineWidth = 3;
    rr(c, sx - 120, -180, 240, 340, 60); c.fill(); c.stroke();
    rr(c, sx - 90, 120, 180, 90, 30); c.fill(); c.stroke();
    c.restore();
  }
  // Volante delante del piloto.
  c.save(); c.globalAlpha *= seats; c.strokeStyle = COLOR.paper; c.lineWidth = 10; c.beginPath(); c.ellipse(-190, -300, 95, 26, 0, 0, Math.PI * 2); c.stroke(); c.restore();
  // Intercomunicador: la voz del copiloto llega al casco del piloto.
  if (intercom > 0) {
    const P = poly([[190, -150], [190, -250], [0, -290], [-190, -250], [-190, -150]]);
    c.save(); c.globalAlpha *= intercom; c.lineWidth = 6;
    c.restore();
    c.save(); c.scale(1 / s, 1 / s); c.restore();
    c.save(); c.globalAlpha *= intercom; flowLine(P, t, { color: COLOR.yellow, width: 6, dash: [10, 14], speed: 0.6 }); c.restore();
  }
  c.restore();
  if (labels) {
    label(ctx, 'PILOTO', cx - 190 * s, cy + 270 * s, COLOR.paper, prog(t, t0, t0 + 0.5), { size: 22, spacing: 6, weight: 800, align: 'center' });
    label(ctx, 'COPILOTO', cx + 190 * s, cy + 270 * s, COLOR.yellow, prog(t, t0 + 0.2, t0 + 0.7), { size: 22, spacing: 6, weight: 800, align: 'center' });
  }
}
