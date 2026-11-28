// ---------------------------------------------------------------------------
// Apertura.

function sIdent(t) {
  bg();
  const lg = A.logo;
  const a = ease.out(prog(t, 0.05, 0.6));
  const w = 640, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = a;
  zoomAbout(lerp(1.05, 1.0, ease.outExpo(prog(t, 0.05, 2.2))));
  ctx.drawImage(lg, W / 2 - w / 2, 330 - h / 2, w, h);
  ctx.restore();
  revealText(ctx, 'La evolución de los neumáticos', W / 2, 760, FONT.display(800, 100), COLOR.paper, prog(t, 0.55, 1.3), { align: 'center', stagger: 0.016 });
  revealText(ctx, 'en el rally', W / 2, 870, FONT.display(800, 100), COLOR.paper, prog(t, 0.75, 1.5), { align: 'center', stagger: 0.02 });
  stripesH(ctx, 920, 10, prog(t, 1.05, 1.75), 0, { x0: W / 2 - 260, x1: W / 2 + 260 });
}

// La huella de contacto: lo que la palma de una mano.
function sPalm(t, s0, s1) {
  bg(); dots(0.03);
  const u = prog(t, s0, s1);
  const rot = spinRot(t, s0, 0.35, 0.0, 3);
  const flat = lerp(0, 34, ease.inOut(prog(t, s0 + 0.3, s0 + 1.6)));
  drawWheelSide(t, { cx: 1150, cy: 470, R: 300, rimR: 185, rot: -rot, kind: 'gravel', flat });
  ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.5)'; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(760, 470 + 300 - flat); ctx.lineTo(1500, 470 + 300 - flat); ctx.stroke(); ctx.restore();
  // La huella: vista en planta junto a la rueda.
  const fa = ease.out(prog(t, at(1, 8.0), at(1, 8.8)));
  ctx.save(); ctx.globalAlpha *= fa; ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.setLineDash([8, 8]);
  ctx.beginPath(); ctx.moveTo(1150 - 90, 770 - flat); ctx.lineTo(1580, 570); ctx.moveTo(1150 + 90, 770 - flat); ctx.lineTo(1740, 570); ctx.stroke(); ctx.restore();
  drawFootprint(t, { cx: 1660, cy: 720, w: 200, h: 300, kind: 'gravel', appear: fa });
  label(ctx, 'HUELLA DE CONTACTO', 1660, 920, COLOR.yellow, fa, { size: 22, spacing: 6, weight: 800, align: 'center' });
  side(t, 'LA ÚNICA CONEXIÓN CON EL PLANETA', ['Lo que la palma', 'de una mano'], at(1, 8.4), { y: 330, size: 96, maxW: 600 });
  label(ctx, 'en cada rueda', M, 520, COLOR.yellow, prog(t, at(1, 10.0), at(1, 10.5)), { size: 44, spacing: 0, weight: 700 });
}

// Circuito frente a rally: el mismo neumático sobre superficies muy distintas.
function surfaceY(kind, x) {
  if (kind === 'circuit') return 0;
  if (kind === 'ice') return 0;
  if (kind === 'asphalt') return 2 * Math.sin(x * 0.3);
  if (kind === 'gravel') return 10 * Math.sin(x * 0.07) + 7 * Math.sin(x * 0.19 + 1) + 5 * Math.sin(x * 0.5);
  return 0;
}
function drawSurface2(t, x0, x1, y, kind, appear) {
  if (appear <= 0) return;
  ctx.save(); ctx.globalAlpha *= appear;
  ctx.beginPath(); ctx.moveTo(x0, y + 200);
  for (let x = x0; x <= x1; x += 4) ctx.lineTo(x, y + surfaceY(kind, x));
  ctx.lineTo(x1, y + 70); ctx.closePath();
  ctx.fillStyle = kind === 'ice' ? 'rgba(156,199,230,0.22)' : kind === 'asphalt' ? 'rgba(238,122,30,0.14)' : kind === 'gravel' ? 'rgba(110,90,62,0.45)' : 'rgba(232,233,230,0.06)';
  ctx.fill();
  ctx.strokeStyle = kind === 'ice' ? ICE : kind === 'asphalt' ? COLOR.fire : COLOR.paper; ctx.lineWidth = 3;
  ctx.beginPath(); for (let x = x0; x <= x1; x += 4) (x === x0 ? ctx.moveTo(x, y + surfaceY(kind, x)) : ctx.lineTo(x, y + surfaceY(kind, x))); ctx.stroke();
  if (kind === 'gravel') { const R = rng(5); ctx.fillStyle = '#8C8578'; for (let i = 0; i < 60; i++) { const x = x0 + R() * (x1 - x0); ctx.beginPath(); ctx.ellipse(x, y + surfaceY(kind, x) - 4, 6 + R() * 10, 4 + R() * 6, R(), 0, Math.PI * 2); ctx.fill(); } }
  if (kind === 'asphalt') { ctx.strokeStyle = 'rgba(238,122,30,0.5)'; ctx.lineWidth = 2; for (let k = 0; k < 6; k++) { ctx.beginPath(); for (let x = x0; x <= x1; x += 8) { const yy = y - 30 - k * 22 + 6 * Math.sin(x * 0.03 + t * 3 + k); x === x0 ? ctx.moveTo(x, yy) : ctx.lineTo(x, yy); } ctx.globalAlpha = appear * 0.35 * (1 - k / 6); ctx.stroke(); } }
  ctx.restore();
}
function sCircuit(t, s0) {
  bg(); dots(0.03);
  drawSurface2(t, 700, W - M, 760, 'circuit', ease.out(prog(t, s0 + 0.2, s0 + 0.8)));
  drawWheelSide(t, { cx: 1240, cy: 760 - 220, R: 220, rimR: 150, rot: spinRot(t, s0, 0.6), kind: 'slick' });
  side(t, 'EN EL AUTOMOVILISMO DE CIRCUITO', ['Liso, predecible', 'y constante'], at(3) - 0.1, { y: 330, size: 96, maxW: 600 });
}
function sTerrains(t, s0) {
  bg(); dots(0.03);
  const segs = [['ice', 'HIELO NEGRO', at(6, 3.0)], ['asphalt', 'ASFALTO HIRVIENDO', at(7)], ['gravel', 'GRAVA SUELTA', at(8)]];
  const x0 = 700, x1 = W - M, w = (x1 - x0) / 3;
  segs.forEach(([k, n, t0], i) => {
    const a = ease.out(prog(t, t0, t0 + 0.5));
    drawSurface2(t, x0 + i * w, x0 + (i + 1) * w, 760, k, a);
    label(ctx, n, x0 + i * w + w / 2, 900, k === 'ice' ? ICE : k === 'asphalt' ? COLOR.fire : COLOR.paper, a, { size: 22, spacing: 6, weight: 800, align: 'center' });
  });
  // La rueda recorre las tres superficies.
  const u = ease.inOut(prog(t, at(6, 3.0), at(8, 1.6)));
  const wx = lerp(x0 + 140, x1 - 140, u);
  const kind = wx < x0 + w ? 'ice' : wx < x0 + 2 * w ? 'asphalt' : 'gravel';
  drawWheelSide(t, { cx: wx, cy: 760 - 160 + surfaceY(kind, wx), R: 160, rimR: 104, rot: spinRot(t, s0, 0.7), kind: 'gravel', heat: kind === 'asphalt' ? 0.35 : 0 });
  side(t, 'EN EL WRC, EL NEUMÁTICO ES', ['Una pieza', 'de artillería'], at(6) + 0.2, { y: 330, size: 100, maxW: 560 });
}

// El neumático en 3D: no es solo goma.
function sTyreHero(t, s0, s1) {
  bg(); dots(0.03);
  const u = prog(t, s0, s1);
  drawTyre3D(t, { cx: 1320, cy: 560, s: 1.05, yaw: lerp(-1.2, -0.75, ease.inOut(u)), pitch: 0.22, rot: spinRot(t, s0, 0.25), kind: 'gravel', appear: ease.out(prog(t, s0, s0 + 0.7)) });
  side(t, 'EL NEUMÁTICO DE RALLY', ['No es solo goma'], at(9) + 0.3, { y: 420, size: 110, maxW: 600 });
  label(ctx, 'Es un milagro de la química', M, 560, COLOR.paper, prog(t, at(10) + 0.4, at(10) + 0.9), { size: 44, spacing: 0, weight: 700 });
  label(ctx, 'y de la física estructural', M, 620, COLOR.yellow, prog(t, at(10) + 1.6, at(10) + 2.1), { size: 44, spacing: 0, weight: 700 });
}

// La arquitectura de la carcasa: vista explosionada de la sección.
function sAnatomy(t, s0) {
  bg(); dots(0.03);
  const ex = ease.inOut(prog(t, at(12) + 0.4, at(12) + 2.4));
  drawTyreSection(t, { cx: 1100, cy: 880, s: 1.1, h: 250, explode: ex * 62, pressure: 0.6, labels: { t0: at(12) + 2.4, step: 0.35 }, tread: 'gravel', appear: ease.out(prog(t, s0, s0 + 0.6)) });
  side(t, 'HOY VAMOS A', ['Desmontar', 'los compuestos'], at(11) + 0.1, { y: 300, size: 92, maxW: 560 });
  label(ctx, 'y la arquitectura', M, 480, DIM, prog(t, at(12) + 0.6, at(12) + 1.1), { size: 40, spacing: 0, weight: 600 });
  label(ctx, 'de las carcasas', M, 532, DIM, prog(t, at(12) + 0.8, at(12) + 1.3), { size: 40, spacing: 0, weight: 600 });
}

// ---------------------------------------------------------------------------
// Años 60 y 70: carcasa diagonal, deriva y tacos.

function sBias(t, s0) {
  bg(); dots(0.03);
  const a = ease.out(prog(t, s0 + 0.2, s0 + 0.8));
  drawPlies(t, { x: 760, y: 300, w: 460, h: 460, mode: 'bias', p: prog(t, at(16) + 0.4, at(17) + 1.0), appear: a });
  drawPlies(t, { x: 1320, y: 300, w: 460, h: 460, mode: 'radial', p: prog(t, at(17) + 1.2, at(17) + 2.2), appear: ease.out(prog(t, at(17) + 1.0, at(17) + 1.5)) * 0.6 });
  label(ctx, 'DIAGONAL · LONAS CRUZADAS', 990, 820, COLOR.brass, a, { size: 22, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'RADIAL · LA QUE LLEGARÍA DESPUÉS', 1550, 820, DIM, prog(t, at(17) + 1.2, at(17) + 1.7), { size: 22, spacing: 6, weight: 700, align: 'center' });
  side(t, 'ERAN CARCASAS DE CONSTRUCCIÓN', ['Diagonal'], at(16) + 0.2, { y: 340, size: 120, maxW: 560 });
  label(ctx, 'Lonas de tela cruzadas', M, 450, DIM, prog(t, at(17) + 0.2, at(17) + 0.7), { size: 40, spacing: 0, weight: 600 });
}

// Deriva lateral: el flanco se dobla antes de que el coche cambie de dirección.
function sSlip(t, s0) {
  bg(); dots(0.03);
  const steer = ease.inOut(prog(t, at(18) + 0.2, at(18) + 0.9)) * 0.38;
  const lag = ease.inOut(prog(t, at(19) + 1.4, at(19) + 3.8));
  const cx = 1250, cy = 560;
  // Llanta (girada con el volante) y huella que se queda atrás.
  ctx.save(); ctx.translate(cx, cy);
  // Huella deformada: se desplaza con retraso.
  ctx.save(); ctx.rotate(steer * lag);
  ctx.beginPath();
  for (let i = 0; i <= 40; i++) { const v = -1 + (i / 40) * 2; const x = 130 + 60 * steer * (1 - lag) * 3 * (1 - v * v) * 0.5; i ? ctx.lineTo(x, v * 220) : ctx.moveTo(x, v * 220); }
  for (let i = 40; i >= 0; i--) { const v = -1 + (i / 40) * 2; const x = -130 + 60 * steer * (1 - lag) * 3 * (1 - v * v) * 0.5; ctx.lineTo(x, v * 220); }
  ctx.closePath(); ctx.fillStyle = 'rgba(233,168,37,0.25)'; ctx.fill(); ctx.strokeStyle = COLOR.yellow; ctx.lineWidth = 3; ctx.stroke();
  ctx.restore();
  ctx.rotate(steer);
  rr(ctx, -110, -300, 220, 600, 40); ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 4; ctx.stroke();
  ctx.restore();
  // Dirección de la llanta y del coche.
  arrowPath([[cx, cy], [cx + Math.sin(steer) * 380, cy - Math.cos(steer) * 380]], ease.out(prog(t, at(18), at(18) + 0.6)), COLOR.paper, 4, 16);
  arrowPath([[cx, cy], [cx + Math.sin(steer * lag) * 330, cy - Math.cos(steer * lag) * 330]], ease.out(prog(t, at(19), at(19) + 0.6)), COLOR.yellow, 6, 18);
  label(ctx, 'LLANTA', cx + Math.sin(steer) * 400 + 20, cy - Math.cos(steer) * 400, COLOR.paper, prog(t, at(18), at(18) + 0.5), { size: 22, spacing: 6, weight: 700 });
  label(ctx, 'COCHE', cx - 40, cy - 360, COLOR.yellow, prog(t, at(19), at(19) + 0.5), { size: 22, spacing: 6, weight: 700, align: 'right' });
  side(t, 'AL GIRAR EL VOLANTE', ['Una enorme', 'deriva lateral'], at(18) + 0.1, { y: 330, size: 96, maxW: 560 });
  label(ctx, 'El flanco se doblaba perezosamente', M, 520, DIM, prog(t, at(19) + 0.6, at(19) + 1.1), { size: 36, spacing: 0, weight: 600 });
}

// Sin capacidad de evacuación: el barro llena el dibujo y la rueda queda lisa.
function sClog(t, s0) {
  bg(); dots(0.03);
  const mud = ease.inOut(prog(t, at(21) - 0.6, at(21) + 1.6));
  drawFootprint(t, { cx: 1250, cy: 560, w: 420, h: 640, kind: 'street', appear: ease.out(prog(t, s0, s0 + 0.6)), mud, smear: ease.inOut(prog(t, at(21) + 1.4, at(21) + 2.8)), roll: (t - s0) * 0.06 });
  label(ctx, 'BARRO', 1250 + 240, 560, '#B39A72', prog(t, at(21) + 1.0, at(21) + 1.5), { size: 22, spacing: 6, weight: 800 });
  side(t, 'EN LA TIERRA O EL BARRO', ['Sin capacidad', 'de evacuación'], at(20) + 0.2, { y: 330, size: 96, maxW: 600 });
  label(ctx, 'El dibujo se llena y la rueda queda lisa', M, 520, DIM, prog(t, at(21) + 1.6, at(21) + 2.1), { size: 36, spacing: 0, weight: 600 });
}

// Los tacos muerden: atraviesan la capa blanda hasta la compacta.
function sDig(t, s0) {
  bg(); dots(0.03);
  const ySoft = 640, yHard = 780;
  drawSoil(700, W, ySoft, yHard, ease.out(prog(t, s0, s0 + 0.6)));
  label(ctx, 'CAPA BLANDA', W - M, ySoft + 50, '#C9B48E', prog(t, at(24) + 0.6, at(24) + 1.1), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'CAPA COMPACTA', W - M, yHard + 60, COLOR.paper, prog(t, at(24) + 2.4, at(24) + 2.9), { size: 22, spacing: 6, weight: 800, align: 'right' });
  const sink = ease.inOut(prog(t, at(24) + 0.8, at(24) + 3.0));
  const R = 330;
  const cy = ySoft - R + 22 + sink * (yHard - ySoft - 6);
  drawWheelSide(t, { cx: 1180, cy, R, rimR: 200, rot: spinRot(t, s0, 0.3), kind: 'gravel' });
  // Barro desplazado por delante.
  ctx.save(); ctx.globalAlpha *= sink; ctx.fillStyle = MUD;
  ctx.beginPath(); ctx.ellipse(1180 + R * 0.95, ySoft, 90, 26 * sink, 0, Math.PI, 0); ctx.fill(); ctx.restore();
  side(t, 'EL DIBUJO DEJÓ DE SER ESTÉTICO', ['Una herramienta', 'de excavación'], at(23) + 0.6, { y: 330, size: 92, maxW: 600 });
  label(ctx, 'Los tacos muerden la superficie blanda', M, 520, DIM, prog(t, at(24) + 0.2, at(24) + 0.7), { size: 36, spacing: 0, weight: 600 });
}

function sEvac(t, s0) {
  bg(); dots(0.03);
  const ev = prog(t, at(25) + 3.0, at(25) + 5.0);
  drawFootprint(t, { cx: 1250, cy: 560, w: 420, h: 640, kind: 'gravel', appear: ease.out(prog(t, s0, s0 + 0.6)), mud: 0.85 * (1 - ease.inOut(ev)), evac: ev, roll: (t - s0) * 0.08 });
  label(ctx, 'HUECOS DE VACIADO', 1250, 920, COLOR.yellow, prog(t, at(25) + 1.4, at(25) + 1.9), { size: 22, spacing: 6, weight: 800, align: 'center' });
  side(t, 'EL ESPACIO ENTRE LOS BLOQUES', ['Expulsar', 'el barro'], at(25) + 0.4, { y: 330, size: 110, maxW: 560 });
  label(ctx, 'hacia los lados', M, 520, DIM, prog(t, at(25) + 4.0, at(25) + 4.5), { size: 40, spacing: 0, weight: 600 });
}

// ---------------------------------------------------------------------------
// Grupo B: torsión, aramida, flancos, rocas y clavos.

function sTorsion(t, s0) {
  bg(); dots(0.03);
  const k = ease.inOut(prog(t, s0 + 0.4, s0 + 2.4));
  const wob = Math.sin((t - s0) * 6) * 0.5 + 0.5;
  drawTyreSection(t, { cx: 1260, cy: 900, s: 1.25, h: 250, aramid: 0, steel: 0.4, bias: 1, collapse: 0.35 * k * (0.7 + 0.3 * wob), heat: 0.7 * k, tread: 'street' });
  side(t, 'LAS ANTIGUAS CARCASAS', ['Cedían ante', 'la torsión', 'y el calor'], s0 + 0.3, { y: 330, size: 96, maxW: 560 });
}

function sAramid(t, s0) {
  bg(); dots(0.03);
  drawWeave(t, { x: 760, y: 280, w: 560, h: 420, p: prog(t, at(29) - 0.4, at(30) + 1.2), cell: 40, appear: ease.out(prog(t, s0, s0 + 0.5)) });
  label(ctx, 'ARAMIDA', 760, 750, COLOR.yellow, prog(t, at(29), at(29) + 0.5), { size: 24, spacing: 6, weight: 800 });
  label(ctx, 'ACERO TRENZADO', 960, 750, '#9EA3A9', prog(t, at(30) + 1.0, at(30) + 1.5), { size: 24, spacing: 6, weight: 800 });
  // La misma malla, dentro de la sección: flancos y cima.
  drawTyreSection(t, { cx: 1580, cy: 800, s: 0.72, h: 250, aramid: prog(t, at(30) + 2.2, at(30) + 3.0), tread: 'gravel', appear: ease.out(prog(t, at(30) + 1.8, at(30) + 2.4)) });
  side(t, 'UNA REVOLUCIÓN DE MATERIALES', ['Aramida, Kevlar', 'y acero trenzado'], at(28) + 0.4, { y: 330, size: 84, maxW: 600 });
  label(ctx, 'en los flancos y en la cima', M, 520, DIM, prog(t, at(30) + 2.6, at(30) + 3.1), { size: 38, spacing: 0, weight: 600 });
}

// La piedra a 140 km/h contra el flanco reforzado.
function sRock(t, s0) {
  bg(); dots(0.03);
  const hit = at(34, 4.2);
  const d = t < hit ? 0 : Math.exp(-(t - hit) * 2.2) * Math.sin((t - hit) * 18) * 0.6 + (t > hit ? 0 : 0);
  const approach = ease.inExpo(prog(t, hit - 1.0, hit));
  drawTyreSection(t, { cx: 1280, cy: 760, s: 1.0, h: 270, bulge: 30 * Math.max(0, d), aramid: 1, tread: 'gravel', pressure: 0.6 });
  // Piedra que viene de la derecha contra el flanco.
  const rx = lerp(1900, 1280 + 290, approach) + (t > hit ? 30 * (1 - Math.exp(-(t - hit) * 3)) : 0);
  ctx.save(); ctx.translate(rx, 760 - 150); ctx.rotate(t * 0.6);
  ctx.fillStyle = '#7A7468'; ctx.beginPath(); ctx.moveTo(-40, -50); ctx.lineTo(30, -60); ctx.lineTo(60, -10); ctx.lineTo(40, 50); ctx.lineTo(-30, 55); ctx.lineTo(-60, 0); ctx.closePath(); ctx.fill();
  ctx.restore();
  shock(1280 + 270, 760 - 150, prog(t, hit, hit + 0.7), 160);
  label(ctx, 'FLANCO REFORZADO', 1280 + 120, 980, COLOR.yellow, prog(t, at(34) + 1.2, at(34) + 1.7), { size: 22, spacing: 6, weight: 800, align: 'center' });
  side(t, 'COMPUESTOS ULTRARRESISTENTES', ['Golpear', 'una piedra', 'a 140 km/h'], at(34) + 0.4, { y: 330, size: 96, maxW: 560 });
  label(ctx, 'sin rasgarse', M, 640, COLOR.yellow, prog(t, at(34, 5.0), at(34, 5.5)), { size: 48, spacing: 0, weight: 700 });
}

// El clavo de tungsteno perfora el hielo.
function sStud(t, s0) {
  bg(); dots(0.03);
  const pen = prog(t, at(40) - 0.4, at(40) + 1.2);
  const st = drawStud(t, { cx: 1350, cy: 640, s: 1.15, pen, lateral: prog(t, at(41) + 1.0, at(41) + 1.8) });
  dimV(1470, st.by - 10, st.tipY, ease.out(prog(t, s0 + 0.8, s0 + 1.4)), '20 MM');
  label(ctx, 'TUNGSTENO', 1350 - 70, st.by - 70, COLOR.paper, prog(t, s0 + 0.6, s0 + 1.1), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'HIELO', 1760, 720, ICE, prog(t, s0 + 0.4, s0 + 0.9), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'AGARRE LATERAL', 900, 680, COLOR.yellow, prog(t, at(41) + 1.4, at(41) + 1.9), { size: 22, spacing: 6, weight: 800 });
  side(t, 'ESTOS CLAVOS NO ROZABAN EL HIELO', ['Lo perforaban'], at(39) + 0.3, { y: 330, size: 110, maxW: 600 });
  // Comparación sin cifras: más agarre lateral que un F1 sobre asfalto seco.
  const cA = ease.out(prog(t, at(41) + 4.6, at(41) + 5.2));
  meter(t, M, 900, 1000, 0.62 * cA, cA, 'F1 SOBRE ASFALTO SECO', '#8C9096');
  meter(t, M, 990, 1000, 0.8 * cA, cA, 'CLAVOS SOBRE HIELO', COLOR.yellow);
}

// ---------------------------------------------------------------------------
// Era moderna: compuestos, grooving, aquaplaning y adhesión.

function sCompounds(t, s0) {
  bg(); dots(0.03);
  const y = 560, x0 = 760, x1 = W - M;
  const a = ease.out(prog(t, s0 + 0.2, s0 + 0.9));
  // Escala del más blando (frío) al más duro (calor).
  ctx.save(); ctx.globalAlpha *= a;
  const N = 40;
  for (let i = 0; i < N; i++) { const k = i / (N - 1); ctx.fillStyle = k < 0.5 ? mixRGB([127, 180, 221], [233, 168, 37], k * 2) : mixRGB([233, 168, 37], [238, 122, 30], (k - 0.5) * 2); ctx.fillRect(lerp(x0, x1, i / N), y - 18, (x1 - x0) / N + 1, 36); }
  ctx.restore();
  const soft = ease.out(prog(t, at(45), at(45) + 0.5)), hard = ease.out(prog(t, at(46, 3.6), at(46, 4.2)));
  label(ctx, 'SÚPER BLANDO', x0, y - 50, COLOR.blue, soft, { size: 26, spacing: 6, weight: 800 });
  label(ctx, 'Hielo, barro frío, bajo cero', x0, y + 80, DIM, prog(t, at(45) + 1.2, at(45) + 1.7), { size: 30, spacing: 0, weight: 600 });
  label(ctx, 'DURO', x1, y - 50, COLOR.fire, hard, { size: 26, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'Asfalto abrasivo, más de 30 grados', x1, y + 80, DIM, prog(t, at(46, 4.6), at(46, 5.1)), { size: 30, spacing: 0, weight: 600, align: 'right' });
  // Cadenas de goma: más sueltas en el blando, más rígidas en el duro.
  const cur = lerp(0, 1, ease.inOut(prog(t, at(45) + 1.5, at(46, 4.4))));
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = COLOR.paper; ctx.beginPath(); ctx.arc(lerp(x0, x1, cur), y, 16, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  side(t, 'UNA GAMA ESTRICTA DE COMPUESTOS', ['Del súper blando', 'al duro'], at(44) + 0.3, { y: 330, size: 88, maxW: 600 });
}

function sRain(t, s0) {
  bg(); dots(0.03);
  const x0 = 760, x1 = W - M, y = 640;
  const wet = ease.inOut(prog(t, at(48) + 1.6, at(48) + 3.4));
  ctx.save(); ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(x1, y); ctx.stroke();
  const xm = (x0 + x1) / 2;
  ctx.fillStyle = `rgba(127,180,221,${0.55 * wet})`; ctx.fillRect(xm, y - 10 * wet, x1 - xm, 10 * wet);
  // Lluvia sobre la segunda mitad del tramo.
  ctx.strokeStyle = `rgba(127,180,221,${0.7 * wet})`; ctx.lineWidth = 2;
  const R = rng(8);
  for (let i = 0; i < 70; i++) { const x = xm + R() * (x1 - xm), ph = (R() + t * 1.6) % 1, yy = 220 + ph * (y - 240); ctx.beginPath(); ctx.moveTo(x, yy); ctx.lineTo(x - 6, yy + 22); ctx.stroke(); }
  ctx.restore();
  label(ctx, 'SECO', (x0 + xm) / 2, y + 60, COLOR.paper, prog(t, s0 + 0.4, s0 + 0.9), { size: 22, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'INUNDADO', (xm + x1) / 2, y + 60, COLOR.blue, wet, { size: 22, spacing: 6, weight: 800, align: 'center' });
  side(t, 'CUANDO EL CIELO SE PONÍA CAPRICHOSO', ['Seco al empezar,', 'inundado a mitad'], at(47) + 0.6, { y: 330, size: 86, maxW: 600 });
}

function sGroove(t, s0) {
  bg(); dots(0.03);
  const cutP = prog(t, s0 + 0.6, s0 + 5.2);
  drawFootprint(t, { cx: 1250, cy: 560, w: 460, h: 700, kind: 'grooved', cut: cutP, appear: ease.out(prog(t, s0, s0 + 0.5)) });
  // La cuchilla recorre la banda fila a fila.
  if (cutP > 0 && cutP < 1) {
    const yy = 560 - 350 + cutP * 700, xx = 1250 + Math.sin(cutP * 40) * 180;
    drawBlade(xx, yy, -0.4, 1, 1.0);
  }
  side(t, 'EN CUESTIÓN DE MINUTOS', ['Canales', 'en un neumático', 'de seco'], at(51) + 0.2, { y: 330, size: 92, maxW: 560 });
}

function sAqua(t, s0) {
  bg(); dots(0.03);
  const y = 760;
  ctx.save(); ctx.fillStyle = 'rgba(127,180,221,0.55)'; ctx.fillRect(700, y - 14, W - 700, 14); ctx.restore();
  const R = 260, lift = ease.inOut(prog(t, s0 + 0.4, s0 + 1.6));
  const groove = ease.inOut(prog(t, s0 + 2.6, s0 + 3.6));
  // Sin canales, la cuña de agua levanta la rueda; con canales, el agua sale y la rueda vuelve a apoyar.
  const up = 26 * lift * (1 - groove);
  drawWheelSide(t, { cx: 1250, cy: y - R - up, R, rimR: 160, rot: -spinRot(t, s0, 1.8), kind: groove > 0.5 ? 'street' : 'slick' });
  ctx.save(); ctx.fillStyle = `rgba(127,180,221,${0.85 * (1 - groove)})`;
  ctx.beginPath(); ctx.moveTo(1250 - 40, y - 14); ctx.quadraticCurveTo(1250 - R * 0.6, y - 14 - up * 1.2, 1250 - R * 1.05, y - 60 * lift); ctx.lineTo(1250 - R * 1.3, y - 14); ctx.closePath(); ctx.fill(); ctx.restore();
  if (groove > 0) for (let k = 0; k < 4; k++) arrowPath([[1250 + 60, y - 30 - k * 8], [1250 + 300 + k * 30, y - 80 - k * 26]], ease.out(groove), COLOR.blue, 4, 14);
  label(ctx, 'CUÑA DE AGUA', 1250 - R - 40, y - 100, COLOR.blue, lift * (1 - groove), { size: 22, spacing: 6, weight: 800, align: 'right' });
  side(t, 'DIBUJOS IMPROVISADOS CONTRA', ['El temido', 'aquaplaning'], s0 + 0.2, { y: 330, size: 100, maxW: 560 });
}

function sAdhesion(t, s0) {
  bg(); dots(0.03);
  const drape = ease.inOut(prog(t, s0 + 0.4, s0 + 2.4));
  drawMicro(t, { x0: 700, x1: W, y: 640, drape, chains: prog(t, s0 + 0.6, s0 + 1.4), bond: prog(t, s0 + 2.2, s0 + 4.6) });
  label(ctx, 'GOMA', W - M, 360, COLOR.paper, prog(t, s0 + 0.5, s0 + 1.0), { size: 22, spacing: 6, weight: 800, align: 'right' });
  label(ctx, 'ASFALTO', W - M, 900, DIM, prog(t, s0 + 0.5, s0 + 1.0), { size: 22, spacing: 6, weight: 800, align: 'right' });
  side(t, 'UN NEUMÁTICO DE ASFALTO EN EL WRC BUSCA', ['La máxima', 'adhesión', 'molecular'], at(54) + 0.3, { y: 330, size: 96, maxW: 560 });
}

// ---------------------------------------------------------------------------
// Tierra: llanta de 15", perfil alto, salto, pellizco y mousse.

function sRims(t, s0) {
  bg(); dots(0.03);
  const a1 = ease.out(prog(t, at(61) + 0.4, at(61) + 1.0)), a2 = ease.out(prog(t, at(62) + 0.4, at(62) + 1.0));
  // Mismo diámetro exterior (650 mm): cambia la llanta y, con ella, el perfil.
  const k = 0.62;
  const wheel = (cx, rimMM, a, col) => {
    if (a <= 0) return;
    const R = 325 * k, rr2 = (rimMM / 2) * k;
    drawWheelSide(t, { cx, cy: 560, R, rimR: rr2, rot: 0.3, kind: rimMM < 400 ? 'gravel' : 'slick', appear: a });
    ctx.save(); ctx.globalAlpha *= a; ctx.strokeStyle = col; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(cx, 560, rr2, 0, Math.PI * 2); ctx.stroke(); ctx.restore();
    dimV(cx + R + 30, 560 - R, 560 - rr2, a, 'PERFIL', 'left');
  };
  wheel(1000, 457, a1, COLOR.paper);
  wheel(1520, 381, a2, COLOR.yellow);
  label(ctx, 'ASFALTO · 18 PULGADAS', 1000, 860, COLOR.paper, a1, { size: 24, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'Perfil de goma muy bajo', 1000, 910, DIM, prog(t, at(61) + 2.6, at(61) + 3.1), { size: 30, spacing: 0, weight: 600, align: 'center' });
  label(ctx, 'TIERRA · 15 PULGADAS', 1520, 860, COLOR.yellow, a2, { size: 24, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'Perfil gigantesco y alto', 1520, 910, DIM, prog(t, at(64) + 0.4, at(64) + 0.9), { size: 30, spacing: 0, weight: 600, align: 'center' });
  side(t, 'CUANDO EL CAMPEONATO VIAJA A LA TIERRA', ['La filosofía', 'se invierte'], at(59) - 0.2, { y: 330, size: 96, maxW: 600 });
  label(ctx, '¿La razón?', M, 540, COLOR.yellow, prog(t, at(63), at(63) + 0.4), { size: 48, spacing: 0, weight: 700 });
}

function sBalloon(t, s0) {
  bg(); dots(0.03);
  const k = 0.5 + 0.5 * Math.sin((t - s0) * 2.4);
  drawTyreSection(t, { cx: 1080, cy: 860, s: 0.95, h: 340, deform: 0.12 * k, bulge: 14 * k, pressure: 1, tread: 'gravel', aramid: 1 });
  // Muelle y amortiguador en serie: el neumático es el primero.
  const sx = 1640, top = 220, bot = 820 - 40 * k;
  ctx.save(); ctx.strokeStyle = COLOR.paper; ctx.lineWidth = 4;
  spring(sx, top + 40, sx, top + 300, 9, 22);
  ctx.fillStyle = '#5A5E64'; ctx.fillRect(sx - 16, top + 300, 32, 120);
  ctx.restore();
  spring(sx, top + 450, sx, bot, 6, 28 + 6 * k);
  label(ctx, 'SUSPENSIÓN', sx + 50, top + 220, DIM, prog(t, at(65) + 1.4, at(65) + 1.9), { size: 22, spacing: 6, weight: 700 });
  label(ctx, 'NEUMÁTICO', sx + 50, (top + 450 + bot) / 2 + 8, COLOR.yellow, prog(t, at(65) + 0.6, at(65) + 1.1), { size: 22, spacing: 6, weight: 800 });
  side(t, 'ESE GRAN BALÓN DE AIRE ES', ['El primer', 'elemento de', 'la suspensión'], at(65) + 0.3, { y: 330, size: 86, maxW: 520 });
}

function sLanding(t, s0) {
  bg(); dots(0.03);
  const tl = at(66, 2.6);
  const u = prog(t, s0, tl);
  const x = lerp(760, 1300, u), y = lerp(360, 847, u * u);
  const squash = t > tl ? Math.exp(-(t - tl) * 3) * Math.sin((t - tl) * 14) : 0;
  ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.6)'; ctx.lineWidth = 6; ctx.beginPath(); ctx.moveTo(300, 900); ctx.lineTo(1000, 900); ctx.quadraticCurveTo(1100, 900, 1200, 900); ctx.lineTo(W, 900); ctx.stroke(); ctx.restore();
  // Roca escondida bajo el polvo.
  ctx.save(); ctx.fillStyle = '#7A7468'; ctx.beginPath(); ctx.moveTo(1460, 900); ctx.lineTo(1490, 860); ctx.lineTo(1540, 856); ctx.lineTo(1570, 900); ctx.closePath(); ctx.fill(); ctx.restore();
  drawCarSide(t, { cx: x, cy: Math.min(y, 900 - 75 * 0.7), s: 0.7, rot: lerp(-0.08, 0, u), susp: 26 * Math.max(0, squash), wheelRot: t * 6 });
  label(ctx, '160 KM/H', x, Math.min(y, 860) - 230, COLOR.yellow, prog(t, at(66) + 0.6, at(66) + 1.1), { size: 26, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'ROCA OCULTA BAJO EL POLVO', 1515, 960, DIM, prog(t, at(66, 4.4), at(66, 4.9)), { size: 20, spacing: 6, weight: 700, align: 'center' });
  side(t, 'CUANDO EL COCHE CAE DE UN SALTO', ['A 160 km/h'], at(66) + 0.3, { y: 330, size: 110, maxW: 600 });
}

function sFlex(t, s0) {
  bg(); dots(0.03);
  const imp = at(67) + 0.4;
  const d = t < imp ? 0 : Math.max(0, Math.exp(-(t - imp) * 1.2) * (0.8 + 0.2 * Math.cos((t - imp) * 6)));
  drawTyreSection(t, { cx: 1180, cy: 880, s: 1.0, h: 340, deform: 0.75 * d, bulge: 34 * d, pressure: 1, rock: 1, tread: 'gravel' });
  // Energía: el flanco la absorbe antes de llegar a la llanta y a los trapecios.
  const ab = ease.out(prog(t, at(68), at(68) + 1.2));
  meter(t, 1560, 380, 260, 0.85 * ab, ab, 'FLANCO', COLOR.yellow);
  meter(t, 1560, 480, 260, 0.12 * ab, ab, 'LLANTA', '#9EA3A9');
  meter(t, 1560, 580, 260, 0.06 * ab, ab, 'TRAPECIOS', '#9EA3A9');
  side(t, 'EL FLANCO SE DEFORMA ELÁSTICAMENTE', ['Absorbe', 'el golpe'], at(67) + 0.3, { y: 330, size: 110, maxW: 600 });
}

function sPinch(t, s0) {
  bg(); dots(0.03);
  const p = ease.inOut(prog(t, s0 + 0.6, s0 + 2.0));
  drawTyreSection(t, { cx: 1180, cy: 880, s: 1.0, h: 340, deform: 1.25 * p, bulge: 40 * p, pressure: 1 - 0.5 * p, rock: 1, tread: 'gravel' });
  const hitA = ease.out(prog(t, s0 + 1.8, s0 + 2.2));
  if (hitA > 0) { ctx.save(); ctx.globalAlpha *= hitA; ctx.strokeStyle = COLOR.red; ctx.lineWidth = 5; for (const sx of [-1, 1]) { ctx.beginPath(); ctx.arc(1180 + sx * 180, 880 - 70, 40, 0, Math.PI * 2); ctx.stroke(); } ctx.restore(); }
  label(ctx, 'LA LLANTA APLASTA LA GOMA', 1180, 1000, COLOR.red, hitA, { size: 22, spacing: 6, weight: 800, align: 'center' });
  side(t, 'PARA EVITARLOS', ['Pinchazos', 'por pellizco'], at(69) + 0.2, { y: 330, size: 110, maxW: 600, colors: [COLOR.paper, COLOR.red] });
}

function sRunFlat(t, s0) {
  bg(); dots(0.03);
  const loss = ease.inOut(prog(t, s0 + 0.4, s0 + 2.6));
  drawTyreSection(t, { cx: 1220, cy: 860, s: 0.95, h: 300, mousse: 1, pressure: 1 - loss, tread: 'gravel' });
  arcGauge(t, 1660, 380, 110, 1 - loss, 1, ease.out(prog(t, s0 + 0.2, s0 + 0.7)), 8, loss > 0.9 ? COLOR.red : COLOR.blue);
  label(ctx, 'PRESIÓN DE AIRE', 1660, 560, DIM, prog(t, s0 + 0.3, s0 + 0.8), { size: 22, spacing: 6, weight: 700, align: 'center' });
  label(ctx, 'ESPUMA SÓLIDA', 1220, 1000, COLOR.yellow, prog(t, s0 + 0.8, s0 + 1.3), { size: 22, spacing: 6, weight: 800, align: 'center' });
  side(t, 'SISTEMAS ANTIPINCHAZOS', ['Seguir rodando', 'a fondo'], at(72) + 0.4, { y: 330, size: 96, maxW: 600 });
  label(ctx, 'incluso sin presión de aire', M, 520, DIM, prog(t, at(72) + 4.0, at(72) + 4.5), { size: 38, spacing: 0, weight: 600 });
}

// ---------------------------------------------------------------------------
// Degradación: abrasión, ventana de temperatura, blistering y sensores.

function sAbrasion(t, s0) {
  bg(); dots(0.03);
  const wear = ease.inOut(prog(t, s0 + 0.4, s0 + 4.0));
  // Un taco en sección sobre grava que lo lija.
  const bx = 1220, by = 700, bw = 620, bh = lerp(300, 170, wear);
  ctx.save(); rr(ctx, bx - bw / 2, by - bh, bw, bh, 10); ctx.fillStyle = RUBBER2; ctx.fill(); ctx.restore();
  // Bordes desgastados: polvo de goma que sale hacia atrás.
  const R = rng(13);
  for (let i = 0; i < 26; i++) { const ph = (R() + (t - s0) * 0.9) % 1; ctx.save(); ctx.globalAlpha = (1 - ph) * 0.7 * clamp(wear * 4); ctx.fillStyle = '#5A5E64'; ctx.beginPath(); ctx.arc(bx - bw / 2 - ph * 260, by - 6 - R() * 30 - ph * 40, 4, 0, Math.PI * 2); ctx.fill(); ctx.restore(); }
  // Grava.
  const off = (t - s0) * 260;
  ctx.save(); ctx.beginPath(); ctx.rect(700, by, W - 700, 200); ctx.clip();
  const R2 = rng(21); for (let i = 0; i < 90; i++) { const x = 700 + ((R2() * 1400 + off) % 1400), y = by + 6 + R2() * 60; ctx.fillStyle = '#8C8578'; ctx.beginPath(); ctx.moveTo(x, y - 8); ctx.lineTo(x + 10, y); ctx.lineTo(x, y + 10); ctx.lineTo(x - 12, y + 2); ctx.closePath(); ctx.fill(); }
  ctx.restore();
  dimV(bx + bw / 2 + 30, by - bh, by, 1, 'ALTURA');
  side(t, 'DESGASTE MECÁNICO', ['La grava', 'como papel', 'de lija'], at(77) + 0.6, { y: 330, size: 96, maxW: 560 });
}

function sTempWindow(t, s0) {
  bg(); dots(0.03);
  const T = clamp(ease.inOut(prog(t, s0 + 0.4, at(78) + 6.0)) * 1.15);
  const x0 = 760, x1 = W - M, y = 420;
  ctx.save(); ctx.fillStyle = 'rgba(232,233,230,0.12)'; ctx.fillRect(x0, y - 16, x1 - x0, 32);
  const wa = lerp(x0, x1, 0.55), wb = lerp(x0, x1, 0.78);
  ctx.fillStyle = 'rgba(233,168,37,0.35)'; ctx.fillRect(wa, y - 30, wb - wa, 60);
  ctx.fillStyle = T > 0.78 ? COLOR.red : COLOR.fire; ctx.fillRect(x0, y - 8, (x1 - x0) * T, 16);
  ctx.restore();
  label(ctx, 'VENTANA ÓPTIMA · 90-110 °C', (wa + wb) / 2, y - 50, COLOR.yellow, prog(t, at(78) + 3.4, at(78) + 3.9), { size: 22, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'TEMPERATURA INTERNA', x0, y + 70, DIM, prog(t, s0 + 0.4, s0 + 0.9), { size: 22, spacing: 6, weight: 700 });
  drawCrosslinks(t, { cx: 1270, cy: 760, w: 1000, h: 300, broken: prog(t, at(79), at(79) + 1.6), heat: T, appear: ease.out(prog(t, at(78) + 4.6, at(78) + 5.2)) });
  side(t, 'DESGASTE TÉRMICO', ['Entre 90', 'y 110 grados'], at(78) + 0.4, { y: 330, size: 96, maxW: 560 });
  label(ctx, 'Por encima, la goma', M, 560, COLOR.paper, prog(t, at(79) - 0.2, at(79) + 0.3), { size: 40, spacing: 0, weight: 700 });
  label(ctx, 'se desvulcaniza', M, 616, COLOR.red, prog(t, at(79) + 0.4, at(79) + 0.9), { size: 40, spacing: 0, weight: 700 });
}

function sBlister(t, s0) {
  bg(); dots(0.03);
  const bub = prog(t, at(81), at(81) + 2.4), tear = ease.inOut(prog(t, at(82), at(82) + 1.6));
  const bx = 760, by = 520, bw = 1000, bh = 260;
  ctx.save(); ctx.fillStyle = RUBBER2; ctx.fillRect(bx, by, bw, bh); ctx.fillStyle = heatCol(0.3 + 0.35 * bub, 0.5 + 0.3 * bub); ctx.fillRect(bx, by, bw, 46); ctx.restore();
  bubbles(bx, by + 20, bw, bh - 40, bub, t, 5, 16);
  // Trozos que se desprenden en jirones.
  const R = rng(19);
  for (let i = 0; i < 7; i++) {
    const x = bx + 80 + i * 130 + R() * 40, k = clamp(tear * 1.6 - i * 0.08);
    if (k <= 0) continue;
    ctx.save(); ctx.translate(x, by - k * 220); ctx.rotate(k * (R() - 0.5) * 2.4); ctx.globalAlpha = 1 - k * 0.6;
    ctx.fillStyle = RUBBER2; ctx.beginPath(); ctx.moveTo(-40, 0); ctx.lineTo(30, -12); ctx.lineTo(46, 20); ctx.lineTo(-20, 30); ctx.closePath(); ctx.fill(); ctx.restore();
    ctx.save(); ctx.fillStyle = COLOR.ink; ctx.fillRect(x - 40, by, 86 * k, 30 * k); ctx.restore();
  }
  label(ctx, 'BANDA DE RODADURA', bx, by + bh + 50, DIM, prog(t, s0 + 0.3, s0 + 0.8), { size: 22, spacing: 6, weight: 700 });
  side(t, 'APARECE EL FENÓMENO DEL', ['Blistering'], at(80) + 0.4, { y: 330, size: 130, maxW: 600 });
  label(ctx, 'Burbujas de aire caliente', M, 440, COLOR.paper, prog(t, at(81) + 0.4, at(81) + 0.9), { size: 40, spacing: 0, weight: 700 });
  label(ctx, 'bajo la superficie', M, 494, DIM, prog(t, at(81) + 1.0, at(81) + 1.5), { size: 40, spacing: 0, weight: 600 });
}

// Sensores en las válvulas y aviso por radio. Interfaz genérica con los colores del canal.
function sTPMS(t, s0) {
  bg(); dots(0.03);
  const o = { cx: 1300, cy: 560, s: 0.95 };
  drawCarECU(t, { ...o, appear: ease.out(prog(t, s0, s0 + 0.6)), nerves: 0, power: 0, engine: 1 });
  const heatUp = ease.inOut(prog(t, at(83) + 3.0, at(83) + 9.0));
  SENSORS.wheel.forEach(([x, y], i) => {
    const [sx, sy] = carToScreen(o, x, y);
    const k = clamp(0.3 + heatUp * (i < 2 ? 0.75 : 0.5));
    ctx.save(); ctx.globalAlpha = 0.85; rr(ctx, sx - 72, sy - 29, 144, 58, 14); ctx.fillStyle = heatCol(0.15 + 0.7 * k); ctx.fill(); ctx.restore();
    ctx.save(); ctx.fillStyle = COLOR.blue; ctx.beginPath(); ctx.arc(sx + (x > 0 ? -40 : 40), sy, 8, 0, Math.PI * 2); ctx.fill(); ctx.restore();
  });
  // Ondas de radio hacia el box.
  for (let k = 0; k < 3; k++) { const ph = (t * 0.7 + k / 3) % 1; ctx.save(); ctx.globalAlpha = (1 - ph) * ease.out(prog(t, at(83) + 1.0, at(83) + 1.6)); ctx.strokeStyle = COLOR.blue; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(o.cx, o.cy - 280, 30 + ph * 140, Math.PI * 1.15, Math.PI * 1.85); ctx.stroke(); ctx.restore(); }
  label(ctx, 'SENSOR EN LA VÁLVULA', 1820 - 20, 980, COLOR.blue, prog(t, at(83) + 0.8, at(83) + 1.3), { size: 22, spacing: 6, weight: 800, align: 'right' });
  const warn = ease.out(prog(t, at(83) + 8.0, at(83) + 8.5));
  if (warn > 0) { pill(t, 'Aviso al piloto por radio', 1300, 170, at(83) + 8.0, { color: COLOR.red, size: 28 }); }
  side(t, 'LOS INGENIEROS DE PISTA MONITORIZAN', ['Sensores', 'de temperatura'], at(83) + 0.3, { y: 330, size: 92, maxW: 520 });
  label(ctx, 'embebidos en las válvulas', M, 520, DIM, prog(t, at(83) + 2.0, at(83) + 2.5), { size: 36, spacing: 0, weight: 600 });
  label(ctx, 'o quedarse sin goma', M, 900, COLOR.red, prog(t, at(84) + 0.4, at(84) + 0.9), { size: 44, spacing: 0, weight: 700 });
  label(ctx, 'en el tramo final', M, 956, DIM, prog(t, at(84) + 0.8, at(84) + 1.3), { size: 36, spacing: 0, weight: 600 });
}

// ---------------------------------------------------------------------------
// Rally1: el peso, las fuerzas y los materiales renovables.

function sWeight(t, s0) {
  bg(); dots(0.03);
  const ap = ease.out(prog(t, s0, s0 + 0.6));
  drawCarSide(t, { cx: 1260, cy: 760, s: 1.0, appear: ap, battery: prog(t, at(88) + 0.4, at(88) + 1.0), susp: 10 * ease.inOut(prog(t, at(89) + 2.0, at(89) + 3.0)) });
  label(ctx, 'BATERÍA 3,9 KWH', 1260 - 40, 760 - 175, COLOR.yellow, prog(t, at(88) + 0.8, at(88) + 1.3), { size: 22, spacing: 6, weight: 800, align: 'center' });
  // Flecha de peso extra.
  const k = ease.out(prog(t, at(89) + 1.6, at(89) + 2.4));
  arrowPath([[1260, 240], [1260, 240 + 200 * k]], k, COLOR.red, 10, 26);
  label(ctx, '+100 KILOS', 1290, 300, COLOR.red, k, { size: 40, spacing: 4, weight: 800 });
  // Inercia en frenada y en apoyo.
  const f = ease.out(prog(t, at(90) + 1.6, at(90) + 2.6));
  arrowPath([[1260 + 300, 900], [1260 + 300 + 280 * f, 900]], f, COLOR.fire, 8, 22);
  label(ctx, 'INERCIA', 1260 + 320, 960, COLOR.fire, f, { size: 22, spacing: 6, weight: 800 });
  side(t, 'CON LA LLEGADA DE LOS RALLY1 HÍBRIDOS', ['El peso'], at(87) - 0.2, { y: 330, size: 150, maxW: 560 });
  label(ctx, 'Batería y motor eléctrico', M, 450, DIM, prog(t, at(88) + 0.6, at(88) + 1.1), { size: 38, spacing: 0, weight: 600 });
}

function sForces(t, s0) {
  bg(); dots(0.03);
  // Círculo de fricción: fuerzas laterales y longitudinales que crecen.
  const cx = 1080, cy = 600, R0 = 150, R1 = 240;
  const g = ease.inOut(prog(t, at(91) + 0.6, at(91) + 3.0));
  ctx.save(); ctx.strokeStyle = 'rgba(232,233,230,0.4)'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(cx - 320, cy); ctx.lineTo(cx + 320, cy); ctx.moveTo(cx, cy - 320); ctx.lineTo(cx, cy + 320); ctx.stroke();
  ctx.setLineDash([10, 10]); ctx.beginPath(); ctx.arc(cx, cy, R0, 0, Math.PI * 2); ctx.stroke(); ctx.setLineDash([]);
  ctx.strokeStyle = COLOR.fire; ctx.lineWidth = 6; ctx.beginPath(); ctx.arc(cx, cy, lerp(R0, R1, g), 0, Math.PI * 2); ctx.stroke(); ctx.restore();
  label(ctx, 'LATERAL', cx + 330, cy + 8, DIM, ease.out(prog(t, s0 + 0.3, s0 + 0.8)), { size: 20, spacing: 6, weight: 700 });
  label(ctx, 'LONGITUDINAL', cx + 16, cy - 300, DIM, ease.out(prog(t, s0 + 0.3, s0 + 0.8)), { size: 20, spacing: 6, weight: 700 });
  // Lonas rediseñadas: la sección aguanta.
  drawTyreSection(t, { cx: 1600, cy: 900, s: 0.62, h: 300, aramid: prog(t, at(92) + 3.0, at(92) + 4.0), collapse: 0.4 * (1 - ease.inOut(prog(t, at(92) + 3.0, at(92) + 5.0))) * ease.out(prog(t, at(92), at(92) + 1.2)), tread: 'gravel', appear: ease.out(prog(t, at(92) - 0.2, at(92) + 0.4)) });
  label(ctx, 'LONAS DE ARAMIDA REDISEÑADAS', 1600, 990, COLOR.yellow, prog(t, at(92) + 3.4, at(92) + 3.9), { size: 20, spacing: 6, weight: 800, align: 'center' });
  side(t, 'FUERZAS LATERALES Y LONGITUDINALES', ['Aumentaron', 'exponencialmente'], at(91) + 0.3, { y: 330, size: 86, maxW: 560 });
}

function sEco(t, s0) {
  bg(); dots(0.03);
  const rows = [['CAUCHO NATURAL CERTIFICADO', COLOR.yellow, at(95) + 1.6], ['MATERIALES RENOVABLES', COLOR.blue, at(95) + 0.4]];
  rows.forEach(([s, col, t0], i) => {
    const a = ease.out(prog(t, t0, t0 + 0.5));
    ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = col; ctx.beginPath(); ctx.arc(M + 12, 600 + i * 80, 12, 0, Math.PI * 2); ctx.fill(); ctx.restore();
    label(ctx, s, M + 44, 610 + i * 80, COLOR.paper, a, { size: 28, spacing: 6, weight: 800 });
  });
  drawTyre3D(t, { cx: 1400, cy: 560, s: 0.95, yaw: -0.9 + 0.2 * prog(t, s0, s0 + 15), pitch: 0.2, rot: spinRot(t, s0, 0.3), kind: 'slick', appear: ease.out(prog(t, s0, s0 + 0.6)) });
  side(t, 'EXIGIDOS POR LA FIA', ['Criterios', 'ecológicos'], at(94) + 0.4, { y: 330, size: 110, maxW: 560 });
  label(ctx, 'sin comprometer ni un ápice el rendimiento', M, 860, DIM, prog(t, at(95) + 4.4, at(95) + 4.9), { size: 34, spacing: 0, weight: 600 });
}

// ---------------------------------------------------------------------------
// Cierre.

function sFootprints(t, s0) {
  bg(); dots(0.03);
  const o = { cx: 1300, cy: 560, s: 1.0 };
  drawCarECU(t, { ...o, appear: ease.out(prog(t, s0, s0 + 0.6)), nerves: 0, power: 0, engine: 1 });
  SENSORS.wheel.forEach(([x, y], i) => {
    const [sx, sy] = carToScreen(o, x, y);
    const k = ease.outExpo(prog(t, at(98) + 3.4 + i * 0.2, at(98) + 4.0 + i * 0.2));
    ctx.save(); ctx.globalAlpha = k; rr(ctx, sx - 70, sy - 28, 140, 56, 12); ctx.fillStyle = COLOR.yellow; ctx.fill(); ctx.restore();
  });
  side(t, 'TODA ESA OBRA MAESTRA SE SOSTIENE SOBRE', ['Cuatro huellas', 'de contacto'], at(98) + 2.4, { y: 330, size: 92, maxW: 560 });
  label(ctx, 'no más grandes que una tarjeta postal', M, 520, DIM, prog(t, at(98) + 5.4, at(98) + 5.9), { size: 34, spacing: 0, weight: 600 });
}

function sRecap(t, s0) {
  bg(); dots(0.03);
  const a = ease.out(prog(t, s0, s0 + 0.6)), b = ease.out(prog(t, at(99) + 4.0, at(99) + 4.6));
  drawTyreSection(t, { cx: 620, cy: 760, s: 0.8, h: 250, aramid: 0, steel: 0.3, bias: 1, tread: 'street', appear: a });
  drawTyreSection(t, { cx: 1340, cy: 760, s: 0.8, h: 250, aramid: 1, tread: 'gravel', appear: b });
  arrowPath([[900, 640], [1060, 640]], ease.out(prog(t, at(99) + 3.0, at(99) + 3.8)), COLOR.yellow, 6, 20);
  label(ctx, 'GOMAS DE CALLE · AÑOS 60', 620, 880, COLOR.paper, a, { size: 22, spacing: 6, weight: 800, align: 'center' });
  label(ctx, 'ARAMIDA Y FLANCOS REFORZADOS', 1340, 880, COLOR.yellow, b, { size: 22, spacing: 6, weight: 800, align: 'center' });
}

function sFriction(t, s0, s1) {
  bg(); dots(0.03);
  const u = prog(t, s0, s1);
  drawTyre3D(t, { cx: 1380, cy: 560, s: 1.0, yaw: lerp(-0.7, -1.05, ease.inOut(u)), pitch: 0.24, rot: spinRot(t, s0, 0.35), kind: 'gravel', appear: ease.out(prog(t, s0, s0 + 0.6)) });
  scrim(860, 0.86);
  side(t, 'LA PRUEBA DEFINITIVA', ['Los neumáticos'], at(100) + 0.4, { y: 330, size: 100, maxW: 680 });
  tag(t, 'LA VICTORIA PERTENECE A QUIEN MEJOR SABE', M, 470, at(101) - 0.4);
  lines(t, ['Gestionar', 'la fricción'], M, 610, 130, 130, at(101) + 0.6, { maxW: 680, colors: [COLOR.paper, COLOR.yellow] });
}

function sChannel(t, s0) {
  bg();
  const lg = A.logo;
  const la = ease.out(prog(t, s0 + 0.1, s0 + 0.8));
  const w = 720, h = w * (lg.height / lg.width);
  ctx.save(); ctx.globalAlpha = la; ctx.drawImage(lg, W / 2 - w / 2, 360 - h / 2, w, h); ctx.restore();
  pill(t, 'Suscríbete', W / 2, 740, at(103) - 0.3, { press: at(103) + 0.4, color: COLOR.red, size: 42 });
  label(ctx, '¿Qué otro componente del rally quieres que exploremos?', W / 2, 880, DIM, prog(t, at(105) + 0.2, at(105) + 0.7), { size: 40, spacing: 0, weight: 600, align: 'center' });
  label(ctx, 'Nos vemos en el próximo tramo', W / 2, 960, COLOR.paper, prog(t, at(106), at(106) + 0.5), { size: 44, spacing: 0, weight: 700, align: 'center' });
}

// ---------------------------------------------------------------------------
// Lista de montaje: [inicio, plano, transición de entrada].

const SHOTS = [
  [0, sIdent],
  [2.5, kClip({ seg: 'polo', from: 0.0, speed: 1, z: [1.0, 1.06], tag: 'DE NADA SIRVE TENER UN MOTOR DE 500 CABALLOS', tagT: at(0) + 0.3, title: ['Una centralita', 'de última generación'], tt: at(1) + 0.2, size: 104 }), 'dissolve'],
  [at(1, 4.5), sPalm, 'whip'],
  [cut(2), sCircuit, 'cube'],
  [cut(5), sTerrains, 'slices'],
  [cut(8), kPhoto3({ img: 'yarisSalto', fx: 0.5, fy: 0.45, yaw: [0.06, -0.02], dark: 0.35, tag: 'Y SALTOS DE 50 METROS', tagT: at(8) + 1.0, title: ['Aterrizar', 'sobre piedras'], tt: at(8) + 2.6, size: 120, label: 'capaces de cortar el acero', labelT: at(8) + 4.4 }), 'cube'],
  [cut(9), sTyreHero, 'dissolve'],
  [cut(11), sAnatomy, 'slices'],
  [cut(13), kChapter({ img: 'miniNieve', fx: 0.5, fy: 0.5, era: 0, tag: 'EN LOS ALBORES DEL RALLY MODERNO', tagT: at(13) + 0.2, title: ['1960 y 1970'], tt: at(14) + 0.4 }), 'wipe'],
  [cut(15), kClip({ seg: 'escort', from: 0.0, speed: 0.6, tag: 'NEUMÁTICOS DERIVADOS DE', tagT: at(15) + 0.2, title: ['La calle'], tt: at(15) + 1.4, size: 140, label: 'o adaptados de los circuitos', labelT: at(15) + 3.4 }), 'whip'],
  [cut(16), sBias, 'cube'],
  [cut(18), sSlip, 'dissolve'],
  [cut(20), sClog, 'cubeV'],
  [cut(22), kSplit({ img: 'tacosTierra', side: 'right', fx: 0.5, fy: 0.5, z: [1.08, 1.0], bg: COLOR.ink, tag: 'MICHELIN Y DUNLOP', tagT: at(22) + 1.0, title: ['Tacos profundos', 'y separados'], tt: at(22) + 5.6, size: 92, label: 'Bandas de rodadura específicas', labelT: at(22) + 4.4 }), 'wipe'],
  [cut(23), sDig, 'slices'],
  [cut(25), sEvac, 'dissolve'],
  [cut(26), kClip({ seg: 's4', from: 0.0, speed: 0.92, tag: 'AÑOS 80', tagT: at(26) + 0.3, title: ['El Grupo B'], tt: at(26) + 0.8, size: 150, label: 'El doble de potencia, cuatro veces más velocidad en curva', labelT: at(26) + 3.6, extra: (t, s0) => drawEras(t, 2, ease.out(prog(t, s0 + 0.2, s0 + 1.0)), 70) }), 'wipe'],
  [cut(27), sTorsion, 'whip'],
  [cut(28), sAramid, 'cube'],
  [cut(31), kPhoto3({ img: 'hyundaiPiedras', fx: 0.5, fy: 0.55, yaw: [-0.06, 0.03], dark: 0.45, tag: 'LOS FLANCOS PASARON A SER', tagT: at(31) + 0.1, title: ['Talón de Aquiles', 'y escudo protector'], tt: at(31) + 0.6, size: 110 }), 'slices'],
  [cut(32), kPhoto3({ img: 'pinchazo', fx: 0.5, fy: 0.55, yaw: [0.05, -0.02], dark: 0.4, tag: 'EN TRAMOS LLENOS DE ROCAS AFILADAS', tagT: at(32) + 0.2, title: ['Un flanco débil:', 'pinchazo instantáneo'], tt: at(33) + 0.2, size: 104, colors: [COLOR.paper, COLOR.red] }), 'cube'],
  [cut(34), sRock, 'dissolve'],
  [cut(35), kChapter({ img: 'quattroNieve', fx: 0.5, fy: 0.5, tag: 'PARALELAMENTE · RALLY DE SUECIA', tagT: at(35) + 0.4, title: ['Neumáticos', 'de clavos'], tt: at(37) + 0.2 }), 'wipe'],
  [cut(38), kPhoto3({ img: 'clavos', fx: 0.4, fy: 0.5, yaw: [0.06, -0.02], dark: 0.35, tag: 'GOMAS ESTRECHAS CON CIENTOS DE', tagT: at(38) + 0.2, title: ['Clavos', 'de tungsteno'], tt: at(38) + 1.6, size: 130, label: '20 milímetros de longitud', labelT: at(38) + 3.6 }), 'cube'],
  [cut(39), sStud, 'slices'],
  [cut(42), kChapter({ img: 'yarisPolvo', fx: 0.5, fy: 0.5, era: 4, tag: 'LA ERA MODERNA DEL WRC', tagT: at(42) + 0.3, title: ['Ajedrez', 'estratégico'], tt: at(43) + 2.4 }), 'wipe'],
  [cut(44), sCompounds, 'cube'],
  [cut(47), sRain, 'dissolve'],
  [cut(49), kType({ tag: 'LOS EQUIPOS RECURRÍAN AL', tagT: at(49) + 0.1, title: ['Grooving'], tt: at(49) + 0.6, size: 190, label: 'o tallado manual', labelT: at(49) + 1.4 }), 'whip'],
  [cut(50), kPhoto3({ img: 'grooving', fx: 0.5, fy: 0.45, yaw: [-0.05, 0.03], dark: 0.4, tag: 'CON UNA CUCHILLA ELÉCTRICA', tagT: at(50) + 0.1, title: ['Calefactada'], tt: at(50) + 0.8, size: 140 }), 'cube'],
  [cut(51), sGroove, 'slices'],
  [at(51, 5.0), sAqua, 'dissolve'],
  [cut(52), kClip({ seg: 'evo', from: 0.0, speed: 1, tag: 'LA FÍSICA DEL COMPUESTO DE ASFALTO', tagT: at(52) + 0.2, title: ['Un neumático de calle:', '40.000 kilómetros'], tt: at(53) + 0.4, size: 104 }), 'whip'],
  [cut(54), sAdhesion, 'cube'],
  [cut(55), kPhoto3({ img: 'michelinGastado', fx: 0.5, fy: 0.55, yaw: [0.05, -0.02], dark: 0.35, tag: 'AL FINALIZAR UN TRAMO', tagT: at(56) + 0.1, title: ['Chicle', 'derretido'], tt: at(57) + 0.2, size: 140, label: 'arrancando pequeñas piedras del suelo', labelT: at(58) + 0.3 }), 'slices'],
  [cut(59), kSplit({ img: 'asfaltoTierra', side: 'right', fx: 0.5, fy: 0.5, z: [1.06, 1.0], bg: COLOR.ink, tag: 'EN LOS TRAMOS DE TIERRA', tagT: at(59) + 0.3, title: ['La filosofía', 'se invierte'], tt: at(60) + 0.3, size: 100 }), 'wipe'],
  [cut(61), sRims, 'cube'],
  [cut(65), sBalloon, 'dissolve'],
  [cut(66), sLanding, 'cube'],
  [cut(67), sFlex, 'whip'],
  [cut(69), sPinch, 'dissolve'],
  [cut(70), kSplit({ img: 'mousse', side: 'right', fx: 0.5, fy: 0.5, z: [1.06, 1.0], bg: COLOR.ink, tag: 'LOS INGENIEROS DESARROLLARON', tagT: at(70) + 0.1, title: ['Mousse', 'interior'], tt: at(70) + 1.0, size: 120, label: 'y flancos autoportantes reforzados', labelT: at(70) + 2.4 }), 'slices'],
  [cut(71), kPhoto3({ img: 'llantaRota', fx: 0.5, fy: 0.6, yaw: [-0.05, 0.03], dark: 0.4, tag: 'EN SUPERFICIES EXTREMAS', tagT: at(71) + 0.2, title: ['Espumas sólidas'], tt: at(72) + 0.2, size: 130 }), 'cube'],
  [at(72, 2.4), sRunFlat, 'dissolve'],
  [cut(73), kChapter({ img: 'rk7a', fx: 0.75, fy: 0.85, z: [1.4, 1.3], tag: 'EL REGLAMENTO DE PROVEEDORES ÚNICOS', tagT: at(74) + 0.2, title: ['Proveedores', 'únicos'], tt: at(74) + 1.0, label: 'Michelin históricamente, hoy Pirelli', labelT: at(74) + 5.4 }), 'wipe'],
  [cut(75), kClip({ seg: 'fiat', from: 0.0, speed: 0.68, tag: 'LA DEGRADACIÓN, CON PRECISIÓN QUIRÚRGICA', tagT: at(75) + 0.2, title: ['Dos tipos', 'de desgaste crítico'], tt: at(76) + 0.2, size: 120 }), 'whip'],
  [cut(77), sAbrasion, 'cube'],
  [cut(78), sTempWindow, 'dissolve'],
  [cut(80), sBlister, 'slices'],
  [cut(83), sTPMS, 'cube'],
  [cut(85), kChapter({ img: 'atardecer', fx: 0.5, fy: 0.5, era: 5, tag: 'RALLY1 HÍBRIDOS · 2022', tagT: at(85) + 0.3, title: ['Su mayor', 'pesadilla'], tt: at(86) + 0.4 }), 'wipe'],
  [cut(87), sWeight, 'whip'],
  [cut(91), sForces, 'cube'],
  [cut(93), sEco, 'dissolve'],
  [cut(96), kClip({ seg: 's1', from: 0.0, speed: 1, tag: 'SOLEMOS MIRAR LOS ALERONES', tagT: at(96) + 0.2, title: ['Alerones, motor', 'y aerodinámica'], tt: at(97) + 0.6, size: 110 }), 'whip'],
  [cut(98), sFootprints, 'slices'],
  [cut(99), sRecap, 'dissolve'],
  [cut(100), sFriction, 'cube'],
  [cut(102), sChannel, 'wipe'],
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
